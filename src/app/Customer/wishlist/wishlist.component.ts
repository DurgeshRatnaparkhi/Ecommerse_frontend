import { Component, OnInit } from '@angular/core';
import { WishlistService } from '../../Services/wishlist.service';
import { WishlistItem } from '../../Models/wishlist.model';
import { AuthService } from '../../Services/auth.service';
import { environment } from '../../environments/environment';
import { CartService } from '../../Services/cart.service';
import Swal from 'sweetalert2';
import { FeaturedProductService } from '../../Services/user-product.service'; // to fetch single product details
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-wishlist',
  standalone: false,
  templateUrl: './wishlist.component.html',
  styleUrls: ['./wishlist.component.css']
})
export class WishlistComponent implements OnInit {
  wishlist: WishlistItem[] = [];
  backendUrl = environment.apiUrl;

  // Map productId -> available quantity (number). If not loaded yet, 0 by default.
  productAvailability = new Map<number, number>();

  // sets for UI processing states
  removingIds = new Set<number>();
  addToCartProcessing = new Set<number>();

  // Recommended behavior: remove wishlist item after adding to cart.
  // Set to `true` to auto-remove, set to `false` to keep the wishlist item.
  autoRemoveAfterAdd = true;

  private Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
  });

  constructor(
    private wishlistService: WishlistService,
    private authService: AuthService,
    private cartService: CartService,
    private productService: FeaturedProductService // used to load product details including stock
  ) {}

  ngOnInit(): void {
    this.loadWishlist();
  }

  // Fetch wishlist based on authenticated user
  loadWishlist(): void {
    const userId = this.authService.getUserId();
    if (userId != null) {
      this.wishlistService.getWishlistByUserId(userId).subscribe({
        next: (data: WishlistItem[]) => {
          // map backend response to ensure imageData is handled correctly
          this.wishlist = (data || []).map(item => ({
            ...item,
            imageData: item.imageData || null, // backend already sends base64 string
            imageUrl: item.imageUrl || null
          }));
          // Prefetch availability for all wishlist items (non-blocking)
          this.loadAvailabilityForWishlist();
        },
        error: (err: any) => {
          console.error('Error fetching wishlist:', err);
          this.Toast.fire({ icon: 'error', title: 'Failed to load wishlist' });
        }
      });
    } else {
      console.error('User ID not found or token expired');
    }
  }

  // Load availability for wishlist items (small parallel requests)
  private loadAvailabilityForWishlist(): void {
    const calls = this.wishlist.map(item =>
      this.productService.getProductById(item.productId).pipe(
        catchError(err => {
          // On error, assume out of stock (safe default)
          console.error(`Failed to fetch product ${item.productId}`, err);
          return of(null);
        })
      )
    );

    if (calls.length === 0) return;

    // forkJoin will emit once all complete
    forkJoin(calls).subscribe({
      next: (results: any[]) => {
        results.forEach((p, idx) => {
          const productId = this.wishlist[idx].productId;
          if (p && (p.quantityAvailable != null)) {
            this.productAvailability.set(productId, p.quantityAvailable);
          } else {
            // default to 0 if data not available
            this.productAvailability.set(productId, 0);
          }
        });
      },
      error: (err: any) => {
        console.error('Failed to load product availabilities', err);
      }
    });
  }

  // Helper to get availability (returns number; default 0 while unknown)
  getAvailability(productId: number): number {
    return this.productAvailability.get(productId) ?? 0;
  }

  // Construct full image URL using environment
  private getFullImageUrl(imageUrl: string): string {
    if (!imageUrl) return 'assets/images/default.png';
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${this.backendUrl}${imageUrl}`;
  }

  // Safely get image (Base64 preferred, fallback to URL or placeholder)
  getSafeImage(item: WishlistItem): string {
    if (item.imageData) {
      return `data:image/png;base64,${item.imageData}`;
    }
    if (item.imageUrl) {
      return this.getFullImageUrl(item.imageUrl);
    }
    return 'assets/images/default.png';
  }

  // Fallback to default image
  onImageError(event: Event) {
    const target = event.target as HTMLImageElement;
    target.src = 'assets/images/default.png';
  }

  // Remove product from wishlist
  removeFromWishlist(productId: number) {
    const userId = this.authService.getUserId();
    if (userId == null) {
      this.Toast.fire({ icon: 'error', title: 'Please login again' });
      return;
    }

    this.removingIds.add(productId);
    this.wishlistService.removeFromWishlist(userId, productId).subscribe({
      next: () => {
        this.removingIds.delete(productId);
        this.wishlist = this.wishlist.filter(item => item.productId !== productId);
        this.productAvailability.delete(productId);
        this.Toast.fire({ icon: 'success', title: 'Removed from wishlist' });
      },
      error: (err: any) => {
        this.removingIds.delete(productId);
        console.error('Error removing item:', err);
        this.Toast.fire({ icon: 'error', title: 'Failed to remove item' });
      }
    });
  }

  /**
   * Add the wishlist item to cart, but first check stock.
   * If out of stock show info toast. If successful, optionally remove from wishlist.
   */
  addToCartFromWishlist(item: WishlistItem) {
    const userId = this.authService.getUserId();
    if (userId == null) {
      this.Toast.fire({ icon: 'warning', title: 'Please login to add items to cart' });
      return;
    }

    // check local availability map first
    const available = this.getAvailability(item.productId);

    // If availability unknown (0) we should re-check product details to be safe
    const checkAndProceed = () => {
      if (available <= 0) {
        // try fetching latest product info before blocking
        this.productService.getProductById(item.productId).subscribe({
          next: (p: any) => {
            const latest = p?.quantityAvailable ?? 0;
            this.productAvailability.set(item.productId, latest);

            if (latest <= 0) {
              this.Toast.fire({ icon: 'info', title: 'Out of stock', text: 'This product is currently out of stock.' });
              return;
            }
            // proceed to add
            this.performAddToCart(item);
          },
          error: (err: any) => {
            console.error('Failed to re-check product availability', err);
            this.Toast.fire({ icon: 'error', title: 'Failed to check stock' });
          }
        });
      } else {
        // we have available > 0
        this.performAddToCart(item);
      }
    };

    checkAndProceed();
  }

  // internal method to actually call addToCart
  private performAddToCart(item: WishlistItem) {
    const productId = item.productId;
    const qty = 1;
    this.addToCartProcessing.add(productId);

    this.cartService.addToCart(productId, qty).subscribe({
      next: () => {
        this.addToCartProcessing.delete(productId);
        this.Toast.fire({ icon: 'success', title: `${item.productName} added to cart` });

        if (this.autoRemoveAfterAdd) {
          // remove from wishlist after adding to cart
          this.removeFromWishlist(productId);
        } else {
          // leave wishlist item as-is; optionally you could mark it visually
        }
      },
      error: (err: any) => {
        this.addToCartProcessing.delete(productId);
        console.error('Error adding to cart:', err);

        if (err && err.status === 409) {
          // example: cart service returns conflict if out of stock while adding
          this.Toast.fire({ icon: 'info', title: 'Could not add', text: 'Product could not be added to cart.' });
        } else if (err && (err.status === 401 || err.status === 403)) {
          this.Toast.fire({ icon: 'warning', title: 'Please login' });
        } else {
          this.Toast.fire({ icon: 'error', title: 'Failed to add to cart' });
        }
      }
    });
  }

  // trackBy
  trackByProduct(index: number, item: WishlistItem) {
    return item?.productId ?? index;
  }
}

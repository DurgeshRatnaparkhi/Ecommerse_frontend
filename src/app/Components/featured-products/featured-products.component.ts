import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { FeaturedProductService } from '../../Services/user-product.service';
import { ProductResponseDTO } from '../../Models/product-response.model';
import { CartService } from '../../Services/cart.service';
import { AuthService } from '../../Services/auth.service';
import { WishlistService } from '../../Services/wishlist.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-featured-products',
  standalone: false,
  templateUrl: './featured-products.component.html',
  styleUrls: ['./featured-products.component.css']
})
export class FeaturedProductsComponent implements OnInit, OnDestroy {
  featuredProducts: ProductResponseDTO[] = [];
  loading = false;
  error = '';
  backendUrl = environment.apiUrl;

  private cartSub?: Subscription;
  private productQuantityInCart = new Map<number, number>();
  processingWishlist = new Set<number>();
  wishlistProductIds = new Set<number>();

  private Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
  });

  constructor(
    private productService: FeaturedProductService,
    private router: Router,
    private cartService: CartService,
    private authService: AuthService,
    private wishlistService: WishlistService
  ) {}

  ngOnInit(): void {
    this.loading = true;

    this.productService.getFeaturedProducts().subscribe({
      next: (products) => {
        this.featuredProducts = products || [];
        this.loading = false;

        if (this.authService.isLoggedIn()) {
          const userId = this.authService.getUserId();
          if (userId) this.loadWishlistForUser(userId);
        }
      },
      error: (err) => {
        this.error = 'Failed to load featured products';
        this.loading = false;
        console.error('Failed to load featured products', err);
      }
    });

    this.cartSub = this.cartService.cart$.subscribe({
      next: (cart) => {
        this.productQuantityInCart.clear();
        cart?.items?.forEach(item => this.productQuantityInCart.set(item.productId, item.quantity));
      },
      error: (err) => console.error('Cart subscription error', err)
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  // --- Cart helpers ---
  getQuantityInCart(productId: number): number {
    return this.productQuantityInCart.get(productId) ?? 0;
  }

  getAvailableQuantity(product: ProductResponseDTO): number {
    return (product.quantityAvailable ?? 0) - this.getQuantityInCart(product.id);
  }

  addToCart(product: ProductResponseDTO): void {
    if (this.getAvailableQuantity(product) <= 0) {
      this.Toast.fire({ icon: 'error', title: 'Product is out of stock' });
      return;
    }

    if (!this.authService.isLoggedIn()) {
      this.cartService.addToGuestCart(product, 1);
      this.Toast.fire({ icon: 'success', title: `"${product.name}" added to cart!` });
      return;
    }

    this.cartService.addToCart(product.id, 1).subscribe({
      next: () => this.Toast.fire({ icon: 'success', title: `"${product.name}" added to cart!` }),
      error: (err) => {
        console.error('Failed to add to cart', err);
        this.Toast.fire({ icon: 'error', title: 'Failed to add product to cart' });
      }
    });
  }

  // --- Wishlist helpers ---
  private loadWishlistForUser(userId: number): void {
    this.wishlistService.getWishlistByUserId(userId).subscribe({
      next: (wishlistItems: any[]) => {
        this.wishlistProductIds.clear();
        wishlistItems.forEach(item => {
          if (item?.productId != null) this.wishlistProductIds.add(item.productId);
        });
      },
      error: (err) => console.error('Failed to load wishlist:', err)
    });
  }

  isInWishlist(productId: number): boolean {
    return this.wishlistProductIds.has(productId);
  }

  addToWishlist(product: ProductResponseDTO): void {
    if (this.processingWishlist.has(product.id)) return;

    if (!this.authService.isLoggedIn()) {
      this.Toast.fire({ icon: 'warning', title: 'Please login to add items to your wishlist' });
      this.router.navigate(['/login']);
      return;
    }

    const userId = this.authService.getUserId();
    if (!userId) {
      this.Toast.fire({ icon: 'error', title: 'Unable to find user ID. Please login again.' });
      return;
    }

    this.processingWishlist.add(product.id);

    if (!this.isInWishlist(product.id)) {
      this.wishlistService.addToWishlist(userId, product.id).subscribe({
        next: () => {
          this.processingWishlist.delete(product.id);
          this.wishlistProductIds.add(product.id);
          this.Toast.fire({ icon: 'success', title: `"${product.name}" added to wishlist!` });
        },
        error: (err) => {
          this.processingWishlist.delete(product.id);
          if (err?.status === 409) { this.wishlistProductIds.add(product.id); return; }
          if (err?.status === 404) { this.Toast.fire({ icon: 'error', title: 'Not found' }); return; }
          if ([401, 403].includes(err?.status ?? 0)) {
            this.Toast.fire({ icon: 'warning', title: 'Please login' });
            this.authService.logout?.(); this.router.navigate(['/login']); return;
          }
          console.error('Failed to add to wishlist', err);
          this.Toast.fire({ icon: 'error', title: 'Failed to add product to wishlist' });
        }
      });
    } else {
      this.wishlistService.removeFromWishlist(userId, product.id).subscribe({
        next: () => {
          this.processingWishlist.delete(product.id);
          this.wishlistProductIds.delete(product.id);
          this.Toast.fire({ icon: 'success', title: `"${product.name}" removed from wishlist` });
        },
        error: (err) => {
          this.processingWishlist.delete(product.id);
          if ([401, 403].includes(err?.status ?? 0)) {
            this.Toast.fire({ icon: 'warning', title: 'Please login' });
            this.authService.logout?.(); this.router.navigate(['/login']); return;
          }
          if (err?.status === 404) {
            this.wishlistProductIds.delete(product.id);
            this.Toast.fire({ icon: 'info', title: 'Already removed', text: `"${product.name}" was not in your wishlist.` });
            return;
          }
          console.error('Failed to remove from wishlist', err);
          this.Toast.fire({ icon: 'error', title: 'Failed to remove product from wishlist' });
        }
      });
    }
  }

  quickView(productId: number): void {
    this.router.navigate(['/product', productId]);
  }
}

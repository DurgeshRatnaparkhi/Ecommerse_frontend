import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, Subject, Subscription, Observable } from 'rxjs';
import { FeaturedProductService } from '../../Services/user-product.service';
import { ProductResponseDTO, PagedResponse } from '../../Models/product-response.model';
import { CartService } from '../../Services/cart.service';
import { environment } from '../../environments/environment';
import Swal from 'sweetalert2';
import { AuthService } from '../../Services/auth.service';
import { WishlistService } from '../../Services/wishlist.service';
import { ReviewService, ReviewRequest } from '../../Services/review.service';

export interface ReviewResponse {
  id: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

@Component({
  selector: 'app-shop',
  standalone: false,
  templateUrl: './shop.component.html',
  styleUrls: ['./shop.component.css']
})
export class ShopComponent implements OnInit, OnDestroy {
  backendUrl = environment.apiUrl;

  products: ProductResponseDTO[] = [];
  categories: string[] = [];
  loading = false;

  // Reviews
  selectedProductForReview: ProductResponseDTO | null = null;
  newReview: ReviewRequest = { rating: 0, comment: '' };
  hoverRating = 0;
  productReviews: { [productId: number]: ReviewResponse[] } = {};

  // Filters
  filterExpanded: { [key: string]: boolean } = { category: true, price: false, availability: false, sort: false };
  selectedCategory: string | null = null;
  searchTerm: string = '';
  minPrice: number | null = null;
  maxPrice: number | null = null;
  availability: string = 'all';
  sortOption: string = '';

  // Pagination
  currentPage = 0;
  totalPages = 0;
  pages: number[] = [];

  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;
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
    private route: ActivatedRoute,
    private cartService: CartService,
    private router: Router,
    private authService: AuthService,
    private wishlistService: WishlistService,
    private reviewService: ReviewService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.selectedCategory = params['category'] || null;
      this.searchTerm = params['search'] || '';
      this.loadCategories();
      this.loadProducts();
    });

    this.cartSub = this.cartService.cart$.subscribe({
      next: cart => {
        this.productQuantityInCart.clear();
        if (cart?.items) {
          for (const item of cart.items) {
            this.productQuantityInCart.set(item.productId, item.quantity);
          }
        }
      },
      error: err => console.error('Cart subscription error', err)
    });

    this.searchSub = this.searchSubject.pipe(debounceTime(500)).subscribe(() => {
      this.currentPage = 0;
      this.loadProducts();
    });

    if (this.authService.isLoggedIn()) {
      const userId = this.authService.getUserId();
      if (userId) this.loadWishlistForUser(userId);
    }
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
    this.searchSub?.unsubscribe();
  }

  // Search
  onSearchTermChange() {
    this.searchSubject.next(this.searchTerm);
  }

  // Categories
  loadCategories(): void {
    this.productService.getCategories().subscribe({
      next: cats => (this.categories = cats),
      error: err => console.error('Failed to load categories', err),
    });
  }

  // Products
  loadProducts(): void {
    this.loading = true;
    this.productService.getProducts({
      category: this.selectedCategory,
      search: this.searchTerm.trim() || null,
      minPrice: this.minPrice,
      maxPrice: this.maxPrice,
      availability: this.availability,
      sort: this.sortOption,
      page: this.currentPage,
      size: 10,
    }).subscribe({
      next: (res: PagedResponse<ProductResponseDTO>) => {
        this.products = (res.content || []).map(p => ({
          ...p,
          quantityAvailable: p.quantityAvailable ?? 0,
          reviewCount: 0,
          avgRating: 0
        }));

        // Load reviews for each product to calculate avgRating & reviewCount
        this.products.forEach(prod => {
          this.reviewService.getReviews(prod.id).subscribe({
            next: data => {
              this.productReviews[prod.id] = data.reviews ?? [];
              prod.reviewCount = data.reviews?.length ?? 0;
              const total = data.reviews?.reduce((s: number, r: ReviewResponse) => s + r.rating, 0) ?? 0;
              prod.avgRating = data.reviews?.length ? total / data.reviews.length : 0;
            },
            error: err => console.error('Failed to load reviews for product', prod.id, err)
          });
        });

        this.currentPage = res.pageNumber ?? this.currentPage;
        this.totalPages = res.totalPages ?? 0;
        this.pages = Array.from({ length: this.totalPages }, (_, i) => i);
      },
      error: err => console.error('Failed to load products', err),
      complete: () => (this.loading = false),
    });
  }

  // Filters
  toggleFilter(filterKey: string): void {
    this.filterExpanded[filterKey] = !this.filterExpanded[filterKey];
  }
  onFilterChange(): void { this.currentPage = 0; this.loadProducts(); }
  clearFilters(): void {
    this.selectedCategory = null; this.minPrice = null; this.maxPrice = null; this.availability = 'all'; this.sortOption = ''; this.loadProducts();
  }

  // Cart
  availableQuantity(product: ProductResponseDTO): number { return product.quantityAvailable ?? 0; }
  addToCart(product: ProductResponseDTO): void {
    if (this.availableQuantity(product) === 0) return;
    this.cartService.addToCart(product.id, 1);
    this.Toast.fire({ icon: 'success', title: 'Added to cart' });
  }

  // Wishlist
  isInWishlist(productId: number): boolean { return this.wishlistProductIds.has(productId); }
  addToWishlist(product: ProductResponseDTO): void {
    if (this.processingWishlist.has(product.id)) return;
    this.processingWishlist.add(product.id);

    const userId = this.authService.getUserId();
    if (!userId) {
      this.Toast.fire({ icon: 'error', title: 'Please login to manage wishlist' });
      this.processingWishlist.delete(product.id);
      return;
    }

    const action: Observable<any> = this.isInWishlist(product.id)
      ? this.wishlistService.removeFromWishlist(userId, product.id)
      : this.wishlistService.addToWishlist(userId, product.id);

    (action as Observable<any>).subscribe({
      next: () => {
        if (this.isInWishlist(product.id)) {
          this.wishlistProductIds.delete(product.id);
          this.Toast.fire({ icon: 'success', title: 'Removed from wishlist' });
        } else {
          this.wishlistProductIds.add(product.id);
          this.Toast.fire({ icon: 'success', title: 'Added to wishlist' });
        }
      },
      error: () => this.Toast.fire({ icon: 'error', title: 'Wishlist update failed' }),
      complete: () => this.processingWishlist.delete(product.id)
    });
  }
  private loadWishlistForUser(userId: number): void {
    this.wishlistService.getWishlistByUserId(userId).subscribe({
      next: items => { this.wishlistProductIds = new Set(items.map(i => i.productId)); },
      error: err => console.error('Failed to load wishlist', err)
    });
  }

  // Reviews
  openReviewForm(product: ProductResponseDTO): void {
    this.selectedProductForReview = product;
    this.newReview = { rating: 0, comment: '' };
  }
  cancelReview(): void { this.selectedProductForReview = null; }
  submitReview(product: ProductResponseDTO): void {
    if (!this.newReview.rating || !this.newReview.comment.trim()) {
      this.Toast.fire({ icon: 'warning', title: 'Please provide rating & comment' });
      return;
    }
    this.reviewService.addReview(product.id, this.newReview).subscribe({
      next: (review: ReviewResponse) => {
        if (!this.productReviews[product.id]) this.productReviews[product.id] = [];
        this.productReviews[product.id].unshift(review);

        // recalc average rating
        const reviews = this.productReviews[product.id];
        const total = reviews.reduce((s: number, r: ReviewResponse) => s + r.rating, 0);
        product.avgRating = reviews.length ? total / reviews.length : 0;
        product.reviewCount = reviews.length;

        this.Toast.fire({ icon: 'success', title: 'Review submitted' });
        this.cancelReview();
      },
      error: () => this.Toast.fire({ icon: 'error', title: 'Failed to submit review' })
    });
  }

  trackByProduct(index: number, product: ProductResponseDTO): number { return product.id; }
  changePage(page: number): void { if (page < 0 || page >= this.totalPages) return; this.currentPage = page; this.loadProducts(); }
}

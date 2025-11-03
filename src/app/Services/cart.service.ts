import { HttpClient } from '@angular/common/http';
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { ProductResponseDTO } from '../Models/product-response.model';
import { Cart, CartItem } from '../Models/cart.model';
import { environment } from '../environments/environment';

/** Helper: Normalize ProductResponseDTO numeric fields */
function normalizeProduct(product: ProductResponseDTO): ProductResponseDTO {
  return {
    ...product,
    price: product.price ?? 0,
    quantityAvailable: product.quantityAvailable ?? 0,
    reviewCount: product.reviewCount ?? 0,
    avgRating: product.avgRating ?? 0,
  };
}

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private apiUrl = `${environment.apiUrl}/cart`;

  private cartSubject = new BehaviorSubject<Cart | null>(null);
  cart$ = this.cartSubject.asObservable();

  private cartCountSubject = new BehaviorSubject<number>(0);
  cartCount$ = this.cartCountSubject.asObservable();

  private cartData: Cart | null = null;
  private localStorageKey = 'guest_cart';
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  /** Get current cart */
  getCart(): Observable<Cart> {
    if (this.authService.isLoggedIn()) {
      return this.http.get<Cart>(this.apiUrl).pipe(
        tap((cart) => this.updateCartData(cart))
      );
    } else {
      const guestCart = this.loadGuestCart();
      this.updateCartData(guestCart);
      return of(guestCart);
    }
  }

  /** Add product to cart */
  addToCart(productId: number, quantity: number, productData?: ProductResponseDTO): Observable<Cart> {
    if (this.authService.isLoggedIn()) {
      return this.http.post<Cart>(`${this.apiUrl}/add`, { productId, quantity }).pipe(
        tap((cart) => this.updateCartData(cart))
      );
    } else if (productData) {
      this.addToGuestCart(productData, quantity);
      return of(this.loadGuestCart());
    } else {
      console.error('Guest addToCart requires productData');
      return of(this.loadGuestCart());
    }
  }

  /** Update cart item quantity */
  updateCartItemQuantity(productId: number, quantity: number): Observable<Cart> {
    if (this.authService.isLoggedIn()) {
      return this.http.patch<Cart>(`${this.apiUrl}/update`, { productId, quantity }).pipe(
        tap((cart) => this.updateCartData(cart))
      );
    } else {
      this.updateGuestCartItemQuantity(productId, quantity);
      return of(this.loadGuestCart());
    }
  }

  /** Remove item from cart */
  removeItemFromCart(productId: number): Observable<Cart> {
    if (this.authService.isLoggedIn()) {
      return this.http.delete<Cart>(`${this.apiUrl}/remove/${productId}`).pipe(
        tap((cart) => this.updateCartData(cart))
      );
    } else {
      this.removeGuestCartItem(productId);
      return of(this.loadGuestCart());
    }
  }

  /** Clear cart */
  clearCart(): Observable<Cart> {
    if (this.authService.isLoggedIn()) {
      return this.http.delete<Cart>(`${this.apiUrl}/clear`).pipe(
        tap((cart) => this.updateCartData(cart))
      );
    } else {
      this.clearGuestCartItems();
      return of(this.loadGuestCart());
    }
  }

  // --------------------------------------------
  // Guest cart helpers
  // --------------------------------------------

  loadGuestCart(): Cart {
    if (!this.isBrowser) {
      return { cartId: 0, userId: 0, items: [], totalAmount: 0 };
    }
    const data = localStorage.getItem(this.localStorageKey);
    const cart: Cart = data ? JSON.parse(data) : { cartId: 0, userId: 0, items: [], totalAmount: 0 };
    // normalize numeric fields in items
    cart.items = cart.items.map(item => ({
      ...item,
      quantityAvailable: item.quantityAvailable ?? 0,
      price: item.price ?? 0,
      totalItemCost: item.price * item.quantity
    }));
    return cart;
  }

  saveGuestCart(cart: Cart): void {
    if (!this.isBrowser) return;
    localStorage.setItem(this.localStorageKey, JSON.stringify(cart));
  }

  clearGuestCart(): void {
    if (!this.isBrowser) return;
    localStorage.removeItem(this.localStorageKey);
    this.updateCartData({ cartId: 0, userId: 0, items: [], totalAmount: 0 });
  }

  addToGuestCart(product: ProductResponseDTO, quantity: number): void {
    const normalizedProduct = normalizeProduct(product);
    let cart = this.loadGuestCart();
    const existingItem = cart.items.find(i => i.productId === normalizedProduct.id);
    if (existingItem) {
      existingItem.quantity += quantity;
      existingItem.totalItemCost = existingItem.price * existingItem.quantity;
    } else {
      cart.items.push({
        productId: normalizedProduct.id,
        productName: normalizedProduct.name,
        quantity,
        price: normalizedProduct.price,
        totalItemCost: normalizedProduct.price * quantity,
        quantityAvailable: normalizedProduct.quantityAvailable ?? 0,
        imageData: normalizedProduct.imageUrl,
        imageUrl: normalizedProduct.imageUrl
      });
    }
    cart.totalAmount = cart.items.reduce((sum, i) => sum + i.totalItemCost, 0);
    this.saveGuestCart(cart);
    this.updateCartData(cart);
  }

  updateGuestCartItemQuantity(productId: number, quantity: number): void {
    const cart = this.loadGuestCart();
    const item = cart.items.find(i => i.productId === productId);
    if (item) {
      item.quantity = quantity;
      item.totalItemCost = item.price * quantity;
      if (item.quantity <= 0) {
        cart.items = cart.items.filter(i => i.productId !== productId);
      }
      cart.totalAmount = cart.items.reduce((sum, i) => sum + i.totalItemCost, 0);
      this.saveGuestCart(cart);
      this.updateCartData(cart);
    }
  }

  removeGuestCartItem(productId: number): void {
    const cart = this.loadGuestCart();
    cart.items = cart.items.filter(i => i.productId !== productId);
    cart.totalAmount = cart.items.reduce((sum, i) => sum + i.totalItemCost, 0);
    this.saveGuestCart(cart);
    this.updateCartData(cart);
  }

  clearGuestCartItems(): void {
    if (!this.isBrowser) return;
    localStorage.removeItem(this.localStorageKey);
    this.updateCartData({ cartId: 0, userId: 0, items: [], totalAmount: 0 });
  }

  // --------------------------------------------
  // Merge guest cart with user cart
  // --------------------------------------------

  mergeGuestCartWithUser(): Observable<Cart> {
    const guestCart = this.loadGuestCart();
    if (!guestCart || guestCart.items.length === 0) {
      return this.getCart();
    }

    const cartItemsDto = guestCart.items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    return this.http.post<Cart>(`${this.apiUrl}/merge`, cartItemsDto).pipe(
      tap((mergedCart) => {
        this.clearGuestCart();
        this.updateCartData(mergedCart);
      })
    );
  }

  // --------------------------------------------
  // Internal helpers
  // --------------------------------------------

  private updateCartData(cart: Cart): void {
    this.cartData = cart;
    this.cartSubject.next(cart);
    this.updateCartCount();
  }

  private updateCartCount(): void {
    const count = this.cartData?.items?.length ?? 0;
    this.cartCountSubject.next(count);
  }
}

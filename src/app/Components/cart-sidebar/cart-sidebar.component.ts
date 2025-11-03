import { Component, OnInit } from '@angular/core';
import { CartService } from '../../Services/cart.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { OrderService } from '../../Services/order.service';
import { AuthService } from '../../Services/auth.service';
import Swal from 'sweetalert2';
import { Cart } from '../../Models/cart.model';

declare var bootstrap: any;

@Component({
  selector: 'app-cart-sidebar',
  standalone: false,
  templateUrl: './cart-sidebar.component.html',
  styleUrls: ['./cart-sidebar.component.css']
})
export class CartSidebarComponent implements OnInit {
  cart: Cart | null = null;
  loading = false;
  error = '';
  private cartSub?: Subscription;

  // Toast
  Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.addEventListener('mouseenter', Swal.stopTimer);
      toast.addEventListener('mouseleave', Swal.resumeTimer);
    }
  });

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.cartSub = this.cartService.cart$.subscribe({
      next: (cart) => {
        this.cart = cart;
        this.loading = false;
        this.error = '';
      },
      error: () => {
        this.error = 'Failed to load cart';
        this.loading = false;
      }
    });

    this.loading = true;
    this.cartService.getCart().subscribe({
      error: () => {
        this.error = 'Failed to load cart';
        this.loading = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  getSubtotal(): number {
    return this.cart?.items.reduce((sum, item) => sum + item.totalItemCost, 0) ?? 0;
  }

  updateQuantity(productId: number, quantity: number) {
    this.cartService.updateCartItemQuantity(productId, quantity).subscribe({
      next: () => {
        this.Toast.fire({
          icon: 'success',
          title: 'Quantity updated'
        });
      },
      error: (err) => {
        console.error('Update quantity error:', err);
        const msg =
          typeof err.error === 'string'
            ? err.error
            : err.error?.message ?? 'Failed to update quantity.';
        this.Toast.fire({ icon: 'error', title: msg });
      }
    });
  }

  removeItem(productId: number) {
    this.cartService.removeItemFromCart(productId).subscribe({
      next: () => {
        this.Toast.fire({
          icon: 'success',
          title: 'Item removed'
        });
      },
      error: () => {
        this.Toast.fire({
          icon: 'error',
          title: 'Failed to remove item'
        });
      }
    });
  }

  clearCartItems() {
    this.cartService.clearCart().subscribe({
      next: () => {
        this.Toast.fire({
          icon: 'success',
          title: 'Cart cleared'
        });
      },
      error: () => {
        this.Toast.fire({
          icon: 'error',
          title: 'Failed to clear cart'
        });
      }
    });
  }

  placeOrder() {
    if (!this.cart || this.cart.items.length === 0) {
      this.Toast.fire({
        icon: 'warning',
        title: 'Cart is empty'
      });
      return;
    }

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/order' }
      });
      return;
    }

    const offcanvasEl = document.getElementById('cartSidebar');
    if (offcanvasEl) {
      const bsOffcanvas = bootstrap.Offcanvas.getInstance(offcanvasEl);
      bsOffcanvas?.hide();
    }

    this.router.navigate(['/order']);
  }

  // Image fallback handler
  onImageError(event: Event) {
    const imgElement = event.target as HTMLImageElement;
    imgElement.src = 'assets/images/fallback-product.png';
  }

  // Unified safe image method
  getSafeImage(item: any): string {
    if (item.imageData) {
      return `data:image/jpeg;base64,${item.imageData}`;
    }
    if (item.imageUrl) {
      return `http://localhost:8080/images/${item.imageUrl}`;
    }
    return 'assets/images/fallback-product.png';
  }
}

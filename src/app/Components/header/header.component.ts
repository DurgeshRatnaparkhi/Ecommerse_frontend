import { Component, OnInit, OnDestroy } from '@angular/core';
import { CartService } from '../../Services/cart.service';
import { Router, NavigationEnd } from '@angular/router';
import { FeaturedProductService } from '../../Services/user-product.service';
import { AuthService } from '../../Services/auth.service';
import { WishlistService } from '../../Services/wishlist.service';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

declare var bootstrap: any;

@Component({
  selector: 'app-header',
  standalone: false,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit, OnDestroy {
  cartCount = 0;
  wishlistCount = 0;
  searchQuery = '';
  isLoggedIn = false;
  username = '';
  userId = 0;

  // displayed strings that cap at 99+
  cartCountDisplay: string = '';
  wishlistCountDisplay: string = '';

  private subs: Subscription[] = [];

  constructor(
    private cartService: CartService,
    private router: Router,
    private featuredProductService: FeaturedProductService,
    private authService: AuthService,
    private wishlistService: WishlistService
  ) {}

  ngOnInit(): void {
    // auth status subscription
    const s1 = this.authService.authStatus$.subscribe((loggedIn: boolean) => {
      this.isLoggedIn = loggedIn;

      if (loggedIn) {
        this.username = this.authService.getCurrentUsername() || 'User';
        this.userId = this.authService.getUserId() ?? 0;

        // load wishlist count from service (assumes service triggers wishlistCount$)
        if (this.userId) {
          this.wishlistService.loadWishlistCount(this.userId);
        }
      } else {
        this.username = '';
        this.userId = 0;
        this.wishlistCount = 0;
        this.updateWishlistDisplay();
      }
    });
    this.subs.push(s1);

    // wishlist count subscription (BehaviorSubject in service)
    const s2 = this.wishlistService.wishlistCount$.subscribe(count => {
      this.wishlistCount = count ?? 0;
      this.updateWishlistDisplay();
    });
    this.subs.push(s2);

    // cart count subscription
    const s3 = this.cartService.cartCount$.subscribe(count => {
      this.cartCount = count ?? 0;
      this.updateCartDisplay();
    });
    this.subs.push(s3);

    // Trigger initial cart load (guest or user)
    const s4 = this.cartService.getCart().subscribe({
      next: () => { /* cart service will update cartCount$ */ },
      error: () => { /* ignore, handled by CartService */ }
    });
    this.subs.push(s4);

    // Keep header search input synced with /shop?search=... when navigating
    const s5 = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      try {
        const tree = this.router.parseUrl(this.router.url);
        const qp = tree.queryParams || {};

        // If on the shop route, set header search input to the search query param
        const primary = tree.root.children['primary'];
        const firstSegment = primary && primary.segments && primary.segments.length > 0
          ? primary.segments[0].path
          : '';

        if (firstSegment === 'shop') {
          this.searchQuery = qp['search'] || '';
        } else {
          // Optionally clear header search when leaving shop (comment out if you want it to persist)
          this.searchQuery = '';
        }
      } catch (err) {
        // parsing error shouldn't break the header
        console.error('Failed to parse current url for search sync', err);
      }
    });
    this.subs.push(s5);

    // Also initialize header search from current URL (in case the app loaded on /shop)
    try {
      const tree = this.router.parseUrl(this.router.url);
      const qp = tree.queryParams || {};
      const primary = tree.root.children['primary'];
      const firstSegment = primary && primary.segments && primary.segments.length > 0
        ? primary.segments[0].path
        : '';
      if (firstSegment === 'shop') {
        this.searchQuery = qp['search'] || '';
      }
    } catch (e) {
      // ignore
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  private updateCartDisplay(): void {
    this.cartCountDisplay = this.formatCount(this.cartCount);
  }

  private updateWishlistDisplay(): void {
    this.wishlistCountDisplay = this.formatCount(this.wishlistCount);
  }

  private formatCount(n: number): string {
    if (!n || n <= 0) return '';
    if (n > 99) return '99+';
    return String(n);
  }

  // handle user vs admin separately 
logout(): void {
  const hasJwtToken = !!localStorage.getItem('jwtToken');

  if (hasJwtToken) {
    // clear only user session
    this.authService.logout(); // this will remove jwtToken

    // reset user-specific data
    this.cartService.clearCart();
    this.wishlistService.clearWishlist();
    this.cartCount = 0;
    this.wishlistCount = 0;
    this.username = '';
    this.userId = 0;
    this.isLoggedIn = false;
    this.updateCartDisplay();
    this.updateWishlistDisplay();

    // navigate to login page
    this.router.navigate(['/login']);
    return;
  }

  // if admin logout
  if (localStorage.getItem("isAdminLoggedIn") === "true") {
    // clear only admin session
    localStorage.removeItem("adminToken");
    localStorage.removeItem("isAdminLoggedIn");

    // navigate to home after admin logout
    this.router.navigate(['/']);
  }
}


  openCartSidebar(): void {
    const sidebar = document.getElementById('cartSidebar');
    if (sidebar) {
      const bsSidebar = new bootstrap.Offcanvas(sidebar);
      bsSidebar.show();
    }
  }

  goToProfile(): void {
    this.router.navigate(['/customer/dashboard/profile']);
  }

  onHeaderSearch(): void {
    // navigate to shop with search query as query param
    const query = (this.searchQuery || '').trim();
    this.router.navigate(['/shop'], { queryParams: { search: query || null } });

    this.searchQuery = '';
  }
}

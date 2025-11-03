import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { WishlistItem } from '../Models/wishlist.model';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private apiUrl = `${environment.apiUrl}/api/wishlist`;

  private wishlistCountSubject = new BehaviorSubject<number>(0);
  public wishlistCount$ = this.wishlistCountSubject.asObservable();

  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  private getAuthHeaders(): HttpHeaders {
    if (!this.isBrowser) {
      return new HttpHeaders(); // Avoid SSR crash
    }
    const token = this.authService.getToken();
    return new HttpHeaders({
      Authorization: token ? `Bearer ${token}` : ''
    });
  }

  getWishlistByUserId(userId: number): Observable<WishlistItem[]> {
    return this.http.get<WishlistItem[]>(
      `${this.apiUrl}/user/${userId}`,
      { headers: this.getAuthHeaders() }
    );
  }

  addToWishlist(userId: number, productId: number): Observable<WishlistItem> {
    return this.http.post<WishlistItem>(
      `${this.apiUrl}/add/${userId}/${productId}`,
      null,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(() => this.loadWishlistCount(userId))
    );
  }

  removeFromWishlist(userId: number, productId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/remove/${userId}/${productId}`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(() => this.loadWishlistCount(userId))
    );
  }

  private updateWishlistCount(count: number): void {
    this.wishlistCountSubject.next(count);
  }

  loadWishlistCount(userId: number): void {
    if (!this.isBrowser) return;
    this.getWishlistByUserId(userId).subscribe({
      next: (items) => this.updateWishlistCount(items.length),
      error: () => this.updateWishlistCount(0)
    });
  }

  getCurrentWishlistCount(): number {
    return this.wishlistCountSubject.value;
  }
  clearWishlist(): void {
  this.wishlistCountSubject.next(0);
  
  if (this.isBrowser) {
    localStorage.removeItem('wishlistItems');
  }
}



}
  
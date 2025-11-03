import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { JwtHelperService } from '@auth0/angular-jwt';
import { User } from '../Models/user.model';
import { environment } from '../environments/environment';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = environment.apiUrl;

  // Subject to track logged-in user's name
  private userFullNameSubject = new BehaviorSubject<string | null>(null);
  public userFullName$ = this.userFullNameSubject.asObservable();

  // Subject to track authentication status
  private authStatusSubject = new BehaviorSubject<boolean>(false);
  public authStatus$ = this.authStatusSubject.asObservable();

  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    private router: Router,
    private jwtHelper: JwtHelperService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);

    if (this.isBrowser) {
      this.authStatusSubject.next(this.isLoggedIn());
      this.loadUserInfoFromToken();
    }
  }

  // Register a new user
  register(user: User): Observable<any> {
    return this.http.post(`${this.baseUrl}/api/auth/register`, user);
  }

  // Login
  login(credentials: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/api/auth/login`, credentials).pipe(
      tap(response => {
        this.storeToken(response.token);
      })
    );
  }

  // Logout
  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem('jwtToken');
    }
    this.userFullNameSubject.next(null);
    this.authStatusSubject.next(false);
    this.router.navigate(['/login']);
  }

  // Store JWT token and update states
  storeToken(token: string): void {
    if (this.isBrowser) {
      localStorage.setItem('jwtToken', token);
    }
    const fullName = this.extractUsername(token);
    this.userFullNameSubject.next(fullName);
    this.authStatusSubject.next(true);
  }

  // Get token from localStorage
  getToken(): string | null {
    return this.isBrowser ? localStorage.getItem('jwtToken') : null;
  }

  // Check if user is logged in
  isLoggedIn(): boolean {
    if (!this.isBrowser) return false;
    const token = this.getToken();
    return token != null && !this.jwtHelper.isTokenExpired(token);
  }

  // Get user role from JWT token
  getUserRoleFromToken(): string | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role || null;
    } catch {
      return null;
    }
  }

  // Get user ID from JWT token
  getUserId(): number | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId || payload.id || null;
    } catch {
      return null;
    }
  }

  // Extract username from token
  private extractUsername(token: string | null): string | null {
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.fullName || payload.sub || payload.username || null;
    } catch (err) {
      console.error('Token decode failed:', err);
      return null;
    }
  }

  // Load user info from stored token
  private loadUserInfoFromToken(): void {
    const token = this.getToken();
    if (token && !this.jwtHelper.isTokenExpired(token)) {
      const fullName = this.extractUsername(token);
      this.userFullNameSubject.next(fullName);
    }
  }

  // Get current username without subscription
  getCurrentUsername(): string | null {
    return this.userFullNameSubject.value;
  }
}

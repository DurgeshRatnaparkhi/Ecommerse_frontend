import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private router: Router, @Inject(PLATFORM_ID) private platformId: Object) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    let token: string | null = null;

    if (isPlatformBrowser(this.platformId)) {
      token = localStorage.getItem('jwtToken');
    }

    const isPublicEndpoint =
      request.url.includes('/api/auth/login') ||
      request.url.includes('/api/auth/register') ||
      request.url.includes('/api/auth/send-otp') ||
      request.url.includes('/api/auth/verify-otp') ||
      request.url.includes('/api/auth/reset-password') ||
  
       (
    request.url.includes('/products') &&
    !request.url.includes('/admin/products') // ✅ protect admin product APIs
  ) ||
  request.url.includes('/images');


    if (token && !isPublicEndpoint) {
      request = request.clone({
        setHeaders: { Authorization: `Bearer ${token}` }
      });
    }

    return next.handle(request).pipe(
      catchError((err: HttpErrorResponse) => {
        if ((err.status === 401 || err.status === 403) && !isPublicEndpoint) {
          localStorage.removeItem('jwtToken');
          if (this.router.url.startsWith('/admin') || this.router.url.startsWith('/customer')) {
            this.router.navigate(['/login']);
          }
        }
        return throwError(() => err);
      })
    );
  }
}

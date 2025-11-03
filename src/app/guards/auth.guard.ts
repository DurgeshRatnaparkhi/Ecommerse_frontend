import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { AuthService } from '../Services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const expectedRole = route.data['role']; // role from route
    const token = this.authService.getToken();
    const userRole = this.authService.getUserRoleFromToken();

    if (!token || !this.authService.isLoggedIn()) {
      return this.router.createUrlTree(['/login']);
    }

    if (expectedRole && userRole !== expectedRole) {
      // Optional: redirect based on role mismatch
      return this.router.createUrlTree(['/unauthorized']);
    }

    return true;
  }
}

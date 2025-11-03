import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../Services/auth.service';
import Swal from 'sweetalert2';

@Component({
  standalone: false,
  selector: 'app-login-success',
  template: `<p>Logging you in...</p>`
})
export class LoginSuccessComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const token = params['token'];
      if (token) {
        this.authService.storeToken(token);
        const role = this.authService.getUserRoleFromToken();

        Swal.fire({
          icon: 'success',
          title: 'Google Login Successful!',
          timer: 2000,
          showConfirmButton: false
        });

        const redirect = role === 'ADMIN' ? '/admin/products' : '/customer/dashboard';
        this.router.navigate([redirect]);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Login Failed',
          text: 'No token received from server'
        });
        this.router.navigate(['/login']);
      }
    });
  }
}

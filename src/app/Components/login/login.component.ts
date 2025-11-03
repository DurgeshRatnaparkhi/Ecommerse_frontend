import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../Services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CartService } from '../../Services/cart.service';
import { User } from '../../Models/user.model';
import Swal from 'sweetalert2';

declare const google: any;

@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  showPassword: boolean = false;
  loading: boolean = false;
  confirmPassword: string = '';

  user: User = {
    fullName: '',
    email: '',
    password: '',
    phone: '',
    gender: '',
    dateOfBirth: '',
    address: [{
      houseNo: '',
      street: '',
      district: '',
      city: '',
      state: '',
      pincode: 0
    }]
  };

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cartservie: CartService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(16)]]
    });

    // ✅ Initialize Google Sign-In
    try {
      google.accounts.id.initialize({
        client_id: '147606602733-062hiavqs494vnvdbevuuassgmgr77al.apps.googleusercontent.com',
        callback: (response: any) => this.handleGoogleLogin(response)
      });

      google.accounts.id.renderButton(
        document.getElementById('googleSignInDiv'),
        { theme: 'outline', size: 'large', width: '100%' }
      );
    } catch (e) {
      // If google script not loaded yet, fail silently or log
      console.warn('Google Identity Services not available yet', e);
    }
  }

  handleGoogleLogin(response: any) {
    // Optional: Send credential to backend for verification
    // In this setup we redirect to OAuth2 endpoint handled by backend
    window.location.href = 'http://localhost:8080/oauth2/authorization/google';
  }

  // Getter for easy access to form controls in template
  get f() {
    return this.loginForm.controls;
  }

  onLogin(): void {
    if (this.loginForm.invalid) return;

    this.loading = true; // Start loading
    const credentials = this.loginForm.value;

    this.authService.login(credentials).subscribe({
      next: (res) => {
        this.authService.storeToken(res.token);

        const role = this.authService.getUserRoleFromToken();
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || (role === 'ADMIN' ? '/admin/products' : '/customer/dashboard');

        Swal.fire({
          icon: 'success',
          title: 'Login Successful!',
          text: `Welcome! Redirecting to ${role === 'ADMIN' ? 'Admin Panel' : 'Dashboard'}...`,
          timer: 2000,
          showConfirmButton: false
        });

        this.cartservie.mergeGuestCartWithUser().subscribe({
          next: () => this.router.navigate([returnUrl]),
          error: () => this.router.navigate([returnUrl]) // Proceed even if merge fails
        });
      },
      error: () => {
        this.loading = false;
        this.loginForm.reset();
        Swal.fire({
          icon: 'error',
          title: 'Login Failed',
          text: 'Invalid email or password. Please try again.'
        });
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  // Optional registration handler (can be removed if not needed here)
  onSubmit(): void {
    if (this.user.password !== this.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    this.authService.register(this.user).subscribe({
      next: () => {
        alert('Registration successful! Please log in.');
        this.switchTab('login');
      },
      error: () => {
        alert('Registration failed');
      }
    });
  }

  switchTab(tab: 'login' | 'register'): void {
    const loginForm = document.querySelector('.auth-form:nth-child(3)') as HTMLElement;
    const signupForm = document.querySelector('.auth-form:nth-child(4)') as HTMLElement;
    const tabButtons = document.querySelectorAll('.tab-button');

    if (tab === 'login') {
      loginForm?.classList.add('active');
      signupForm?.classList.remove('active');
      tabButtons[0]?.classList.add('active');
      tabButtons[1]?.classList.remove('active');
    } else {
      loginForm?.classList.remove('active');
      signupForm?.classList.add('active');
      tabButtons[0]?.classList.remove('active');
      tabButtons[1]?.classList.add('active');
    }
  }
}

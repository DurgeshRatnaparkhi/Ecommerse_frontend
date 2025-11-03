import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ForgotPasswordService } from '../../Services/forgot-password.service';

@Component({
  selector: 'app-forgot-password',
  standalone: false,
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent {
  emailForm: FormGroup;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private forgotPasswordService: ForgotPasswordService,
    private router: Router
  ) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit() {
    if (this.emailForm.invalid) return;
    this.loading = true;

    const email = this.emailForm.value.email;

    this.forgotPasswordService.sendOtp(email).subscribe({
      next: () => {
        this.loading = false;
        localStorage.setItem('resetEmail', email);
        Swal.fire({
          icon: 'success',
          title: 'OTP Sent!',
          text: 'Please check your email for the OTP.',
          confirmButtonColor: '#28a745'
        }).then(() => {
          this.router.navigate(['/verify-otp']);
        });
      },
      error: (err) => {
        this.loading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.status === 404 ? 'Email not found.' : 'Failed to send OTP. Try again later.',
          confirmButtonColor: '#d33'
        });
      }
    });
  }
}

import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ForgotPasswordService } from '../../Services/forgot-password.service';

@Component({
  selector: 'app-verify-otp',
  standalone: false,
  templateUrl: './verify-otp.component.html',
  styleUrls: ['./verify-otp.component.css']
})
export class VerifyOtpComponent implements OnInit, OnDestroy {
  otpForm: FormGroup;
  loading = false;          // verifying state
  resendLoading = false;    // resend state
  timeLeft = 5 * 60;        // 5 minutes
  formattedTime = '';
  timerInterval: any;
  private email = '';

  constructor(
    private fb: FormBuilder,
    private forgotPasswordService: ForgotPasswordService,
    private router: Router
  ) {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
    });
  }

  ngOnInit(): void {
    // make sure we have an email
    this.email = localStorage.getItem('resetEmail') || '';
    if (!this.email) {
      Swal.fire({
        icon: 'info',
        title: 'Start Over',
        text: 'Please enter your email to receive an OTP.',
        confirmButtonColor: '#3085d6'
      }).then(() => this.router.navigate(['/forgot-password']));
      return;
    }
    this.startTimer();
  }

  ngOnDestroy(): void {
    clearInterval(this.timerInterval);
  }

  onSubmit(): void {
    if (this.otpForm.invalid || this.timeLeft === 0 || this.loading) return;

    this.loading = true;
    const { otp } = this.otpForm.value;

    this.forgotPasswordService.verifyOtp(this.email, otp).subscribe({
      next: (response) => {
        if (response === 'OTP verified successfully') {
          this.router.navigate(['/reset-password']);
        } else {
          this.showError();
        }
      },
      error: () => this.showError(),
      complete: () => (this.loading = false)
    });
  }

  // NEW: resend OTP
  resendOtp(): void {
    if (!this.email || this.resendLoading) return;

    this.resendLoading = true;

    this.forgotPasswordService.sendOtp(this.email).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'New OTP Sent',
          text: 'Please check your email for the new OTP.',
          confirmButtonColor: '#28a745'
        });

        // reset & restart the 5-minute timer
        this.timeLeft = 5 * 60;
        this.restartTimer();
        this.otpForm.reset(); // optional: clear old OTP
      },
      error: (err) => {
        Swal.fire({
          icon: 'error',
          title: 'Failed to send OTP',
          text: err?.error?.message || 'Please try again in a moment.',
          confirmButtonColor: '#d33'
        });
      },
      complete: () => (this.resendLoading = false)
    });
  }

  private showError(): void {
    this.loading = false;
    this.otpForm.reset();
    Swal.fire({
      icon: 'error',
      title: 'Invalid OTP',
      text: 'The OTP you entered is incorrect or expired.',
    });
  }

  private startTimer(): void {
    this.updateFormattedTime();
    this.timerInterval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
        this.updateFormattedTime();
      } else {
        clearInterval(this.timerInterval);
      }
    }, 1000);
  }

  private restartTimer(): void {
    clearInterval(this.timerInterval);
    this.startTimer();
  }

  private updateFormattedTime(): void {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    this.formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}`;
  }
}

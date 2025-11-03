import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { AuthService } from '../../Services/auth.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  standalone: false,
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent implements OnInit {
  signupForm!: FormGroup;
  showPassword = false;
  showConfirmPassword = false;

  passwordStrengthScore = 0;
  passwordStrengthLabel = '';
  passwordStrengthClass = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.signupForm = this.fb.group({
  fullName: ['', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z\s]{2,}$/)]],
  email: ['', [Validators.required, Validators.email]],
  phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
  
  password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(16)]], // ✅ MaxLength added
  confirmPassword: ['', Validators.required],


  gender: ['', Validators.required],
  dateOfBirth: ['', Validators.required]
}, { validators: this.passwordsMatchValidator });


    this.signupForm.get('password')?.valueChanges.subscribe(() => {
      this.checkPasswordStrength();
    });
  }

  get f(): { [key: string]: AbstractControl } {
    return this.signupForm.controls;
  }

  passwordsMatchValidator(form: FormGroup) {
    const pwd = form.get('password')?.value;
    const confirm = form.get('confirmPassword')?.value;
    return pwd === confirm ? null : { mismatch: true };
  }

  checkPasswordStrength(): void {
    const pwd = this.signupForm.get('password')?.value || '';
    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[\W]/.test(pwd)) score++;

    this.passwordStrengthScore = score;
    if (score <= 1) {
      this.passwordStrengthLabel = 'Weak';
      this.passwordStrengthClass = 'strength-bar weak';
    } else if (score <= 3) {
      this.passwordStrengthLabel = 'Medium';
      this.passwordStrengthClass = 'strength-bar medium';
    } else {
      this.passwordStrengthLabel = 'Strong';
      this.passwordStrengthClass = 'strength-bar strong';
    }
  }

  onSubmit(): void {
    if (this.signupForm.invalid) return;

    const { fullName, email, password, phone, gender, dateOfBirth } = this.signupForm.value;

    const user = {
      fullName,
      email,
      password,
      phone,
      gender,
      dateOfBirth,
      address: [{
        houseNo: '',
        street: '',
        district: '',
        city: '',
        state: '',
        pincode: 0
      }]
    };

    this.authService.register(user).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Registration Successful!',
          text: 'You can now login with your credentials.',
          confirmButtonText: 'Go to Login',
          timer: 2500
        }).then(() => {
          this.router.navigate(['/login']);
        });
      },
      error: () => {
        Swal.fire({
          icon: 'error',
          title: 'Registration Failed',
          text: 'Something went wrong. Please try again later.'
        });
      }
    });
  }
}

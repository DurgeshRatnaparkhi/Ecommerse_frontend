// src/app/Services/forgot-password.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ForgotPasswordService {
  private apiUrl = `${environment.apiUrl}/api/auth`;

  constructor(private http: HttpClient) {}

  sendOtp(email: string): Observable<string> {
    return this.http.post(`${this.apiUrl}/send-otp`, { email }, { responseType: 'text' });
  }

  verifyOtp(email: string, otp: string): Observable<string> {
    return this.http.post(`${this.apiUrl}/verify-otp`, { email, otp }, { responseType: 'text' });
  }

  resetPassword(newPassword: string, confirmPassword: string): Observable<string> {
    return this.http.post(`${this.apiUrl}/reset-password`, { newPassword, confirmPassword }, { responseType: 'text' });
  }
}

// src/app/Services/profile-update.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserProfile } from '../Models/user-profile.model';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProfileUpdateService {
  private baseUrl = `${environment.apiUrl}/api/users/me`;

  constructor(private http: HttpClient) {}

  getUserProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(this.baseUrl);
  }

  updateUserProfile(profileData: Partial<UserProfile>): Observable<string> {
    // Format dateOfBirth if present
    if (profileData.dateOfBirth) {
      const dob = new Date(profileData.dateOfBirth);
      const year = dob.getFullYear();
      const month = String(dob.getMonth() + 1).padStart(2, '0');
      const day = String(dob.getDate()).padStart(2, '0');
      profileData.dateOfBirth = `${year}-${month}-${day}` as any;
    } else {
      profileData.dateOfBirth = null as any;
    }

    return this.http.put(this.baseUrl, profileData, { responseType: 'text' });
  }
}

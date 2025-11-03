import { Component, OnInit } from '@angular/core';
import { UserProfile } from '../../Models/user-profile.model';
import { ProfileService } from '../../Services/profile-info.service';
import { ProfileUpdateService } from '../../Services/update-user-profile.service';
import Swal from 'sweetalert2';

@Component({
  standalone: false,
  selector: 'app-profile-info',
  templateUrl: './profile-info.component.html',
  styleUrls: ['./profile-info.component.css']
})
export class ProfileInfoComponent implements OnInit {
  user: UserProfile = {
    id: 0,
    fullName: '',
    email: '',
    role: '',
    phone: '',
    gender: '',
    dateOfBirth: '',
  };

  originalUser!: UserProfile;
  editing = false;

  constructor(
    private profileService: ProfileService,
    private profileUpdateService: ProfileUpdateService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.profileService.getUserProfile().subscribe({
      next: (res) => {
        let dobFormatted = '';
        if (res.dateOfBirth) {
          const dob = new Date(res.dateOfBirth);
          const year = dob.getFullYear();
          const month = String(dob.getMonth() + 1).padStart(2, '0');
          const day = String(dob.getDate()).padStart(2, '0');
          dobFormatted = `${year}-${month}-${day}`;
        }

        this.user = { ...res, dateOfBirth: dobFormatted };
        this.originalUser = { ...this.user };
      },
      error: (err) => console.error('Failed to load user profile:', err)
    });
  }

  enableEdit(): void {
    this.editing = true;
  }

  cancelEdit(): void {
    this.editing = false;
    this.user = { ...this.originalUser }; // revert changes
  }

  saveProfile(): void {
    if (JSON.stringify(this.user) === JSON.stringify(this.originalUser)) {
      Swal.fire('No Changes', 'You have not made any changes to update.', 'info');
      return;
    }

    if (this.user.phone && !/^\d{10}$/.test(this.user.phone)) {
      Swal.fire('Invalid Phone', 'Phone number must be exactly 10 digits.', 'warning');
      return;
    }

    let payload = { ...this.user };
    if (payload.dateOfBirth) {
      const dob = new Date(payload.dateOfBirth);
      const year = dob.getFullYear();
      const month = String(dob.getMonth() + 1).padStart(2, '0');
      const day = String(dob.getDate()).padStart(2, '0');
      payload.dateOfBirth = `${year}-${month}-${day}` as any;
    }

    this.profileUpdateService.updateUserProfile(payload).subscribe({
      next: (message) => {
        Swal.fire('Success', message, 'success');
        this.editing = false;
        this.loadProfile();
      },
      error: (err) => {
        Swal.fire('Error', 'Failed to update profile', 'error');
        console.error(err);
      }
    });
  }
}

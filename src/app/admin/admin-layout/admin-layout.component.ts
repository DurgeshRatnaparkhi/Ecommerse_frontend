import { Router } from '@angular/router';
import { Component } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {
logout(): void {
  localStorage.removeItem('jwtToken');
  window.location.href = '/#';
  
}
}

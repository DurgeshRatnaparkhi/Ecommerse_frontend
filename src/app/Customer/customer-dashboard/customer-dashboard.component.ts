import { Component, OnInit } from '@angular/core';
import { jwtDecode } from 'jwt-decode';

@Component({
  selector: 'app-customer-dashboard',
  standalone: false,
  templateUrl: './customer-dashboard.component.html',
  styleUrls: ['./customer-dashboard.component.css']
})
export class CustomerDashboardComponent implements OnInit {
  customerName: string = '';
  activeTab: 'welcome' | 'profile' | 'wishlist' | 'orders' = 'welcome';

  ngOnInit(): void {
    const jwtToken = localStorage.getItem('jwtToken');

    if (jwtToken) {
      try {
        const decoded: any = jwtDecode(jwtToken);
        this.customerName = decoded.fullName;
      } catch (error) {
        console.error('Invalid token:', error);
      }
    }
  }

  logout(): void {
    localStorage.removeItem('jwtToken');
    window.location.href = '/login';
  }
}

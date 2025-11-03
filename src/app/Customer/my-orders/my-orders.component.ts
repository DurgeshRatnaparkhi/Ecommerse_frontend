import { Component, OnInit } from '@angular/core';
import { OrderResponse } from '../../Models/order.model';
import { OrderService } from '../../Services/order.service';

@Component({
  standalone: false,
  selector: 'app-my-orders',
  templateUrl: './my-orders.component.html',
  styleUrls: ['./my-orders.component.css']
})
export class MyOrdersComponent implements OnInit {
  orders: OrderResponse[] = [];
  loading = true;

  // Pagination
  currentPage: number = 1;
  ordersPerPage: number = 5;
  paginatedOrders: OrderResponse[] = [];

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.orderService.getUserOrders().subscribe({
      next: (res) => {
        this.orders = res;
        this.updatePagination();
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to fetch orders:', err);
        this.loading = false;
      }
    });
  }

  get totalPages(): number {
    return Math.ceil(this.orders.length / this.ordersPerPage);
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  updatePagination(): void {
    const start = (this.currentPage - 1) * this.ordersPerPage;
    const end = start + this.ordersPerPage;
    this.paginatedOrders = this.orders.slice(start, end);
  }

  getStatusClass(status: string): string {
    switch (status.toUpperCase()) {
      case 'PLACED': return 'badge bg-primary';
      case 'PROCESSING': return 'badge bg-warning text-dark';
      case 'SHIPPED': return 'badge bg-info text-dark';
      case 'DELIVERED': return 'badge bg-success';
      case 'CANCELLED': return 'badge bg-danger';
      default: return 'badge bg-secondary';
    }
  }
}

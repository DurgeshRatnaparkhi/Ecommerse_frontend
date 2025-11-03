import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { OrderService } from '../../Services/order.service';
import Swal from 'sweetalert2';

type OrderItem = {
  productId?: number;
  productName: string;
  quantity: number;
  price?: number;
  totalItemCost?: number;
  imageUrl?: string;
};

export type OrderVM = {
  id: number;
  userId?: number;
  userName?: string;
  orderDate: string | Date;
  deliveryDate?: string | Date | null;
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus: string;
  totalAmount: number;
  items: OrderItem[];
  houseNo?: string;
  street?: string;
  district?: string;
  city?: string;
  state?: string;
  pincode?: string | number;
  country?: string;
  newStatus: string;
  _saving?: boolean;
  _expanded?: boolean;
  _haystack?: string;
};

@Component({
  standalone: false,
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.css']
})
export class AdminOrdersComponent implements OnInit, OnDestroy {
  // expose Math to template (fixes Math.min usage)
  public Math = Math;

  // master arrays
  allOrders: OrderVM[] = [];
  filteredOrders: OrderVM[] = [];

  // paged display
  pagedOrders: OrderVM[] = [];
  loading = true;

  // search & debounce
  searchTerm = '';
  private search$ = new Subject<string>();
  private subs: Subscription[] = [];

  // pagination state
  pageSize = 8;
  currentPage = 0;
  totalPages = 0;
  pages: number[] = [];

  private Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true
  });

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.subs.push(
      this.search$.pipe(debounceTime(300)).subscribe(q => {
        this.applyFilter(q);
      })
    );

    this.loadOrders();
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  private mapOrder(o: any): OrderVM {
    return {
      id: o.orderId,
      userId: o.userId,
      userName: o.userName ?? o.orderedBy ?? 'N/A',
      orderDate: o.orderDate,
      deliveryDate: o.deliveryDate ?? null,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      orderStatus: o.orderStatus ?? 'PLACED',
      totalAmount: o.totalAmount ?? 0,
      items: Array.isArray(o.items) ? o.items : [],
      houseNo: o.houseNo,
      street: o.street,
      district: o.district,
      city: o.city,
      state: o.state,
      pincode: o.pincode,
      country: o.country,
      newStatus: o.orderStatus ?? 'PLACED',
      _saving: false,
      _expanded: false,
      _haystack: '' // will be filled in loadOrders()
    };
  }

  loadOrders(): void {
    this.loading = true;
    this.orderService.getAllOrders().subscribe({
      next: (res: any[]) => {
        const mapped = (res || []).map(r => {
          const vm = this.mapOrder(r);
          vm._haystack = this.buildHaystack(vm);
          return vm;
        });
        this.allOrders = this.sortByPriorityAndDate(mapped);
        this.applyFilter(this.searchTerm, false);
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load admin orders', err);
        this.loading = false;
        Swal.fire('Error', 'Failed to load orders', 'error');
      }
    });
  }

  onSearchChange(q?: string) {
    this.searchTerm = q ?? this.searchTerm;
    this.search$.next(this.searchTerm);
  }

  private buildHaystack(o: OrderVM): string {
    const parts = [
      o.id, o.userName, o.orderStatus, o.paymentStatus, o.paymentMethod,
      o.houseNo, o.street, o.district, o.city, o.state, o.pincode
    ].filter(Boolean).map(v => String(v).toLowerCase());
    return parts.join(' ');
  }

  applyFilter(query: string, resetPage = true): void {
    const q = (query || '').trim().toLowerCase();
    if (!q) {
      this.filteredOrders = [...this.allOrders];
    } else {
      this.filteredOrders = this.allOrders.filter(o => (o._haystack || '').includes(q));
    }
    if (resetPage) this.currentPage = 0;
    this.updatePagination();
  }

  private updatePagination(): void {
    this.totalPages = Math.max(1, Math.ceil(this.filteredOrders.length / this.pageSize));
    this.pages = Array.from({ length: this.totalPages }, (_, i) => i);
    if (this.currentPage >= this.totalPages) this.currentPage = this.totalPages - 1;
    if (this.currentPage < 0) this.currentPage = 0;
    const start = this.currentPage * this.pageSize;
    this.pagedOrders = this.filteredOrders.slice(start, start + this.pageSize);
  }

  changePage(page: number) {
    if (page < 0) page = 0;
    if (page >= this.totalPages) page = this.totalPages - 1;
    this.currentPage = page;
    this.updatePagination();
    const el = document.querySelector('.card-body');
    if (el) (el as HTMLElement).scrollIntoView({ behavior: 'smooth' });
  }

  private statusPriority(status?: string): number {
    if (!status) return 99;
    switch (status.toUpperCase()) {
      case 'PLACED': return 1;
      case 'PROCESSING': return 2;
      case 'SHIPPED': return 3;
      case 'PENDING': return 4;
      case 'DELIVERED': return 5;
      case 'CANCELLED': return 6;
      default: return 50;
    }
  }

  private sortByPriorityAndDate(list: OrderVM[]): OrderVM[] {
    return list.sort((a, b) => {
      const pa = this.statusPriority(a.orderStatus);
      const pb = this.statusPriority(b.orderStatus);
      if (pa !== pb) return pa - pb;
      const da = new Date(a.orderDate).getTime();
      const db = new Date(b.orderDate).getTime();
      return db - da;
    });
  }

  toggleExpand(order: OrderVM): void {
    this.allOrders.forEach(o => {
      if (o.id !== order.id) o._expanded = false;
    });
    order._expanded = !order._expanded;
    const idx = this.filteredOrders.findIndex(o => o.id === order.id);
    if (idx >= 0) {
      const pageOfOrder = Math.floor(idx / this.pageSize);
      if (pageOfOrder !== this.currentPage) {
        this.currentPage = pageOfOrder;
        this.updatePagination();
      } else {
        this.updatePagination();
      }
    }
  }

  isExpanded(order: OrderVM): boolean {
    return !!order._expanded;
  }

  trackByOrder = (_: number, o: OrderVM) => o.id;

  formatAddress(o: OrderVM): string {
    const parts = [o.houseNo, o.street, o.district, o.city, o.state, o.pincode, o.country].filter(Boolean);
    return parts.length ? parts.join(', ') : '—';
  }

  getStatusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PLACED': return 'badge rounded-pill bg-primary';
      case 'PROCESSING': return 'badge rounded-pill bg-warning text-dark';
      case 'SHIPPED': return 'badge rounded-pill bg-info text-dark';
      case 'PENDING': return 'badge rounded-pill bg-secondary';
      case 'DELIVERED': return 'badge rounded-pill bg-success';
      case 'CANCELLED': return 'badge rounded-pill bg-danger';
      default: return 'badge rounded-pill bg-secondary';
    }
  }

  updateStatus(order: OrderVM): void {
    if ((order.newStatus || '').toUpperCase() === (order.orderStatus || '').toUpperCase()) {
      Swal.fire('No Change', 'Status is already set to that value', 'info');
      return;
    }

    order._saving = true;
    this.orderService.updateOrderStatus(order.id, order.newStatus).subscribe({
      next: () => {
        order.orderStatus = order.newStatus;
        order._saving = false;
        order._haystack = this.buildHaystack(order);
        this.Toast.fire({
          icon: 'success',
          title: 'Order updated — user notified by email'
        });
        this.allOrders = this.sortByPriorityAndDate(this.allOrders);
        this.applyFilter(this.searchTerm, false);
      },
      error: (err) => {
        console.error('Failed to update status', err);
        order._saving = false;
        Swal.fire('Error', 'Failed to update status', 'error');
      }
    });
  }
}

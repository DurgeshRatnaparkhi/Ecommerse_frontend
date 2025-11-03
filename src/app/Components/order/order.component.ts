import { Component, OnInit } from '@angular/core';
import { OrderService } from '../../Services/order.service';
import { OrderSummary, OrderRequest, Address } from '../../Models/order.model';
import { JwtHelperService } from '@auth0/angular-jwt';
import { jwtDecode } from 'jwt-decode';
import Swal from 'sweetalert2';

declare var Razorpay: any;

@Component({
  standalone: false,
  selector: 'app-order',
  templateUrl: './order.component.html',
  styleUrls: ['./order.component.css']
})
export class OrderComponent implements OnInit {
  summary: OrderSummary | null = null;
  address: Address = {
    houseNo: '',
    street: '',
    city: '',
    state: '',
    pincode: '', // initialize to empty string (coercion handled in validation)
    district: ''
  };
  paymentMethod: string = 'RAZORPAY';
  agreeTerms: boolean = false;

  isForSomeoneElse: boolean = false;
  firstName: string = '';
  lastName: string = '';
  customerName: string = '';
  orderPlaced: boolean = false; // NEW FLAG

  previousAddresses: Address[] = [];
  selectedPreviousAddressId: number | null = null;

  constructor(private orderService: OrderService, private jwtHelper: JwtHelperService) {}

  ngOnInit(): void {
    this.loadPreviousAddresses();
    this.loadSummary();
    this.extractUserNameFromToken();
  }

  loadPreviousAddresses() {
    this.orderService.getPreviousAddresses().subscribe({
      next: (addresses) => {
        this.previousAddresses = addresses || [];
        if (this.previousAddresses.length > 0) {
          // Auto-select the first address if backend provides id use it; otherwise just pick first
          const first = this.previousAddresses[0] as any;
          this.selectedPreviousAddressId = first?.id ?? null;
          this.address = { ...this.previousAddresses[0] };
        }
      },
      error: (err) => console.error('Error loading previous addresses:', err)
    });
  }

  onSelectPreviousAddress() {
    const selected = this.previousAddresses.find(
      (addr: any) => addr.id === this.selectedPreviousAddressId
    );
    if (selected) {
      this.address = { ...selected };
    }
  }

  loadSummary() {
    // If address is empty backend may return error — ensure address object is present
    this.orderService.getOrderSummary(this.address).subscribe({
      next: (data) => this.summary = data,
      error: (err) => console.error('Error loading summary:', err)
    });
  }

  extractUserNameFromToken() {
    const token = localStorage.getItem('jwtToken');
    if (token && !this.jwtHelper.isTokenExpired(token)) {
      try {
        const decoded: any = jwtDecode(token);
        this.customerName = decoded?.fullName || decoded?.name || '';
        const parts = String(this.customerName).trim().split(' ');
        this.firstName = parts[0] || '';
        this.lastName = parts.slice(1).join(' ') || '';
      } catch (e) {
        console.warn('Failed to decode token for username', e);
      }
    }
  }

  isAddressValid(): boolean {
    const a = this.address;

    // defensively coerce to string then trim
    const houseNoOk = String(a.houseNo || '').trim().length > 0;
    const streetOk = String(a.street || '').trim().length > 0;
    const cityOk = String(a.city || '').trim().length > 0;
    const stateOk = String(a.state || '').trim().length > 0;
    const districtOk = String(a.district || '').trim().length > 0;

    // pincode may be string or number; coerce to number safely
    const pincodeNum = a.pincode !== undefined && a.pincode !== null ? Number(a.pincode) : NaN;
    const pincodeOk = !Number.isNaN(pincodeNum) && pincodeNum > 0;

    return houseNoOk && streetOk && cityOk && stateOk && districtOk && pincodeOk;
  }

  placeOrder() {
    if (!this.isAddressValid()) {
      Swal.fire({
        icon: 'error',
        title: 'Incomplete Address',
        text: 'Please fill out all address fields correctly.'
      });
      return;
    }

    if (this.paymentMethod === 'RAZORPAY') {
      this.launchRazorpay();
    } else {
      this.placeCODOrder();
    }
  }

  placeCODOrder() {
    const request: OrderRequest = {
      paymentMethod: 'COD',
      shippingAddress: this.address,
      orderedBy: this.isForSomeoneElse ? `${this.firstName} ${this.lastName}` : this.customerName
    };

    this.orderService.checkout(request).subscribe({
      next: (res) => {
        Swal.fire({
          icon: 'success',
          title: 'Order Placed',
          text: `Your order has been placed successfully! Status: ${res.orderStatus}`,
          timer: 2000,
          timerProgressBar: true,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
        });

        this.resetOrderState(); // 👈 clear form and hide
      },
      error: (err) => {
        console.error('Place COD order error', err);
        Swal.fire('Error', 'Order failed. Please try again.', 'error');
      }
    });
  }

  launchRazorpay() {
    if (!this.summary) return;

    const amountInPaise = Math.round((this.summary.totalAmount ?? 0) * 100);

    const options: any = {
      key: 'rzp_test_jSZVcB258ukS3n',
      amount: amountInPaise,
      currency: 'INR',
      name: 'NAFED Ecommerce',
      description: 'Order Payment',
      handler: (response: any) => {
        this.placePaidOrder(response.razorpay_payment_id);
      },
      prefill: {
        name: this.isForSomeoneElse ? `${this.firstName} ${this.lastName}` : this.customerName,
        email: '',
        contact: ''
      },
      theme: { color: '#007bff' }
    };

    try {
      const rzp = new Razorpay(options);
      rzp.open();
    } catch (e) {
      console.error('Razorpay launch error', e);
      Swal.fire('Error', 'Payment popup could not be opened.', 'error');
    }
  }

  placePaidOrder(paymentId: string) {
    const request: OrderRequest = {
      paymentMethod: 'RAZORPAY',
      shippingAddress: this.address,
      orderedBy: this.isForSomeoneElse ? `${this.firstName} ${this.lastName}` : this.customerName
    };

    this.orderService.checkout(request).subscribe({
      next: (res) => {
        Swal.fire({
          icon: 'success',
          title: 'Payment Successful',
          text: `Order placed with Payment ID: ${paymentId}`,
          timer: 2000,
          timerProgressBar: true,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
        });

        this.resetOrderState(); // 👈 clear form and hide
      },
      error: (err) => {
        console.error('Place paid order error', err);
        Swal.fire('Error', 'Order failed after payment. Contact support.', 'error');
      }
    });
  }

  resetOrderState() {
    this.paymentMethod = 'RAZORPAY';
    this.agreeTerms = false;

    this.address = {
      houseNo: '',
      street: '',
      city: '',
      state: '',
      pincode: '', // keep consistent as string
      district: ''
    };

    this.firstName = '';
    this.lastName = '';
    this.isForSomeoneElse = false;

    this.orderPlaced = true;  // ✅ Show thank you
  }
}

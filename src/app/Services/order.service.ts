import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  OrderSummary,
  OrderRequest,
  OrderResponse,
  Address
} from '../Models/order.model';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private ordersBase = `${environment.apiUrl}/api/orders`;
  private adminBase  = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  /** Get order summary for given address */
  getOrderSummary(address: Address): Observable<OrderSummary> {
    return this.http.post<OrderSummary>(`${this.ordersBase}/summary`, address);
  }

  /** Checkout and place order */
  checkout(orderData: OrderRequest): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(`${this.ordersBase}/checkout`, orderData);
  }

  /** Get all orders of current user */
  getUserOrders(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(`${this.ordersBase}/myorders`);
  }

  /** Get all previous addresses of current user */
  getPreviousAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(`${this.ordersBase}/myAddress`);
  }

  /** ADMIN: list all orders (flat shape from backend) */
  getAllOrders(): Observable<any[]> {
    return this.http.get<any[]>(`${this.ordersBase}/AllOrders`);
  }

  
  updateOrderStatus(orderId: number, orderStatus: string): Observable<string> {
    return this.http.put<string>(
      `${this.adminBase}/${orderId}/status`,
      { orderStatus },
      { responseType: 'text' as 'json' }
    );
  }
}

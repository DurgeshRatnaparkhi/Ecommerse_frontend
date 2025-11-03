// src/app/models/order.model.ts

/**
 * Shared product/item shape used in orders throughout the app.
 */
export interface OrderItem {
  productId?: number;        // optional in some backend responses
  productName: string;
  price?: number;
  quantity: number;
  totalItemCost?: number;
  imageUrl?: string;
}

/**
 * Order summary DTO shown during checkout review
 */
export interface OrderSummary {
  products: OrderItem[];
  subtotal: number;
  tax: number;
  totalAmount: number;
}

/**
 * Shipping address DTO
 */
export interface Address {
  houseNo?: string;
  street?: string;
  city?: string;
  state?: string;
  pincode?: number | string;
  district?: string;
  country?: string;
}

/**
 * Request to create an order
 */
export interface OrderRequest {
  paymentMethod: string;
  shippingAddress: Address;
  orderedBy?: string; // optional friendly name
}

/**
 * Response returned after creating / fetching order(s)
 * (kept generic so it matches your backend shape)
 */
export interface OrderResponse {
  orderId: number;
  orderStatus: string;
  orderDate?: string;
  totalAmount: number;
  items: {
    productName: string;
    quantity: number;
    totalItemCost: number;
  }[];
  shippingAddress?: Address;
  paymentStatus?: string;
  paymentMethod?: string;
  userName?: string;
  // other fields from backend are allowed but optional
  [key: string]: any;
}

/**
 * ViewModel used by admin UI.
 * This includes some small UI helper properties (_saving, _expanded, _haystack)
 * so components (like admin-orders) can safely rely on them without extra casting.
 */
export interface OrderVM {
  id: number;                  // mapped from orderId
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

  // UI helpers
  newStatus: string;
  _saving?: boolean;
  _expanded?: boolean;

  // internal search haystack used by the admin/clients for fast filtering
  _haystack?: string;
}

export interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  totalItemCost: number;
   quantityAvailable: number; // ✅ Add this
    imageData?: string; 
    imageUrl?: string;
}

export interface Cart {
  cartId: number;
  userId: number;
  items: CartItem[];
  totalAmount: number;
}

export interface CartRequest {
  productId: number;
  quantity: number;
}

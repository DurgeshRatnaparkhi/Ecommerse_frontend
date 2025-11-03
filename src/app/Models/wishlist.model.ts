
export interface WishlistItem {
  id: number;
  productId: number;
  productName: string;
  imageUrl: string | null; 
  brand: string;
  category: string;
  rating: number;
  active: boolean; 
  imageData?: string | null; 
}
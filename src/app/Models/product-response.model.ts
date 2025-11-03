export interface ProductResponseDTO {
  id: number;
  name: string;
  price: number;
  rating: number;
  reviewCount?: number;
  avgRating?: number;
  imageUrl?: string;
  brand?: string;
  category?: string;
  quantityAvailable?: number;
}
export interface PagedResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProductResponseDTO, PagedResponse } from '../Models/product-response.model';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class FeaturedProductService {
  private baseUrl = `${environment.apiUrl}/products`;

  constructor(private http: HttpClient) {}

  getFeaturedProducts(limit: number = 4): Observable<ProductResponseDTO[]> {
    return this.http.get<ProductResponseDTO[]>(`${this.baseUrl}/featured?limit=${limit}`);
  }

  getProductById(id: number): Observable<ProductResponseDTO> {
    return this.http.get<ProductResponseDTO>(`${this.baseUrl}/${id}`);
  }

  getProducts(filters: {
    category?: string | null;
    search?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    availability?: string;
    sort?: string;
    page: number;
    size: number;
  }): Observable<PagedResponse<ProductResponseDTO>> {
    let params = new HttpParams()
      .set('page', filters.page.toString())
      .set('size', filters.size.toString());

    if (filters.category) params = params.set('category', filters.category);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.minPrice != null) params = params.set('minPrice', filters.minPrice.toString());
    if (filters.maxPrice != null) params = params.set('maxPrice', filters.maxPrice.toString());
    if (filters.sort) {
      if (filters.sort === 'priceAsc') params = params.set('sort', 'price,asc');
      else if (filters.sort === 'priceDesc') params = params.set('sort', 'price,desc');
      else if (filters.sort === 'newest') params = params.set('sort', 'createdAt,desc');
    }
    if (filters.availability && filters.availability !== 'all') {
      params = params.set('availability', filters.availability);
    }

     if (filters.sort) {
  
    params = params.set('sort', filters.sort);
  }

    return this.http.get<PagedResponse<ProductResponseDTO>>(this.baseUrl, { params });
  }

  getCategories(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiUrl}/categories`);
  }
  
   //New helper method to generate backend image URL
  
  getProductImageUrl(productId: number): string {
    return `${environment.apiUrl}/admin/products/getProductImage/${productId}`;
  }

}

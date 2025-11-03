import { ProductResponseDTO } from '../Models/product-response.model';

/**
 * Ensure all optional numeric fields in ProductResponseDTO have default values.
 */
export function normalizeProduct(product: ProductResponseDTO): ProductResponseDTO {
  return {
    ...product,
    reviewCount: product.reviewCount ?? 0,
    avgRating: product.avgRating ?? 0,
    quantityAvailable: product.quantityAvailable ?? 0,
    price: product.price ?? 0,
  };
}

/**
 * Normalize an array of products
 */
export function normalizeProducts(products: ProductResponseDTO[]): ProductResponseDTO[] {
  return products.map(normalizeProduct);
}

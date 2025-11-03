import { Component, OnInit, ViewChild } from '@angular/core';
import { ProductService, ProductDto } from '../product.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-product-management',
  standalone:false,
  templateUrl: './product-management.component.html',
  styleUrls: ['./product-management.component.css']
})
export class ProductManagementComponent implements OnInit {
  products: ProductDto[] = [];
  filteredProducts: ProductDto[] = [];
  currentProduct: ProductDto = {
    name: '',
    price: 0,
    quantityAvailable: 0,
    category: '',
    description: '',
    brand: '',
    // userId: 0,
    isActive: true
  };
  selectedFile: File | undefined = undefined; // Changed from File | null to File | undefined
  selectedImageUrl: string | undefined = undefined; //For Image Modal
  isEditMode = false;
  searchTerm = '';
  @ViewChild('productModal') productModal: any;
  @ViewChild('deleteModal') deleteModal: any;
  @ViewChild('imageModal') imageModal: any;

  constructor(
    private productService: ProductService,
    private modalService: NgbModal,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productService.getAllProducts().subscribe({
      next: (products) => {
        this.products = products;
        this.filteredProducts = products;
      },
      error: () => this.toastr.error('Failed to load products')
    });
  }

  filterProducts(): void {
    this.filteredProducts = this.products.filter(p =>
      p.name.toLowerCase().includes(this.searchTerm.toLowerCase())
    );
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.currentProduct = { name: '', price: 1, quantityAvailable: 0, category: '', description: '', brand: ''
    , isActive: true };
    this.selectedFile = undefined; // Changed from null to undefined
    this.modalService.open(this.productModal);
  }

  getImageUrl(imageUrl: string | undefined): string {
    return imageUrl ? `${environment.apiUrl}${imageUrl}` : 'assets/placeholder.jpg';
}
  openEditModal(product: ProductDto): void {
    this.isEditMode = true;
    this.currentProduct = { ...product };
    this.selectedFile = undefined; // Changed from null to undefined
    this.modalService.open(this.productModal);
  }

  openDeleteModal(product: ProductDto): void {
    this.currentProduct = { ...product };
    this.modalService.open(this.deleteModal);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.selectedFile = input.files[0];
    } else {
      this.selectedFile = undefined; // Changed from null to undefined
    }
  }

  // saveProduct(): void {
  //   if (this.isEditMode && this.currentProduct.id) {
  //     this.productService.updateProduct(this.currentProduct.id, this.currentProduct, this.selectedFile).subscribe({
  //       next: () => {
  //         this.toastr.success('Product updated successfully');
  //         this.loadProducts();
  //         this.modalService.dismissAll();
  //       },
  //       error: () => this.toastr.error('Failed to update product')
  //     });
  //   } else {
  //     this.productService.addProduct(this.currentProduct, this.selectedFile).subscribe({
  //       next: () => {
  //         this.toastr.success('Product added successfully');
  //         this.loadProducts();
  //         this.modalService.dismissAll();
  //       },
  //       error: () => this.toastr.error('Failed to add product')
  //     });
  //   }
  // }


  saveProduct(): void {
  // Extra validations
  if (!this.currentProduct.name?.trim()) {
    this.toastr.warning('Name is required');
    return;
  }

  if (this.currentProduct.price < 1) {
    this.toastr.warning('Price must be at least 1');
    return;
  }

  if (this.currentProduct.quantityAvailable < 0) {
    this.toastr.warning('Quantity cannot be negative');
    return;
  }

  if (!this.currentProduct.category?.trim()) {
    this.toastr.warning('Category is required');
    return;
  }

  if (!this.currentProduct.brand?.trim()) {
    this.toastr.warning('Brand is required');
    return;
  }

  if (!this.currentProduct.description?.trim()) {
    this.toastr.warning('Description is required');
    return;
  }

  if (this.isEditMode && this.currentProduct.id) {
    this.productService.updateProduct(this.currentProduct.id, this.currentProduct, this.selectedFile).subscribe({
      next: () => {
        this.toastr.success('Product updated successfully');
        this.loadProducts();
        this.modalService.dismissAll();
      },
      error: () => this.toastr.error('Failed to update product')
    });
  } else {
    this.productService.addProduct(this.currentProduct, this.selectedFile).subscribe({
      next: () => {
        this.toastr.success('Product added successfully');
        this.loadProducts();
        this.modalService.dismissAll();
      },
      error: () => this.toastr.error('Failed to add product')
    });
  }
}


   openImageModal(imageUrl: string | undefined): void {
    this.selectedImageUrl = this.getImageUrl(imageUrl);
    console.log('Opening image modal with URL:', this.selectedImageUrl);
    this.modalService.open(this.imageModal, { centered: true, size: 'lg' });
  }

  confirmDelete(): void {
    if (this.currentProduct.id) {
      this.productService.deleteProduct(this.currentProduct.id).subscribe({
        next: () => {
          this.toastr.success('Product deleted successfully');
          this.loadProducts();
          this.modalService.dismissAll();
        },
        error: () => this.toastr.error('Failed to delete product')
      });
    }
  }
}
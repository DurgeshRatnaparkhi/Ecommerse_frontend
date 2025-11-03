import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FeaturedProductService } from '../../Services/user-product.service';

@Component({
  selector: 'app-categories',
  standalone: false,
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.css'
})
export class CategoriesComponent  implements OnInit{
   categories: string[] = [];

  constructor(
    private productService: FeaturedProductService,
    private router: Router
  ) {}

  ngOnInit() {
    this.productService.getCategories().subscribe((cats) => {
      this.categories = cats;
    });
  }

  goToCategory(category: string) {
    // Navigate to shop with category query param to pre-select filter
    this.router.navigate(['/shop'], { queryParams: { category } });
  }
}
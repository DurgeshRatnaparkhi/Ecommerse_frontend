import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReviewService, ReviewRequest, ReviewResponse, ProductReviewSummary } from '../../Services/review.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-review',
  standalone: false,
  templateUrl: './review.component.html',
  styleUrls: ['./review.component.css']
})
export class ReviewComponent implements OnInit {
  productId!: number;

  reviews: ReviewResponse[] = [];
  newReview: ReviewRequest = { rating: 0, comment: '' };
  hoverRating = 0;

  averageRating = 0;
  ratingBreakdown: { [key: number]: number } = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  loading = false;

  constructor(private reviewService: ReviewService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    // Get productId from query params
    this.route.queryParams.subscribe(params => {
      const pid = params['productId'];
      if (!pid) {
        Swal.fire('Error', 'Product ID missing', 'error');
        console.error('Product ID missing in query params!');
        return;
      }
      this.productId = +pid;
      this.loadReviews();
    });
  }

  private loadReviews() {
    if (!this.productId) return;

    this.loading = true;
    this.reviewService.getReviews(this.productId).subscribe({
      next: (data: ProductReviewSummary) => {
        this.reviews = data?.reviews ?? [];
        this.averageRating = data?.averageRating ?? (this.reviews.length ? (this.reviews.reduce((s, r) => s + r.rating, 0) / this.reviews.length) : 0);
        this.calculateRatingBreakdown();
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        console.error('Failed to load reviews', err);
        Swal.fire('Error', 'Failed to load reviews', 'error');
      }
    });
  }

  calculateRatingBreakdown() {
    this.ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    this.reviews.forEach(r => {
      if (r && r.rating >= 1 && r.rating <= 5) this.ratingBreakdown[r.rating]++;
    });
  }

  submitReview() {
    if (!this.productId) {
      Swal.fire('Error', 'Product ID missing. Cannot submit review.', 'error');
      return;
    }

    if (this.newReview.rating < 1 || this.newReview.rating > 5) {
      Swal.fire('Validation', 'Please select a rating between 1 and 5', 'warning');
      return;
    }

    this.reviewService.addReview(this.productId, this.newReview).subscribe({
      next: (res) => {
        Swal.fire('Success', 'Review submitted!', 'success');

        this.reviews.unshift(res);
        this.newReview = { rating: 0, comment: '' };
        this.calculateRatingBreakdown();

        const total = this.reviews.reduce((acc, r) => acc + r.rating, 0);
        this.averageRating = total / this.reviews.length;
      },
      error: (err) => {
        console.error('Failed to submit review', err);
        Swal.fire('Error', 'Failed to submit review', 'error');
      }
    });
  }
}

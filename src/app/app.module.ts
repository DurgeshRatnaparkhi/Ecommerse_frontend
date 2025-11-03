import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HeaderComponent } from './Components/header/header.component';
import { FooterComponent } from './Components/footer/footer.component';
import { HomeComponent } from './Components/home/home.component';
import { LoginComponent } from './Components/login/login.component';
import { SignupComponent } from './Components/signup/signup.component';
import { HeroComponent } from './Components/hero/hero.component';
import { CategoriesComponent } from './Components/categories/categories.component';
import { FeaturedProductsComponent } from './Components/featured-products/featured-products.component';
import { BannerComponent } from './Components/banner/banner.component';
import { TestimonialsComponent } from './Components/testimonials/testimonials.component';
import { NewsletterComponent } from './Components/newsletter/newsletter.component';
import { QuickViewModalComponent } from './Components/quick-view-modal/quick-view-modal.component';
import { CartSidebarComponent } from './Components/cart-sidebar/cart-sidebar.component';
import { FormsModule } from '@angular/forms';
import { AdminDashboardComponent } from './Components/admin-dashboard/admin-dashboard.component';
import { CustomerDashboardComponent } from './Customer/customer-dashboard/customer-dashboard.component';
//import { HttpClientModule } from '@angular/common/http'; // ✅ Required for AuthService
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { SignupSuccessDialogComponent } from './Shared/signup-success-dialog/signup-success-dialog.component'; // Adjust path if needed
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { ToastrModule } from 'ngx-toastr';
import { AdminModule } from './admin/admin.module';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ForgotPasswordComponent } from './Components/forgot-password/forgot-password.component';
import { VerifyOtpComponent } from './Components/verify-otp/verify-otp.component';
import { ResetPasswordComponent } from './Components/reset-password/reset-password.component';
import { OrderComponent } from './Components/order/order.component';
import { ShopComponent } from './Components/shop/shop.component';
import { ProfileInfoComponent } from './Customer/profile-info/profile-info.component';
import { WishlistComponent } from './Customer/wishlist/wishlist.component';
import { MyOrdersComponent } from './Customer/my-orders/my-orders.component';
import { ReviewComponent } from './Components/review/review.component';
import { LoginSuccessComponent } from './Components/login-success/login-success.component';



@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    HomeComponent,
    LoginComponent,
    SignupComponent,
    HeroComponent,
    CategoriesComponent,
    FeaturedProductsComponent,
    BannerComponent,
    TestimonialsComponent,
    NewsletterComponent,
    QuickViewModalComponent,
    CartSidebarComponent,
    AdminDashboardComponent,
  
    CustomerDashboardComponent,
    SignupSuccessDialogComponent,
    ForgotPasswordComponent,
    VerifyOtpComponent,
    ResetPasswordComponent,
    OrderComponent,
    ResetPasswordComponent,
     ShopComponent,
     ProfileInfoComponent,
     WishlistComponent,
     MyOrdersComponent,
     ReviewComponent,
     LoginSuccessComponent
     
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    MatDialogModule,
    MatButtonModule, // <-- Add this for dialog buttons
    FormsModule,
     ReactiveFormsModule,
    HttpClientModule, // ✅ Required for AuthService
     NgbModule,
    ToastrModule.forRoot(),
    AdminModule,
    
   
    // ,RouterModule.forRoot([
    //   { path: 'admin', loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule) },
    //   { path: '', redirectTo: '/admin', pathMatch: 'full' }
    // ])
  ],
  providers: [
    { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
    JwtHelperService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
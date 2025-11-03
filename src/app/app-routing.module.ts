import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './Components/login/login.component';
import { SignupComponent } from './Components/signup/signup.component';
import { AdminDashboardComponent } from './Components/admin-dashboard/admin-dashboard.component';
import { CustomerDashboardComponent } from './Customer/customer-dashboard/customer-dashboard.component';
import { AuthGuard } from './guards/auth.guard';
import { HomeComponent } from './Components/home/home.component'; // Make sure to import HomeComponent
import { AdminLayoutComponent } from './admin/admin-layout/admin-layout.component';
import { ProductManagementComponent } from './admin/product-management/product-management.component';
import { ForgotPasswordComponent } from './Components/forgot-password/forgot-password.component';
import { VerifyOtpComponent } from './Components/verify-otp/verify-otp.component';
import { ResetPasswordComponent } from './Components/reset-password/reset-password.component'
import { ShopComponent } from './Components/shop/shop.component';
import { CategoriesComponent } from './Components/categories/categories.component';
import { OrderComponent } from './Components/order/order.component';
import { CustomerDashboardRoutingModule } from './Customer/customer-dashboard-routing.module';
import { AdminOrdersComponent } from './admin/admin-orders/admin-orders.component';
import { ReviewComponent } from './Components/review/review.component';
import { LoginSuccessComponent } from './Components/login-success/login-success.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
   { path: 'shop', component: ShopComponent },
   { path: 'categories', component: CategoriesComponent },
{ path: 'order', component: OrderComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'verify-otp', component: VerifyOtpComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'login', component: LoginComponent },
  {path : 'review', component : ReviewComponent},
  { path: 'login-success', component: LoginSuccessComponent },




  {
    path: 'admin',
    canActivate: [AuthGuard],
    component: AdminLayoutComponent,
    children: [
      { path: 'products', component: ProductManagementComponent },
      {path : 'orders' , component: AdminOrdersComponent},

      { path: '', redirectTo: 'products', pathMatch: 'full' }
    ],
    data: { role: 'ADMIN' }
  },
  {
    path: 'customer/dashboard',
    canActivate: [AuthGuard],
    loadChildren: () => import('./Customer/customer-dashboard-routing.module').then(m => m.CustomerDashboardRoutingModule),
    data: { role: 'USER' }
  },

  { path: '**', redirectTo: '/' }
];


@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
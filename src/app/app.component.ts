import { Component, Inject, PLATFORM_ID } from '@angular/core' 
import { Router } from '@angular/router'
import { isPlatformBrowser } from '@angular/common'

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'Nafed_Frontend';
  isBrowser: boolean;

  constructor(
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  isAdminRoute(): boolean {
    if (!this.isBrowser) return false; // Prevent SSR issues
    return this.router.url.startsWith('/admin');
  }
}

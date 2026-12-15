import {
  Component,
  HostListener,
  OnDestroy,
} from '@angular/core';

import {
  Router,
  RouterOutlet,
  NavigationEnd,
} from '@angular/router';

import { filter, Subscription } from 'rxjs';

import { Sidebar } from './shared/components/sidebar/sidebar';
import { Header } from './shared/components/header/header';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, Header],
  templateUrl: './app.html',
})
export class App implements OnDestroy {
  isLoginPage = false;

  private readonly inactivityLimit = 30 * 60 * 1000;

  private inactivityTimer: ReturnType<typeof setTimeout> | null = null;

  private routerSubscription: Subscription;

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {
    this.updateRoute();

    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateRoute();
        this.syncInactivityTimer();
      });

    this.syncInactivityTimer();
  }

  @HostListener('document:mousemove')
  @HostListener('document:click')
  @HostListener('document:keydown')
  @HostListener('document:scroll')
  @HostListener('document:touchstart')
  onUserActivity(): void {
    if (this.isLoginPage || !this.authService.isAuthenticated()) {
      return;
    }

    this.resetInactivityTimer();
  }

  private updateRoute(): void {
    this.isLoginPage = this.router.url.split('?')[0] === '/login';
  }

  private syncInactivityTimer(): void {
    if (this.isLoginPage || !this.authService.isAuthenticated()) {
      this.clearInactivityTimer();
      return;
    }

    this.resetInactivityTimer();
  }

  private resetInactivityTimer(): void {
    this.clearInactivityTimer();

    this.inactivityTimer = setTimeout(() => {
      this.authService.logout();
    }, this.inactivityLimit);
  }

  private clearInactivityTimer(): void {
    if (this.inactivityTimer !== null) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearInactivityTimer();
    this.routerSubscription.unsubscribe();
  }
}

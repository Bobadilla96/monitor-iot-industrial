import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/user.model';

interface NavItem {
  label: string;
  route: string;
  roles: UserRole[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss'
})
export class AppShellComponent {
  private readonly sidebarStorageKey = 'iot_sidebar_collapsed';

  readonly user$ = this.authService.currentUser$;
  readonly sidebarCollapsed = signal(this.readSidebarState());
  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', roles: ['admin', 'operador'] },
    { label: 'Dispositivos', route: '/devices', roles: ['admin', 'operador'] },
    { label: 'Alertas', route: '/alerts', roles: ['admin', 'operador'] },
    { label: 'Config Alertas', route: '/alerts/config', roles: ['admin', 'operador'] }
  ];

  readonly currentSection$ = this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    startWith(new NavigationEnd(0, this.router.url, this.router.url)),
    map((event) => {
      const url = event.urlAfterRedirects;
      if (url.startsWith('/devices')) {
        return 'Dispositivos';
      }
      if (url.startsWith('/alerts/config')) {
        return 'Configuracion de alertas';
      }
      if (url.startsWith('/alerts')) {
        return 'Alertas';
      }
      return 'Dashboard';
    })
  );

  readonly logoText = computed(() => (this.sidebarCollapsed() ? 'IoT' : 'IoT Monitor'));

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  hasAccess(role: UserRole | undefined, item: NavItem): boolean {
    return role ? item.roles.includes(role) : false;
  }

  toggleSidebar(): void {
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    localStorage.setItem(this.sidebarStorageKey, String(next));
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  private readSidebarState(): boolean {
    try {
      return localStorage.getItem(this.sidebarStorageKey) === 'true';
    } catch {
      return false;
    }
  }
}


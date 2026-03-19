import { Routes } from '@angular/router';
import { authChildGuard, authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
    title: 'Login | Monitor IoT'
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('./features/unauthorized/unauthorized.component').then((m) => m.UnauthorizedComponent),
    title: 'Sin permisos | Monitor IoT'
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authChildGuard],
    loadComponent: () => import('./shared/components/layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        title: 'Dashboard | Monitor IoT'
      },
      {
        path: 'devices',
        loadComponent: () => import('./features/devices/device-list/device-list.component').then((m) => m.DeviceListComponent),
        title: 'Dispositivos | Monitor IoT'
      },
      {
        path: 'devices/:id',
        loadComponent: () => import('./features/devices/device-detail/device-detail.component').then((m) => m.DeviceDetailComponent),
        title: 'Detalle dispositivo | Monitor IoT'
      },
      {
        path: 'alerts',
        loadComponent: () => import('./features/alerts/alert-list/alert-list.component').then((m) => m.AlertListComponent),
        title: 'Alertas | Monitor IoT'
      },
      {
        path: 'alerts/config',
        loadComponent: () => import('./features/alerts/alert-config/alert-config.component').then((m) => m.AlertConfigComponent),
        title: 'Configuracion alertas | Monitor IoT'
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];


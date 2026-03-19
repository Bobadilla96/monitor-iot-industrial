import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

function evaluateAccess(url: string, roles?: UserRole[]) {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: url } });
  }

  if (roles?.length && !authService.hasAnyRole(roles)) {
    return router.createUrlTree(['/unauthorized']);
  }

  return true;
}

export const authGuard: CanActivateFn = (route, state) => {
  const roles = route.data?.['roles'] as UserRole[] | undefined;
  return evaluateAccess(state.url, roles);
};

export const authChildGuard: CanActivateChildFn = (childRoute, state) => {
  const roles = childRoute.data?.['roles'] as UserRole[] | undefined;
  return evaluateAccess(state.url, roles);
};


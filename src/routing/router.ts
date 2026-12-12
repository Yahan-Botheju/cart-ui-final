import { useCallback, useEffect, useState } from 'react';
import type { CurrentUserResponse, UserRole } from '../types/api';

export type AppRoute =
  | 'products'
  | 'user-dashboard'
  | 'user-cart'
  | 'admin-dashboard'
  | 'admin-products'
  | 'admin-create'
  | 'login';

const ROUTE_PATHS: Record<AppRoute, string> = {
  products: '/products',
  'user-dashboard': '/user/dashboard',
  'user-cart': '/user/cart',
  'admin-dashboard': '/admin/dashboard',
  'admin-products': '/admin/products',
  'admin-create': '/admin/products/new',
  login: '/login',
};

export function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/products') return 'products';
  if (clean === '/user' || clean === '/user/dashboard') return 'user-dashboard';
  if (clean === '/user/cart' || clean === '/cart') return 'user-cart';
  if (clean === '/admin' || clean === '/admin/dashboard') return 'admin-dashboard';
  if (clean === '/admin/products') return 'admin-products';
  if (clean === '/admin/products/new') return 'admin-create';
  if (clean === '/login') return 'login';
  if (clean.startsWith('/admin')) return 'admin-dashboard';
  if (clean.startsWith('/user')) return 'user-dashboard';
  return 'products';
}

export function routeToPath(route: AppRoute): string {
  return ROUTE_PATHS[route];
}

export function isAdminRoute(route: AppRoute): boolean {
  return (
    route === 'admin-dashboard' ||
    route === 'admin-products' ||
    route === 'admin-create'
  );
}

export function isUserProtectedRoute(route: AppRoute): boolean {
  return route === 'user-dashboard' || route === 'user-cart';
}

export function getEffectiveRole(user: CurrentUserResponse | null): UserRole | null {
  if (!user) return null;
  return user.role === 'ADMIN' ? 'ADMIN' : 'USER';
}

export function resolveAuthorizedRoute(
  requested: AppRoute,
  user: CurrentUserResponse | null,
  sessionReady: boolean
): { route: AppRoute; deniedMessage?: string } {
  if (!sessionReady) {
    return { route: requested };
  }

  const role = getEffectiveRole(user);

  if (!role) {
    if (isAdminRoute(requested)) {
      return {
        route: 'login',
        deniedMessage: 'Sign in with an Admin account to access the Admin console.',
      };
    }
    if (isUserProtectedRoute(requested)) {
      return {
        route: 'login',
        deniedMessage: 'Sign in to access your customer workspace.',
      };
    }
    return { route: requested };
  }

  if (role === 'ADMIN') {
    if (!isAdminRoute(requested)) {
      return {
        route: 'admin-dashboard',
      };
    }
    return { route: requested };
  }

  // role === 'USER'
  if (isAdminRoute(requested)) {
    return {
      route: 'products',
      deniedMessage: 'Access denied: Admin area is restricted to ADMIN accounts.',
    };
  }

  if (requested === 'login') {
    return { route: 'user-dashboard' };
  }

  return { route: requested };
}

export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, replace = false) => {
    const nextPath = routeToPath(nextRoute);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
    setRoute(nextRoute);
  }, []);

  return { route, navigate };
}

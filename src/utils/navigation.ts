import type { NavPage } from '../components/Sidebar';

export type AppRoute = NavPage | 'landing' | 'login';

export const ROUTE_PATHS: Record<AppRoute, string> = {
  landing: '/',
  login: '/login',
  home: '/home',
  ideas: '/ideas',
  artists: '/artists',
  albums: '/albums',
  songs: '/songs',
  settings: '/settings',
  contact: '/contact',
};

export const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'SongCodex — Modern Songwriting Studio',
  login: 'Sign In — SongCodex',
  home: 'Home — SongCodex',
  ideas: 'Ideas — SongCodex',
  artists: 'Artists — SongCodex',
  albums: 'Albums — SongCodex',
  songs: 'Songs — SongCodex',
  settings: 'Settings — SongCodex',
  contact: 'Contact Us — SongCodex',
};

export function isNavPage(route: AppRoute): route is NavPage {
  return route !== 'landing' && route !== 'login';
}

export function getPathForRoute(route: AppRoute): string {
  return ROUTE_PATHS[route];
}

export function getRouteFromPathname(pathname: string): AppRoute {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/login':
    case '/signin':
      return 'login';
    case '/home':
      return 'home';
    case '/ideas':
      return 'ideas';
    case '/artists':
      return 'artists';
    case '/albums':
      return 'albums';
    case '/songs':
      return 'songs';
    case '/settings':
      return 'settings';
    case '/contact':
    case '/contact-us':
      return 'contact';
    default:
      return 'landing';
  }
}

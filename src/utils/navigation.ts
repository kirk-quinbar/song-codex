import type { NavPage } from '../components/Sidebar';

export type AppRoute = NavPage | 'landing' | 'login';

export const CANONICAL_ORIGIN = 'https://songcodex.app';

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

export const ROUTE_DESCRIPTIONS: Record<AppRoute, string> = {
  landing:
    'Organize your songwriting catalog in one cloud-synced studio. Capture lyric ideas, manage artists and band members, curate albums, and craft songs with revision history.',
  login:
    'Sign in or create your SongCodex account with Google or Email & Password to sync your ideas, artists, albums, and songs.',
  home: 'Overview of your SongCodex songwriting studio and workspaces.',
  ideas: 'Capture, search, archive, and restore song ideas in SongCodex.',
  artists: 'Manage artist profiles, artwork, and band member rosters in SongCodex.',
  albums: 'Curate album releases and track collections in SongCodex.',
  songs: 'Write song descriptions, production styles, lyrics, and revisions in SongCodex.',
  settings: 'Manage your SongCodex theme and account profile settings.',
  contact: 'Send feedback, questions, or feature suggestions to the SongCodex team.',
};

export function isIndexableRoute(route: AppRoute): boolean {
  return route === 'landing' || route === 'login';
}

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

import type { NavPage } from '../components/Sidebar';

export const PAGE_PATHS: Record<NavPage, string> = {
  home: '/',
  ideas: '/ideas',
  artists: '/artists',
  albums: '/albums',
  songs: '/songs',
  settings: '/settings',
  contact: '/contact',
};

export const PAGE_TITLES: Record<NavPage, string> = {
  home: 'SongCodex — Songwriting Studio',
  ideas: 'Ideas — SongCodex',
  artists: 'Artists — SongCodex',
  albums: 'Albums — SongCodex',
  songs: 'Songs — SongCodex',
  settings: 'Settings — SongCodex',
  contact: 'Contact Us — SongCodex',
};

export function getPathForPage(page: NavPage): string {
  return PAGE_PATHS[page];
}

export function getPageFromPathname(pathname: string): NavPage {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  switch (normalized) {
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
      return 'home';
  }
}

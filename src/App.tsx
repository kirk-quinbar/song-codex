import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { BetaTag } from './components/BetaBadge';
import { LandingPage } from './components/LandingPage';
import { Sidebar, type NavPage } from './components/Sidebar';
import { SiteFooter } from './components/SiteFooter';
import { ThemeToggle } from './components/ThemeToggle';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { subscribeToUserAlbums } from './services/albumsService';
import { subscribeToUserArtists } from './services/artistsService';
import { subscribeToUserIdeas } from './services/ideasService';
import { subscribeToUserSongs } from './services/songsService';
import type { Album } from './types/album';
import type { Artist } from './types/artist';
import type { Idea } from './types/idea';
import type { Song } from './types/song';
import {
  CANONICAL_ORIGIN,
  getPathForRoute,
  getRouteFromPathname,
  isIndexableRoute,
  isNavPage,
  ROUTE_DESCRIPTIONS,
  ROUTE_TITLES,
  type AppRoute,
} from './utils/navigation';

const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const FirebaseSetupCard = lazy(() =>
  import('./components/FirebaseSetupCard').then((m) => ({ default: m.FirebaseSetupCard }))
);
const HomeView = lazy(() =>
  import('./components/HomeView').then((m) => ({ default: m.HomeView }))
);
const IdeasWorkspace = lazy(() =>
  import('./components/IdeasWorkspace').then((m) => ({ default: m.IdeasWorkspace }))
);
const SongsWorkspace = lazy(() =>
  import('./components/SongsWorkspace').then((m) => ({ default: m.SongsWorkspace }))
);
const ArtistsWorkspace = lazy(() =>
  import('./components/ArtistsWorkspace').then((m) => ({ default: m.ArtistsWorkspace }))
);
const AlbumsWorkspace = lazy(() =>
  import('./components/AlbumsWorkspace').then((m) => ({ default: m.AlbumsWorkspace }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const ContactView = lazy(() =>
  import('./components/ContactView').then((m) => ({ default: m.ContactView }))
);

function RouteLoadingFallback({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="flex h-full min-h-[260px] items-center justify-center bg-[var(--md-sys-color-surface)]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-[var(--md-sys-color-primary)] border-t-transparent" />
        <p className="text-sm font-medium text-[var(--md-sys-color-on-surface-variant)]">
          {label}
        </p>
      </div>
    </div>
  );
}

function updateHeadMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function updateCanonicalLink(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function WorkspaceShell() {
  const { user, loading: authLoading, configured, logout } = useAuth();
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() =>
    getRouteFromPathname(window.location.pathname)
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const wasSignedOutRef = useRef(false);

  const navigateToRoute = useCallback((nextRoute: AppRoute) => {
    setActiveRoute(nextRoute);
    const targetPath = getPathForRoute(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  const navigateToPage = useCallback(
    (nextPage: NavPage) => {
      navigateToRoute(nextPage);
    },
    [navigateToRoute]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      wasSignedOutRef.current = true;
      if (activeRoute !== 'landing' && activeRoute !== 'login') {
        setActiveRoute('landing');
      }
      return;
    }
    if (wasSignedOutRef.current) {
      wasSignedOutRef.current = false;
      navigateToRoute('home');
      return;
    }
    if (activeRoute === 'login') {
      navigateToRoute('home');
    }
  }, [activeRoute, authLoading, navigateToRoute, user]);

  useEffect(() => {
    const expectedPath = getPathForRoute(activeRoute);
    if (!authLoading && window.location.pathname !== expectedPath) {
      window.history.replaceState(null, '', expectedPath);
    }
    const title = ROUTE_TITLES[activeRoute];
    const description = ROUTE_DESCRIPTIONS[activeRoute];
    const canonicalUrl = `${CANONICAL_ORIGIN}${expectedPath}`;
    const robotsDirective = isIndexableRoute(activeRoute) ? 'index, follow' : 'noindex, nofollow';

    document.title = title;
    updateHeadMetaTag('name', 'description', description);
    updateHeadMetaTag('name', 'robots', robotsDirective);
    updateHeadMetaTag('property', 'og:title', title);
    updateHeadMetaTag('property', 'og:description', description);
    updateHeadMetaTag('property', 'og:url', canonicalUrl);
    updateCanonicalLink(canonicalUrl);
  }, [activeRoute, authLoading]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveRoute(getRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [ideasLoading, setIdeasLoading] = useState(true);
  const [ideasError, setIdeasError] = useState('');
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [ideasRetryToken, setIdeasRetryToken] = useState(0);

  const [songs, setSongs] = useState<Song[]>([]);
  const [songsLoading, setSongsLoading] = useState(true);
  const [songsError, setSongsError] = useState('');
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [songsRetryToken, setSongsRetryToken] = useState(0);

  const [artists, setArtists] = useState<Artist[]>([]);
  const [artistsLoading, setArtistsLoading] = useState(true);
  const [artistsError, setArtistsError] = useState('');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [artistsRetryToken, setArtistsRetryToken] = useState(0);

  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumsLoading, setAlbumsLoading] = useState(true);
  const [albumsError, setAlbumsError] = useState('');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [albumsRetryToken, setAlbumsRetryToken] = useState(0);

  useEffect(() => {
    if (!user) {
      setIdeas([]);
      setIdeasLoading(false);
      setIdeasError('');
      setSelectedIdeaId(null);
      return;
    }

    setIdeasLoading(true);
    setIdeasError('');

    const unsubscribe = subscribeToUserIdeas(
      user.uid,
      (items) => {
        setIdeas(items);
        setIdeasLoading(false);
        setIdeasError('');
      },
      (err) => {
        setIdeasError(err.message);
        setIdeasLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, ideasRetryToken]);

  useEffect(() => {
    if (!user) {
      setSongs([]);
      setSongsLoading(false);
      setSongsError('');
      setSelectedSongId(null);
      return;
    }

    setSongsLoading(true);
    setSongsError('');

    const unsubscribe = subscribeToUserSongs(
      user.uid,
      (items) => {
        setSongs(items);
        setSongsLoading(false);
        setSongsError('');
      },
      (err) => {
        setSongsError(err.message);
        setSongsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, songsRetryToken]);

  useEffect(() => {
    if (!user) {
      setArtists([]);
      setArtistsLoading(false);
      setArtistsError('');
      setSelectedArtistId(null);
      return;
    }

    setArtistsLoading(true);
    setArtistsError('');

    const unsubscribe = subscribeToUserArtists(
      user.uid,
      (items) => {
        setArtists(items);
        setArtistsLoading(false);
        setArtistsError('');
      },
      (err) => {
        setArtistsError(err.message);
        setArtistsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, artistsRetryToken]);

  useEffect(() => {
    if (!user) {
      setAlbums([]);
      setAlbumsLoading(false);
      setAlbumsError('');
      setSelectedAlbumId(null);
      return;
    }

    setAlbumsLoading(true);
    setAlbumsError('');

    const unsubscribe = subscribeToUserAlbums(
      user.uid,
      (items) => {
        setAlbums(items);
        setAlbumsLoading(false);
        setAlbumsError('');
      },
      (err) => {
        setAlbumsError(err.message);
        setAlbumsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, albumsRetryToken]);

  if (!configured) {
    return (
      <Suspense fallback={<RouteLoadingFallback label="Loading setup..." />}>
        <FirebaseSetupCard />
      </Suspense>
    );
  }

  // Render the public landing page immediately so crawlers and visitors see content without waiting on Firebase Auth.
  if (activeRoute === 'landing') {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        userLabel={user?.displayName || user?.email || undefined}
        onGoToLogin={() => navigateToRoute('login')}
        onGoToStudio={() => navigateToRoute('home')}
        onSwitchAccount={() => {
          void (async () => {
            await logout();
            navigateToRoute('login');
          })();
        }}
      />
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen">
        <RouteLoadingFallback />
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense fallback={<RouteLoadingFallback label="Loading sign in..." />}>
        <AuthPage onBackToLanding={() => navigateToRoute('landing')} />
      </Suspense>
    );
  }

  const activePage: NavPage = isNavPage(activeRoute) ? activeRoute : 'home';

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      <Sidebar
        activePage={activePage}
        onSelectPage={navigateToPage}
        onGoToLanding={() => navigateToRoute('landing')}
        ideaCount={ideas.filter((idea) => !idea.archived).length}
        songCount={songs.length}
        artistCount={artists.length}
        albumCount={albums.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Material 3 Mobile Top App Bar */}
        <header className="flex h-16 items-center justify-between border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[var(--md-sys-color-on-surface)] transition hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,transparent)]"
          >
            <Menu className="h-5 w-5" />
            <span className="text-base font-medium">SongCodex</span>
            <BetaTag />
          </button>
          <ThemeToggle />
        </header>

        <main className="min-h-0 flex-1 overflow-hidden">
          <Suspense fallback={<RouteLoadingFallback />}>
            {activePage === 'home' && (
              <HomeView
                activeIdeaCount={ideas.filter((idea) => !idea.archived).length}
                archivedIdeaCount={ideas.filter((idea) => idea.archived).length}
                artistCount={artists.length}
                albumCount={albums.length}
                songCount={songs.length}
                onNavigate={navigateToPage}
              />
            )}
            {activePage === 'ideas' && (
              <IdeasWorkspace
                ideas={ideas}
                loading={ideasLoading}
                firestoreError={ideasError}
                onRetryFirestore={() => setIdeasRetryToken((n) => n + 1)}
                selectedIdeaId={selectedIdeaId}
                onSelectIdeaId={setSelectedIdeaId}
              />
            )}
            {activePage === 'songs' && (
              <SongsWorkspace
                songs={songs}
                artists={artists}
                albums={albums}
                loading={songsLoading}
                firestoreError={songsError}
                onRetryFirestore={() => setSongsRetryToken((n) => n + 1)}
                selectedSongId={selectedSongId}
                onSelectSongId={setSelectedSongId}
              />
            )}
            {activePage === 'artists' && (
              <ArtistsWorkspace
                artists={artists}
                loading={artistsLoading}
                firestoreError={artistsError}
                onRetryFirestore={() => setArtistsRetryToken((n) => n + 1)}
                selectedArtistId={selectedArtistId}
                onSelectArtistId={setSelectedArtistId}
              />
            )}
            {activePage === 'albums' && (
              <AlbumsWorkspace
                albums={albums}
                artists={artists}
                loading={albumsLoading}
                firestoreError={albumsError}
                onRetryFirestore={() => setAlbumsRetryToken((n) => n + 1)}
                selectedAlbumId={selectedAlbumId}
                onSelectAlbumId={setSelectedAlbumId}
              />
            )}
            {activePage === 'settings' && <SettingsView />}
            {activePage === 'contact' && <ContactView />}
          </Suspense>
        </main>

        <SiteFooter />
      </div>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkspaceShell />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

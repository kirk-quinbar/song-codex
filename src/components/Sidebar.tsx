import { Disc3, Home, Lightbulb, ListMusic, LogOut, Mail, Settings, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BetaBadge, BetaTag } from './BetaBadge';
import { SongCodexIcon } from './SongCodexIcon';
import { ThemeToggle } from './ThemeToggle';

export type NavPage =
  | 'home'
  | 'ideas'
  | 'songs'
  | 'artists'
  | 'albums'
  | 'settings'
  | 'contact';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  onGoToLanding?: () => void;
  ideaCount: number;
  songCount: number;
  artistCount: number;
  albumCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const WORKSPACE_ITEMS: { id: NavPage; label: string; icon: typeof Lightbulb }[] = [
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'artists', label: 'Artists', icon: Users },
  { id: 'albums', label: 'Albums', icon: Disc3 },
  { id: 'songs', label: 'Songs', icon: ListMusic },
];

export function Sidebar({
  activePage,
  onSelectPage,
  onGoToLanding,
  ideaCount,
  songCount,
  artistCount,
  albumCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, logout } = useAuth();

  const initials = (user?.displayName || user?.email || 'U')
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleNav = (page: NavPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const getBadgeCount = (id: NavPage): number | null => {
    if (id === 'ideas') return ideaCount;
    if (id === 'songs') return songCount;
    if (id === 'artists') return artistCount;
    if (id === 'albums') return albumCount;
    return null;
  };

  const renderNavButton = (item: { id: NavPage; label: string; icon: typeof Lightbulb }) => {
    const Icon = item.icon;
    const active = activePage === item.id;
    const count = getBadgeCount(item.id);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNav(item.id)}
        className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium transition ${
          active
            ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
            : 'text-[var(--md-sys-color-on-surface-variant)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,transparent)] hover:text-[var(--md-sys-color-on-surface)]'
        }`}
      >
        <span className="flex items-center gap-3">
          <Icon className="h-4.5 w-4.5" />
          <span>{item.label}</span>
        </span>
        {count !== null && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              active
                ? 'bg-[var(--md-sys-color-primary)]/15 text-[var(--md-sys-color-on-primary-container)]'
                : 'text-[var(--md-sys-color-on-surface-variant)]'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const brandContent = (
    <>
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
        <SongCodexIcon className="h-6 w-6" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            SongCodex
          </span>
          <BetaTag />
        </div>
        <span className="block text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
          Songwriting Studio
        </span>
      </div>
    </>
  );

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Material 3 Navigation Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 shrink-0 flex-col border-r border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--md-sys-color-outline-variant)] px-4">
          {onGoToLanding ? (
            <button
              type="button"
              onClick={() => {
                onGoToLanding();
                onCloseMobile();
              }}
              title="View SongCodex overview page"
              className="flex items-center gap-3 text-left transition hover:opacity-85"
            >
              {brandContent}
            </button>
          ) : (
            <div className="flex items-center gap-3">{brandContent}</div>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,transparent)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 space-y-1 p-3" aria-label="Main menu">
          {renderNavButton({ id: 'home', label: 'Home', icon: Home })}
          <div className="mx-3 my-2.5 border-t border-[var(--md-sys-color-outline-variant)]" />
          <p className="px-4 pb-1 text-[11px] font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
            Workspaces
          </p>
          {WORKSPACE_ITEMS.map(renderNavButton)}
        </nav>

        {/* Bottom Beta Notice, Theme Switch, Settings, Contact Us & User Profile */}
        <div className="space-y-2 border-t border-[var(--md-sys-color-outline-variant)] p-3">
          <BetaBadge tone="surface" onClick={() => handleNav('contact')} />

          <ThemeToggle variant="pill" />

          {renderNavButton({ id: 'settings', label: 'Settings', icon: Settings })}
          {renderNavButton({ id: 'contact', label: 'Contact Us', icon: Mail })}

          <div className="flex items-center gap-2.5 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] p-2.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User avatar'}
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-xs font-medium text-[var(--md-sys-color-on-primary)]">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                {user?.displayName || 'Songwriter'}
              </p>
              <p className="truncate text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                {user?.email || ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-error-container)] hover:text-[var(--md-sys-color-on-error-container)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

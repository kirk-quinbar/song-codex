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
        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          active
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
        }`}
      >
        <span className="flex items-center gap-3">
          <Icon
            className={`h-4.5 w-4.5 ${
              active
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          />
          <span>{item.label}</span>
        </span>
        {count !== null && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              active
                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/80 dark:text-indigo-200'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          {(() => {
            const brandContent = (
              <>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 text-white shadow-xs">
                  <SongCodexIcon className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                      SongCodex
                    </span>
                    <BetaTag />
                  </div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Songwriting Studio
                  </span>
                </div>
              </>
            );
            return onGoToLanding ? (
              <button
                type="button"
                onClick={() => {
                  onGoToLanding();
                  onCloseMobile();
                }}
                title="View SongCodex overview page"
                className="flex items-center gap-2.5 text-left transition hover:opacity-85"
              >
                {brandContent}
              </button>
            ) : (
              <div className="flex items-center gap-2.5">{brandContent}</div>
            );
          })()}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 space-y-1 p-3.5" aria-label="Main menu">
          {renderNavButton({ id: 'home', label: 'Home', icon: Home })}
          <div className="my-2.5 border-t border-slate-200 dark:border-slate-800" />
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspaces
          </p>
          {WORKSPACE_ITEMS.map(renderNavButton)}
        </nav>

        {/* Bottom Beta Notice, Theme Toggle, Settings & User Profile */}
        <div className="space-y-2.5 border-t border-slate-200 p-3.5 dark:border-slate-800">
          <BetaBadge tone="surface" onClick={() => handleNav('contact')} />

          <ThemeToggle variant="pill" />

          {renderNavButton({ id: 'settings', label: 'Settings', icon: Settings })}
          {renderNavButton({ id: 'contact', label: 'Contact Us', icon: Mail })}

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User avatar'}
                className="h-9 w-9 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-semibold text-white">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user?.displayName || 'Songwriter'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user?.email || ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

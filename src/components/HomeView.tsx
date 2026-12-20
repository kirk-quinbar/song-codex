import {
  ArrowRight,
  Copy,
  Disc3,
  Lightbulb,
  ListMusic,
  Moon,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { NavPage } from './Sidebar';
import { SongCodexIcon } from './SongCodexIcon';

interface HomeViewProps {
  activeIdeaCount: number;
  archivedIdeaCount: number;
  artistCount: number;
  albumCount: number;
  songCount: number;
  onNavigate: (page: NavPage) => void;
}

export function HomeView({
  activeIdeaCount,
  archivedIdeaCount,
  artistCount,
  albumCount,
  songCount,
  onNavigate,
}: HomeViewProps) {
  const sections: {
    page: NavPage;
    title: string;
    countLabel: string;
    description: string;
    icon: typeof Lightbulb;
    iconClass: string;
  }[] = [
    {
      page: 'ideas',
      title: 'Ideas',
      countLabel:
        archivedIdeaCount > 0
          ? `${activeIdeaCount} active • ${archivedIdeaCount} archived`
          : `${activeIdeaCount} active`,
      description:
        'Capture raw lyrical lines, hooks, chord progressions, and concepts with Title and Details. Archive finished sparks and restore them whenever inspiration strikes.',
      icon: Lightbulb,
      iconClass:
        'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300',
    },
    {
      page: 'artists',
      title: 'Artists',
      countLabel: `${artistCount} ${artistCount === 1 ? 'artist' : 'artists'}`,
      description:
        'Keep profiles for solo acts, bands, and collaborators—complete with multiple members (name and title/role) and optional JPG or PNG imagery.',
      icon: Users,
      iconClass:
        'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300',
    },
    {
      page: 'albums',
      title: 'Albums',
      countLabel: `${albumCount} ${albumCount === 1 ? 'album' : 'albums'}`,
      description:
        'Group projects and releases with a title, description, optional cover art, and an optional link to any artist in your studio.',
      icon: Disc3,
      iconClass:
        'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300',
    },
    {
      page: 'songs',
      title: 'Songs',
      countLabel: `${songCount} ${songCount === 1 ? 'song' : 'songs'}`,
      description:
        'Write full tracks with descriptions, detailed musical styles, lyrics, optional artist and album links, filtering, and one-click clipboard copy.',
      icon: ListMusic,
      iconClass:
        'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300',
    },
  ];

  const highlights = [
    {
      icon: ShieldCheck,
      title: 'Private & Cloud-Synced',
      body: 'Every idea, artist, album, and song is stored in the cloud and secured exclusively to your authenticated account.',
    },
    {
      icon: Copy,
      title: 'Built for Songwriting Workflows',
      body: 'Filter songs by artist or album, copy styles or lyrics to your clipboard in one click, and save quickly with Ctrl/Cmd + S.',
    },
    {
      icon: Moon,
      title: 'Light & Dark Studio Modes',
      body: 'Switch seamlessly between crisp daylight and low-glare dark mode from the sidebar or Settings at any time.',
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-slate-50/70 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Home
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Overview of your SongCodex songwriting studio and workspaces.
        </p>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-8 p-5 sm:p-8">
        {/* Hero / About Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-600 via-violet-600 to-slate-900 p-7 text-white shadow-lg shadow-indigo-500/10 sm:p-10 dark:border-indigo-900/50">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="relative max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium backdrop-blur-sm">
              <SongCodexIcon className="h-4.5 w-4.5 text-white" />
              SongCodex — Songwriting Studio
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              One focused studio for your songwriting catalog.
            </h2>

            <p className="text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              SongCodex helps songwriters organize their creative process from initial spark to
              finished track. Capture quick ideas, manage artists and band members, structure albums,
              and write lyrics and production styles—all synced to the cloud.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('ideas')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <Sparkles className="h-4 w-4" />
                Go to Ideas
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('songs')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ListMusic className="h-4 w-4" />
                Browse Songs
              </button>
            </div>
          </div>
        </section>

        {/* Core Workspace Modules */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              What&apos;s Inside SongCodex
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any workspace below or from the left menu to start creating and editing.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.page}
                  type="button"
                  onClick={() => onNavigate(section.page)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-2xs transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${section.iconClass}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {section.title}
                          </h3>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {section.countLabel}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {section.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Platform Highlights */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.body}
                </p>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

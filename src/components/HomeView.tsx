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
import { M3Button } from './m3/M3Controls';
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
    containerClass: string;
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
      containerClass:
        'bg-[var(--md-sys-color-warning-container)] text-[var(--md-sys-color-on-warning-container)]',
    },
    {
      page: 'artists',
      title: 'Artists',
      countLabel: `${artistCount} ${artistCount === 1 ? 'artist' : 'artists'}`,
      description:
        'Keep profiles for solo acts, bands, and collaborators—complete with multiple members (name and title/role) and optional JPG or PNG imagery.',
      icon: Users,
      containerClass:
        'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]',
    },
    {
      page: 'albums',
      title: 'Albums',
      countLabel: `${albumCount} ${albumCount === 1 ? 'album' : 'albums'}`,
      description:
        'Group projects and releases with a title, description, optional cover art, and an optional link to any artist in your studio.',
      icon: Disc3,
      containerClass:
        'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]',
    },
    {
      page: 'songs',
      title: 'Songs',
      countLabel: `${songCount} ${songCount === 1 ? 'song' : 'songs'}`,
      description:
        'Write full tracks with descriptions, detailed musical styles, lyrics, optional artist and album links, filtering, and one-click clipboard copy.',
      icon: ListMusic,
      containerClass:
        'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]',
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
      body: 'Switch seamlessly between crisp daylight and low-glare dark mode from the navigation drawer or Settings at any time.',
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--md-sys-color-surface)]">
      {/* Material 3 Top App Bar */}
      <header className="border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
          Home
        </h1>
        <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
          Overview of your SongCodex songwriting studio and workspaces.
        </p>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-8 p-5 sm:p-8">
        {/* Material 3 Primary Container Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#381E72] via-[#4F378B] to-[#1D1B20] p-7 text-white sm:p-10">
          <div className="relative max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium backdrop-blur-sm">
              <SongCodexIcon className="h-4.5 w-4.5" />
              SongCodex — Songwriting Studio
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              One focused studio for your songwriting catalog.
            </h2>

            <p className="text-sm leading-relaxed text-[#EADDFF]/90 sm:text-base">
              SongCodex helps songwriters organize their creative process from initial spark to
              finished track. Capture quick ideas, manage artists and band members, structure albums,
              and write lyrics and production styles—all synced to the cloud.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <M3Button
                variant="filled"
                size="md"
                onClick={() => onNavigate('ideas')}
                className="!bg-[#EADDFF] !text-[#21005D]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Go to Ideas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </M3Button>
              <M3Button
                variant="outlined"
                size="md"
                onClick={() => onNavigate('songs')}
                className="!border-white/35 !text-white hover:!bg-white/10"
              >
                <ListMusic className="h-4 w-4" />
                <span>Browse Songs</span>
              </M3Button>
            </div>
          </div>
        </section>

        {/* Core Workspace Modules (M3 Tonal Cards) */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              What&apos;s Inside SongCodex
            </h2>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Select any workspace below or from the navigation drawer to start creating and editing.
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
                  className="group flex flex-col justify-between rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 text-left transition hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${section.containerClass}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                            {section.title}
                          </h3>
                          <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                            {section.countLabel}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[var(--md-sys-color-on-surface-variant)] transition group-hover:translate-x-0.5 group-hover:text-[var(--md-sys-color-primary)]" />
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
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
                className="rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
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

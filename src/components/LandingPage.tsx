import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  History,
  Lightbulb,
  ListMusic,
  LogIn,
  LogOut,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BetaBadge, BetaTag } from './BetaBadge';
import { SiteFooter } from './SiteFooter';
import { SongCodexIcon } from './SongCodexIcon';
import { ThemeToggle } from './ThemeToggle';

interface LandingPageProps {
  isAuthenticated: boolean;
  userLabel?: string;
  onGoToLogin: () => void;
  onGoToStudio: () => void;
  onSwitchAccount: () => void;
}

interface BannerSlide {
  id: 'ideas' | 'artists' | 'albums' | 'songs';
  title: string;
  eyebrow: string;
  headline: string;
  description: string;
  image: string;
  icon: typeof Lightbulb;
  accentPill: string;
  highlights: string[];
}

const WORKSPACE_SLIDES: BannerSlide[] = [
  {
    id: 'ideas',
    title: 'Ideas',
    eyebrow: 'Workspace 01 • Capture Sparks',
    headline: 'Never lose a lyric, riff, or late-night hook.',
    description:
      'Keep raw creative sparks focused with fast Title and Details notes. Archive ideas once they evolve into full tracks and restore them anytime.',
    image: '/banners/ideas-banner.jpg',
    icon: Lightbulb,
    accentPill: 'bg-amber-400/20 text-amber-200 border-amber-300/35',
    highlights: ['Title & Details editor', 'Archive & restore workflow', 'Instant cloud sync'],
  },
  {
    id: 'artists',
    title: 'Artists',
    eyebrow: 'Workspace 02 • Manage Collaborators',
    headline: 'Build profiles for every solo project and band.',
    description:
      'Track artist identities, optional JPG or PNG imagery, and full multi-member lineups with member names and creative titles or roles.',
    image: '/banners/artists-banner.jpg',
    icon: Users,
    accentPill: 'bg-sky-400/20 text-sky-200 border-sky-300/35',
    highlights: ['Multi-member rosters', 'Role & title tracking', 'Optional artist artwork'],
  },
  {
    id: 'albums',
    title: 'Albums',
    eyebrow: 'Workspace 03 • Curate Releases',
    headline: 'Shape EPs, LPs, and thematic collections.',
    description:
      'Organize upcoming releases with titles, descriptions, optional cover art, and optional artist links—plus instant filtering across your studio catalog.',
    image: '/banners/albums-banner.jpg',
    icon: Disc3,
    accentPill: 'bg-violet-400/20 text-violet-200 border-violet-300/35',
    highlights: ['Cover art & descriptions', 'Optional artist linking', 'Filter catalog by artist'],
  },
  {
    id: 'songs',
    title: 'Songs',
    eyebrow: 'Workspace 04 • Craft & Version Tracks',
    headline: 'Write lyrics and production styles with full history.',
    description:
      'Compose descriptions, detailed style prompts, and lyrics with one-click clipboard copy, artist/album filters, and automatic saved revisions.',
    image: '/banners/songs-banner.jpg',
    icon: ListMusic,
    accentPill: 'bg-indigo-400/20 text-indigo-200 border-indigo-300/35',
    highlights: ['One-click Styles & Lyrics copy', 'Auto-saved revision history', 'Artist & album filters'],
  },
];

const FEATURE_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Private Cloud Workspace',
    description:
      'Sign in with Google or Email & Password. Every idea, artist, album, and song is stored securely and synced in real time.',
  },
  {
    icon: History,
    title: 'Automatic Song Revisions',
    description:
      'Every save captures a snapshot of your song so you can compare earlier lyrics, styles, and descriptions without fear of losing a draft.',
  },
  {
    icon: Copy,
    title: 'Fast Production Utilities',
    description:
      'Copy musical styles or full lyrics in one click, filter songs by artist or album, and toggle light or dark studio themes.',
  },
];

export function LandingPage({
  isAuthenticated,
  userLabel,
  onGoToLogin,
  onGoToStudio,
  onSwitchAccount,
}: LandingPageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);

  useEffect(() => {
    if (!isAutoPlaying || isHoverPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WORKSPACE_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHoverPaused]);

  const activeSlide = WORKSPACE_SLIDES[activeIndex];
  const ActiveIcon = activeSlide.icon;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + WORKSPACE_SLIDES.length) % WORKSPACE_SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % WORKSPACE_SLIDES.length);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[540px] overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/15" />
        <div className="absolute right-0 top-10 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15" />
      </div>

      {/* Top Marketing Navbar (No Left Sidebar) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 text-white shadow-sm">
              <SongCodexIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  SongCodex
                </span>
                <BetaTag />
              </div>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Songwriting Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle />

            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={onSwitchAccount}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Login / Switch</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToStudio}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:text-sm"
                >
                  <span>Open Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Log In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Top Title & Description Hero */}
        <section className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            SongCodex — Songwriting Studio
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] dark:text-white">
            Capture, organize, and compose your entire{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-sky-400">
              songwriting catalog.
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            SongCodex brings every stage of songwriting into one calm, cloud-synced workspace.
            Jot down raw ideas, manage artists and band members, curate albums, and craft songs
            with styles, lyrics, and automatic version history.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={onGoToStudio}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-500"
                >
                  <span>Enter Studio{userLabel ? ` (${userLabel})` : ''}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onSwitchAccount}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Go to Login Page</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-500"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In / Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Workspace Banner Carousel */}
        <section
          id="workspaces-carousel"
          aria-label="SongCodex Workspaces Carousel"
          onMouseEnter={() => setIsHoverPaused(true)}
          onMouseLeave={() => setIsHoverPaused(false)}
          className="space-y-4"
        >
          {/* Workspace Quick-Select Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Workspace slides">
              {WORKSPACE_SLIDES.map((slide, index) => {
                const SlideIcon = slide.icon;
                const active = index === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveIndex(index)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                    }`}
                  >
                    <SlideIcon className="h-4 w-4" />
                    <span>{slide.title}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              aria-label={isAutoPlaying ? 'Pause banner rotation' : 'Resume banner rotation'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Auto-play On</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Paused</span>
                </>
              )}
            </button>
          </div>

          {/* Main 16:9 Carousel Stage */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-950 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:shadow-none">
            <div className="relative aspect-[16/10] w-full sm:aspect-[16/8.5]">
              {WORKSPACE_SLIDES.map((slide, index) => (
                <img
                  key={slide.id}
                  src={slide.image}
                  alt={`${slide.title} workspace banner`}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                    index === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}

              {/* Atmospheric Readability Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/15" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/35 to-transparent" />

              {/* Left / Right Controls */}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous workspace banner"
                className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-slate-900/80 sm:left-5"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next workspace banner"
                className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-slate-900/80 sm:right-5"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Foreground Caption Overlay */}
              <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end p-5 text-white sm:p-8 lg:p-10">
                <div className="max-w-2xl space-y-3">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-sm ${activeSlide.accentPill}`}
                  >
                    <ActiveIcon className="h-3.5 w-3.5" />
                    <span>{activeSlide.eyebrow}</span>
                  </div>

                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                    {activeSlide.title} — {activeSlide.headline}
                  </h2>

                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm lg:text-base">
                    {activeSlide.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeSlide.highlights.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-sm sm:text-xs"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Progress Dots */}
            <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/90 px-5 py-3 text-xs text-slate-300 sm:px-8">
              <span>
                {activeIndex + 1} / {WORKSPACE_SLIDES.length} — {activeSlide.title} Workspace
              </span>
              <div className="flex items-center gap-2">
                {WORKSPACE_SLIDES.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Show ${slide.title} banner`}
                    onClick={() => setActiveIndex(index)}
                    className={`h-2 rounded-full transition-all ${
                      index === activeIndex
                        ? 'w-7 bg-indigo-400'
                        : 'w-2 bg-slate-600 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Marketing Highlights */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Bottom CTA & Beta Notice */}
        <section className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-xl space-y-2.5">
            <BetaBadge tone="surface" className="max-w-sm" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Ready to organize your next project?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Sign in with your Google account or email to open your private SongCodex studio.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToStudio}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                <span>Open Your Studio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                <LogIn className="h-4 w-4" />
                <span>Go to Login Page</span>
              </button>
            )}
          </div>
        </section>
      </main>

      <SiteFooter containerClassName="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8" />
    </div>
  );
}

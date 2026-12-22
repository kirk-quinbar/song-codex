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
import { M3Button, m3ButtonClassName } from './m3/M3Controls';
import { SiteFooter } from './SiteFooter';
import { SongCodexIcon } from './SongCodexIcon';
import { ThemeToggle } from './ThemeToggle';

interface LandingPageProps {
  isAuthenticated: boolean;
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
    <div className="flex min-h-screen flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      {/* Material 3 Top App Bar (No Left Sidebar) */}
      <header className="sticky top-0 z-30 border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
              <SongCodexIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                  SongCodex
                </span>
                <BetaTag />
              </div>
              <span className="block text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                Songwriting Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle />

            {isAuthenticated ? (
              <>
                <M3Button
                  variant="outlined"
                  size="sm"
                  onClick={onSwitchAccount}
                  className="hidden sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Login / Switch</span>
                </M3Button>
                <M3Button variant="filled" size="sm" onClick={onGoToStudio}>
                  <span>Open Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </M3Button>
              </>
            ) : (
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  onGoToLogin();
                }}
                className={m3ButtonClassName('filled', 'sm')}
              >
                <LogIn className="h-4 w-4" />
                <span>Sign Up / Log In</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Top Title & Description Hero */}
        <section className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
            <Sparkles className="h-3.5 w-3.5" />
            SongCodex — Songwriting Studio
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)] sm:text-5xl lg:leading-[1.12]">
            Capture, organize, and compose your entire{' '}
            <span className="text-[var(--md-sys-color-primary)]">songwriting catalog.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--md-sys-color-on-surface-variant)] sm:text-lg">
            SongCodex brings every stage of songwriting into one calm, cloud-synced workspace.
            Jot down raw ideas, manage artists and band members, curate albums, and craft songs
            with styles, lyrics, and automatic version history.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isAuthenticated ? (
              <>
                <M3Button variant="outlined" size="lg" onClick={onSwitchAccount}>
                  <LogOut className="h-4 w-4" />
                  <span>Login / Switch</span>
                </M3Button>
                <M3Button variant="filled" size="lg" onClick={onGoToStudio}>
                  <span>Open Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </M3Button>
              </>
            ) : (
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  onGoToLogin();
                }}
                className={m3ButtonClassName('filled', 'lg')}
              >
                <LogIn className="h-4 w-4" />
                <span>Sign Up / Log In</span>
                <ArrowRight className="h-4 w-4" />
              </a>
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
          {/* M3 Filter / Assist Chips Bar */}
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
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm ${
                      active
                        ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                        : 'border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-high)]'
                    }`}
                  >
                    <SlideIcon className="h-4 w-4" />
                    <span>{slide.title}</span>
                  </button>
                );
              })}
            </div>

            <M3Button
              variant="outlined"
              size="sm"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              aria-label={isAutoPlaying ? 'Pause banner rotation' : 'Resume banner rotation'}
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
            </M3Button>
          </div>

          {/* M3 Featured Carousel Container */}
          <div className="relative overflow-hidden rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]">
            <div className="relative aspect-[16/10] w-full sm:aspect-[16/8.5]">
              {WORKSPACE_SLIDES.map((slide, index) => (
                <img
                  key={slide.id}
                  src={slide.image}
                  width={1280}
                  height={720}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={index === 0 ? 'high' : 'low'}
                  alt={`${slide.title} workspace banner`}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                    index === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}

              {/* Atmospheric Readability Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141218] via-[#141218]/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141218]/85 via-[#141218]/35 to-transparent" />

              {/* Left / Right M3 Icon Buttons */}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous workspace banner"
                className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#1D1B20]/75 text-white backdrop-blur-md transition hover:bg-[#2B2930] sm:left-5"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next workspace banner"
                className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#1D1B20]/75 text-white backdrop-blur-md transition hover:bg-[#2B2930] sm:right-5"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Foreground Caption Overlay */}
              <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end p-5 text-white sm:p-8 lg:p-10">
                <div className="max-w-2xl space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#4F378B]/85 px-3.5 py-1 text-xs font-medium text-[#EADDFF] backdrop-blur-sm">
                    <ActiveIcon className="h-3.5 w-3.5" />
                    <span>{activeSlide.eyebrow}</span>
                  </div>

                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                    {activeSlide.title} — {activeSlide.headline}
                  </h2>

                  <p className="text-xs leading-relaxed text-[#E6E0E9]/90 sm:text-sm lg:text-base">
                    {activeSlide.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeSlide.highlights.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-white/20 bg-[#1D1B20]/70 px-3 py-1 text-[11px] font-medium text-[#E6E0E9] backdrop-blur-sm sm:text-xs"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Progress Dots */}
            <div className="flex items-center justify-between border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-5 py-3 text-xs text-[var(--md-sys-color-on-surface-variant)] sm:px-8">
              <span className="font-medium">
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
                        ? 'w-7 bg-[var(--md-sys-color-primary)]'
                        : 'w-2 bg-[var(--md-sys-color-outline)]/50 hover:bg-[var(--md-sys-color-outline)]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* M3 Filled Marketing Highlight Cards */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6"
              >
                <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                  {card.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Bottom CTA & Beta Notice */}
        <section className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl space-y-2.5">
            <BetaBadge tone="surface" className="max-w-sm" />
            <h2 className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              Ready to organize your next project?
            </h2>
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
              Sign in with your Google account or email to open your private SongCodex studio.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            {isAuthenticated ? (
              <>
                <M3Button variant="outlined" size="lg" onClick={onSwitchAccount}>
                  <LogOut className="h-4 w-4" />
                  <span>Login / Switch</span>
                </M3Button>
                <M3Button variant="filled" size="lg" onClick={onGoToStudio}>
                  <span>Open Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </M3Button>
              </>
            ) : (
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  onGoToLogin();
                }}
                className={m3ButtonClassName('filled', 'lg')}
              >
                <LogIn className="h-4 w-4" />
                <span>Sign Up / Log In</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <SiteFooter containerClassName="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8" />
    </div>
  );
}

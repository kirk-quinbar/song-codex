import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, GitCommitHorizontal, History, Tag, X } from 'lucide-react';
import type { ReleaseVersionEntry } from '../types/version';
import { M3Button } from './m3/M3Controls';

interface ReleaseVersionsModalProps {
  open: boolean;
  onClose: () => void;
  currentVersion: string;
  versions: ReleaseVersionEntry[];
}

function formatReleaseDate(isoDate: string): string {
  if (!isoDate) return 'Unknown date';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function compareVersionsDesc(a: ReleaseVersionEntry, b: ReleaseVersionEntry): number {
  const partsA = a.version.split('.').map(Number);
  const partsB = b.version.split('.').map(Number);
  for (let i = 0; i < Math.max(partsA.length, partsB.length); i += 1) {
    const numA = Number.isFinite(partsA[i]) ? partsA[i] : 0;
    const numB = Number.isFinite(partsB[i]) ? partsB[i] : 0;
    if (numA !== numB) return numB - numA;
  }
  return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
}

export function ReleaseVersionsModal({
  open,
  onClose,
  currentVersion,
  versions,
}: ReleaseVersionsModalProps) {
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);

  const sortedVersions = useMemo(
    () => [...versions].sort(compareVersionsDesc),
    [versions]
  );

  useEffect(() => {
    if (!open) return;
    if (sortedVersions.length > 0 && !sortedVersions.some((v) => v.version === selectedVersion)) {
      setSelectedVersion(sortedVersions[0].version);
    } else if (sortedVersions.length === 0) {
      setSelectedVersion(null);
    }
  }, [open, sortedVersions, selectedVersion]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const selectedEntry = useMemo(
    () => sortedVersions.find((v) => v.version === selectedVersion) ?? null,
    [sortedVersions, selectedVersion]
  );

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Release version history"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex h-[80vh] max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]">
        {/* Material 3 Dialog Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <History className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[var(--md-sys-color-on-surface)]">
                Release Versions — SongCodex
              </h2>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Changelog synced with GitHub commits (current: Version {currentVersion}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close release versions"
            className="rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-surface-container-high)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Left Column: Versions List */}
          <div className="flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] md:w-76 md:border-b-0 md:border-r">
            <div className="border-b border-[var(--md-sys-color-outline-variant)] px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              Releases ({sortedVersions.length})
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {sortedVersions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--md-sys-color-outline-variant)] p-5 text-center">
                  <History className="mx-auto mb-2 h-6 w-6 text-[var(--md-sys-color-on-surface-variant)]" />
                  <p className="text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                    No release versions recorded yet
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    Versions are tracked in versions.json on each commit to GitHub.
                  </p>
                </div>
              ) : (
                sortedVersions.map((entry, index) => {
                  const active = entry.version === selectedVersion;
                  const isLatest = index === 0 || entry.version === currentVersion;
                  return (
                    <button
                      key={`${entry.version}-${index}`}
                      type="button"
                      onClick={() => setSelectedVersion(entry.version)}
                      className={`w-full rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                          : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--md-sys-color-on-primary-container)]">
                          Version {entry.version}
                        </span>
                        {isLatest && (
                          <span className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-on-tertiary-container)]">
                            Latest
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{formatReleaseDate(entry.releasedAt)}</span>
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Version Details */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--md-sys-color-surface-container-low)]">
            {!selectedEntry ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <Tag className="mb-2.5 h-8 w-8 text-[var(--md-sys-color-on-surface-variant)]" />
                <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                  Select a version to inspect
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Click any release on the left to read its GitHub commit message and release date.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] px-3 py-1 text-xs font-bold text-[var(--md-sys-color-on-primary-container)]">
                        <Tag className="h-3.5 w-3.5" />
                        Version {selectedEntry.version}
                      </span>
                      {selectedEntry.version === currentVersion && (
                        <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                          Current Release
                        </span>
                      )}
                    </div>
                    <span className="flex items-center gap-1.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      <Clock className="h-3.5 w-3.5" />
                      {formatReleaseDate(selectedEntry.releasedAt)}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                      <GitCommitHorizontal className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
                      <span>Commit Message</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
                      {selectedEntry.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-6 py-3">
                  <M3Button variant="filled" size="sm" onClick={onClose}>
                    Close
                  </M3Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Disc3,
  History,
  ListMusic,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Album } from '../types/album';
import type { Artist } from '../types/artist';
import type { SongInput, SongRevision } from '../types/song';
import { formatTimestamp } from '../utils/date';
import { FirestoreErrorCard } from './FirestoreErrorCard';
import { M3Button } from './m3/M3Controls';

interface SongRevisionsModalProps {
  open: boolean;
  onClose: () => void;
  songTitle: string;
  currentDraft: SongInput;
  revisions: SongRevision[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onRestoreRevision: (revision: SongRevision) => void;
  onDeleteRevision: (revisionId: string) => Promise<void>;
  artistsById: Map<string, Artist>;
  albumsById: Map<string, Album>;
}

export function SongRevisionsModal({
  open,
  onClose,
  songTitle,
  currentDraft,
  revisions,
  loading,
  error,
  onRetry,
  onRestoreRevision,
  onDeleteRevision,
  artistsById,
  albumsById,
}: SongRevisionsModalProps) {
  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'styles' | 'lyrics' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (revisions.length > 0 && !revisions.some((r) => r.id === selectedRevisionId)) {
      setSelectedRevisionId(revisions[0].id);
    } else if (revisions.length === 0) {
      setSelectedRevisionId(null);
    }
  }, [open, revisions, selectedRevisionId]);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [selectedRevisionId, open]);

  const selectedRevision = useMemo(
    () => revisions.find((r) => r.id === selectedRevisionId) ?? null,
    [revisions, selectedRevisionId]
  );

  const changedFields = useMemo(() => {
    if (!selectedRevision) return [];
    const diffs: string[] = [];
    if (selectedRevision.title !== currentDraft.title) diffs.push('Title');
    if (selectedRevision.artistId !== currentDraft.artistId) diffs.push('Artist');
    if (selectedRevision.albumId !== currentDraft.albumId) diffs.push('Album');
    if (selectedRevision.image !== currentDraft.image) diffs.push('Image');
    if (selectedRevision.description !== currentDraft.description) diffs.push('Description');
    if (selectedRevision.styles !== currentDraft.styles) diffs.push('Styles');
    if (selectedRevision.lyrics !== currentDraft.lyrics) diffs.push('Lyrics');
    return diffs;
  }, [currentDraft, selectedRevision]);

  if (!open) return null;

  const handleCopy = async (field: 'styles' | 'lyrics', text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Clipboard failure ignored
    }
  };

  const handleConfirmDelete = async (revisionId: string) => {
    setDeletingId(revisionId);
    try {
      await onDeleteRevision(revisionId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const revArtistRecord = selectedRevision?.artistId
    ? artistsById.get(selectedRevision.artistId)
    : undefined;
  const revArtist = revArtistRecord?.artistName;
  const revDisplayImage =
    selectedRevision?.image.trim() || revArtistRecord?.artistImage || '';
  const revAlbum = selectedRevision?.albumId
    ? albumsById.get(selectedRevision.albumId)?.title
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Song revision history"
    >
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]">
        {/* Material 3 Dialog Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <History className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[var(--md-sys-color-on-surface)]">
                Revisions — {songTitle || 'Untitled Song'}
              </h2>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Inspect or restore previous saved versions of this song.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close revisions"
            className="rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-surface-container-high)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Left Column: Revisions List */}
          <div className="flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] md:w-76 md:border-b-0 md:border-r">
            <div className="border-b border-[var(--md-sys-color-outline-variant)] px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              Saved Versions ({revisions.length})
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {error && (
                <FirestoreErrorCard error={error} collectionName="revisions" onRetry={onRetry} />
              )}

              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-16 animate-pulse rounded-2xl bg-[var(--md-sys-color-surface-container-low)]"
                    />
                  ))}
                </div>
              ) : revisions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--md-sys-color-outline-variant)] p-5 text-center">
                  <History className="mx-auto mb-2 h-6 w-6 text-[var(--md-sys-color-on-surface-variant)]" />
                  <p className="text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                    No revisions saved yet
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    A new revision is saved automatically whenever you save changes to this song.
                  </p>
                </div>
              ) : (
                revisions.map((rev) => {
                  const active = rev.id === selectedRevisionId;
                  return (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => setSelectedRevisionId(rev.id)}
                      className={`w-full rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                          : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--md-sys-color-on-primary-container)]">
                          v{rev.versionNumber}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(rev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                        {rev.note || rev.title}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Revision Snapshot Preview */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--md-sys-color-surface-container-low)]">
            {!selectedRevision ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <ListMusic className="mb-2.5 h-8 w-8 text-[var(--md-sys-color-on-surface-variant)]" />
                <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                  Select a revision to inspect
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Click any saved version on the left to view its title, description, styles, lyrics,
                  and artwork as it appeared when saved.
                </p>
              </div>
            ) : (
              <>
                {/* Preview Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)] px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                      Revision v{selectedRevision.versionNumber}
                    </span>
                    <span className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      {formatTimestamp(selectedRevision.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {confirmDeleteId !== selectedRevision.id ? (
                      <M3Button
                        variant="error-outlined"
                        size="xs"
                        onClick={() => setConfirmDeleteId(selectedRevision.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </M3Button>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-full border border-[var(--md-sys-color-error)] bg-[var(--md-sys-color-error-container)] px-3 py-1 text-[var(--md-sys-color-on-error-container)]">
                        <span className="text-xs font-medium">Delete?</span>
                        <M3Button
                          variant="error-filled"
                          size="xs"
                          disabled={deletingId === selectedRevision.id}
                          onClick={() => void handleConfirmDelete(selectedRevision.id)}
                        >
                          {deletingId === selectedRevision.id ? '...' : 'Confirm'}
                        </M3Button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full px-2 py-0.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    <M3Button
                      variant="filled"
                      size="xs"
                      onClick={() => onRestoreRevision(selectedRevision)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore into Editor
                    </M3Button>
                  </div>
                </div>

                {/* Snapshot Content */}
                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                  {selectedRevision.note && (
                    <div className="rounded-2xl bg-[var(--md-sys-color-secondary-container)] px-4 py-2.5 text-xs text-[var(--md-sys-color-on-secondary-container)]">
                      <span className="font-bold">Revision note:</span> {selectedRevision.note}
                    </div>
                  )}

                  {/* Diff Summary vs Current Editor */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      Compared to current editor:
                    </span>
                    {changedFields.length === 0 ? (
                      <span className="rounded-full bg-[var(--md-sys-color-success-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-success-container)]">
                        Matches current editor
                      </span>
                    ) : (
                      changedFields.map((field) => (
                        <span
                          key={field}
                          className="rounded-full bg-[var(--md-sys-color-warning-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-warning-container)]"
                        >
                          {field} differs
                        </span>
                      ))
                    )}
                  </div>

                  {/* Title, Artwork & Metadata */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4 sm:flex-row sm:items-center">
                    {revDisplayImage ? (
                      <img
                        src={revDisplayImage}
                        alt={selectedRevision.title}
                        className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]">
                        <ListMusic className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="text-lg font-bold text-[var(--md-sys-color-on-surface)]">
                        {selectedRevision.title}
                      </h3>
                      <div className="flex flex-wrap gap-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {revArtist || (selectedRevision.artistId ? 'Unavailable artist' : 'No artist')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Disc3 className="h-3.5 w-3.5" />
                          {revAlbum || (selectedRevision.albumId ? 'Unavailable album' : 'No album')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <h4 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                      Description
                    </h4>
                    <div className="whitespace-pre-wrap rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
                      {selectedRevision.description || (
                        <span className="italic text-[var(--md-sys-color-on-surface-variant)]">
                          No description in this revision
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Styles */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                        Styles
                      </h4>
                      <M3Button
                        variant="tonal"
                        size="xs"
                        disabled={!selectedRevision.styles}
                        onClick={() => void handleCopy('styles', selectedRevision.styles)}
                      >
                        {copiedField === 'styles' ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--md-sys-color-success)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </M3Button>
                    </div>
                    <div className="whitespace-pre-wrap rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
                      {selectedRevision.styles || (
                        <span className="italic text-[var(--md-sys-color-on-surface-variant)]">
                          No styles in this revision
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Lyrics */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                        Lyrics
                      </h4>
                      <M3Button
                        variant="tonal"
                        size="xs"
                        disabled={!selectedRevision.lyrics}
                        onClick={() => void handleCopy('lyrics', selectedRevision.lyrics)}
                      >
                        {copiedField === 'lyrics' ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--md-sys-color-success)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </M3Button>
                    </div>
                    <div className="whitespace-pre-wrap rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
                      {selectedRevision.lyrics || (
                        <span className="italic text-[var(--md-sys-color-on-surface-variant)]">
                          No lyrics in this revision
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

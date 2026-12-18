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
      // Ignore clipboard failure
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

  const revArtist = selectedRevision?.artistId
    ? artistsById.get(selectedRevision.artistId)?.artistName
    : undefined;
  const revAlbum = selectedRevision?.albumId
    ? albumsById.get(selectedRevision.albumId)?.title
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Song revision history"
    >
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <History className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                Revisions — {songTitle || 'Untitled Song'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect or restore previous saved versions of this song.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close revisions"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Left Column: Revisions List */}
          <div className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-slate-50/70 md:w-76 md:border-b-0 md:border-r dark:border-slate-800 dark:bg-slate-950/60">
            <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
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
                      className="h-16 animate-pulse rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40"
                    />
                  ))}
                </div>
              ) : revisions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center dark:border-slate-800">
                  <History className="mx-auto mb-2 h-6 w-6 text-slate-400" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    No revisions saved yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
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
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/80 dark:border-indigo-500/80 dark:bg-indigo-950/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-200">
                          v{rev.versionNumber}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(rev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {rev.note || rev.title}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Revision Snapshot Preview */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white dark:bg-slate-900">
            {!selectedRevision ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <ListMusic className="mb-2.5 h-8 w-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Select a revision to inspect
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  Click any saved version on the left to view its title, description, styles, lyrics,
                  and artwork as it appeared when saved.
                </p>
              </div>
            ) : (
              <>
                {/* Preview Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      Revision v{selectedRevision.versionNumber}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatTimestamp(selectedRevision.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {confirmDeleteId !== selectedRevision.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedRevision.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                        <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                          Delete?
                        </span>
                        <button
                          type="button"
                          disabled={deletingId === selectedRevision.id}
                          onClick={() => void handleConfirmDelete(selectedRevision.id)}
                          className="rounded-lg bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          {deletingId === selectedRevision.id ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onRestoreRevision(selectedRevision)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore into Editor
                    </button>
                  </div>
                </div>

                {/* Snapshot Content */}
                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                  {selectedRevision.note && (
                    <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                      <span className="font-semibold">Revision note:</span> {selectedRevision.note}
                    </div>
                  )}

                  {/* Diff Summary vs Current Editor */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Compared to current editor:
                    </span>
                    {changedFields.length === 0 ? (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        Matches current editor
                      </span>
                    ) : (
                      changedFields.map((field) => (
                        <span
                          key={field}
                          className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                        >
                          {field} differs
                        </span>
                      ))
                    )}
                  </div>

                  {/* Title, Artwork & Metadata */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/60">
                    {selectedRevision.image ? (
                      <img
                        src={selectedRevision.image}
                        alt={selectedRevision.title}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                        <ListMusic className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {selectedRevision.title}
                      </h3>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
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
                    <h4 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Description
                    </h4>
                    <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                      {selectedRevision.description || (
                        <span className="italic text-slate-400 dark:text-slate-500">
                          No description in this revision
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Styles */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h4 className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Styles
                      </h4>
                      <button
                        type="button"
                        disabled={!selectedRevision.styles}
                        onClick={() => void handleCopy('styles', selectedRevision.styles)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {copiedField === 'styles' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                      {selectedRevision.styles || (
                        <span className="italic text-slate-400 dark:text-slate-500">
                          No styles in this revision
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Lyrics */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h4 className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Lyrics
                      </h4>
                      <button
                        type="button"
                        disabled={!selectedRevision.lyrics}
                        onClick={() => void handleCopy('lyrics', selectedRevision.lyrics)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {copiedField === 'lyrics' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                      {selectedRevision.lyrics || (
                        <span className="italic text-slate-400 dark:text-slate-500">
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

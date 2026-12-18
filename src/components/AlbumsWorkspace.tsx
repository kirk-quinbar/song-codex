import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Disc3,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createAlbum, deleteAlbum, updateAlbum } from '../services/albumsService';
import type { Album, AlbumInput } from '../types/album';
import type { Artist } from '../types/artist';
import { formatTimestamp } from '../utils/date';
import { isValidImageInput } from '../utils/imageUpload';
import { EditorFooterBar } from './EditorFooterBar';
import { FirestoreErrorCard } from './FirestoreErrorCard';
import { ImageField } from './ImageField';

interface AlbumsWorkspaceProps {
  albums: Album[];
  artists: Artist[];
  loading: boolean;
  firestoreError: string;
  onRetryFirestore: () => void;
  selectedAlbumId: string | null;
  onSelectAlbumId: (id: string | null) => void;
}

const EMPTY_DRAFT: AlbumInput = {
  title: '',
  description: '',
  image: '',
  artistId: '',
};

export function AlbumsWorkspace({
  albums,
  artists,
  loading,
  firestoreError,
  onRetryFirestore,
  selectedAlbumId,
  onSelectAlbumId,
}: AlbumsWorkspaceProps) {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [artistFilter, setArtistFilter] = useState<string>('all');
  const [isCreating, setIsCreating] = useState(false);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [draft, setDraft] = useState<AlbumInput>(EMPTY_DRAFT);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const artistsById = useMemo(() => {
    const map = new Map<string, Artist>();
    for (const artist of artists) {
      map.set(artist.id, artist);
    }
    return map;
  }, [artists]);

  const selectedAlbum = useMemo(
    () => albums.find((album) => album.id === selectedAlbumId) ?? null,
    [albums, selectedAlbumId]
  );

  useEffect(() => {
    if (!isCreating && !selectedAlbumId && albums.length > 0) {
      onSelectAlbumId(albums[0].id);
    }
  }, [albums, isCreating, onSelectAlbumId, selectedAlbumId]);

  useEffect(() => {
    setConfirmDelete(false);
    setImagePreviewError(false);
    if (isCreating) {
      setDraft(EMPTY_DRAFT);
      return;
    }
    if (selectedAlbum) {
      setDraft({
        title: selectedAlbum.title,
        description: selectedAlbum.description,
        image: selectedAlbum.image,
        artistId: selectedAlbum.artistId,
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  }, [isCreating, selectedAlbum]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredAlbums = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return albums.filter((album) => {
      if (artistFilter === 'unassigned' && album.artistId) return false;
      if (
        artistFilter !== 'all' &&
        artistFilter !== 'unassigned' &&
        album.artistId !== artistFilter
      ) {
        return false;
      }

      if (!q) return true;
      const artistName = artistsById.get(album.artistId)?.artistName ?? '';
      return (
        album.title.toLowerCase().includes(q) ||
        album.description.toLowerCase().includes(q) ||
        artistName.toLowerCase().includes(q)
      );
    });
  }, [albums, artistFilter, artistsById, searchQuery]);

  const hasActiveFilters = Boolean(searchQuery.trim()) || artistFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setArtistFilter('all');
  };

  const isDirty = useMemo(() => {
    if (isCreating || !selectedAlbum) {
      return Boolean(
        draft.title.trim() || draft.description.trim() || draft.image.trim() || draft.artistId
      );
    }
    return (
      draft.title !== selectedAlbum.title ||
      draft.description !== selectedAlbum.description ||
      draft.image !== selectedAlbum.image ||
      draft.artistId !== selectedAlbum.artistId
    );
  }, [draft, isCreating, selectedAlbum]);

  const startNewAlbum = () => {
    setIsCreating(true);
    onSelectAlbumId(null);
    setDraft(EMPTY_DRAFT);
    setConfirmDelete(false);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSelectFromList = (id: string) => {
    setIsCreating(false);
    onSelectAlbumId(id);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;
    if (!draft.title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a title for your album.' });
      return;
    }
    if (!isValidImageInput(draft.image)) {
      setFeedback({
        type: 'error',
        message: 'Album image must be an http(s) URL or an uploaded JPG/PNG under 200KB.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (isCreating || !selectedAlbum) {
        const newId = await createAlbum(user.uid, draft);
        setIsCreating(false);
        onSelectAlbumId(newId);
        setFeedback({ type: 'success', message: 'Album created in Firestore.' });
      } else {
        await updateAlbum(selectedAlbum.id, draft);
        setFeedback({ type: 'success', message: 'Album saved.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save album.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAlbum) return;
    setDeleting(true);
    try {
      const deletedId = selectedAlbum.id;
      await deleteAlbum(deletedId);
      setConfirmDelete(false);
      const remaining = albums.filter((a) => a.id !== deletedId);
      onSelectAlbumId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        setIsCreating(true);
      }
      setMobileShowEditor(false);
      setFeedback({ type: 'success', message: 'Album deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete album.',
      });
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const selectedArtistForDraft = draft.artistId ? artistsById.get(draft.artistId) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Albums List Column */}
      <section
        className={`flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-88 lg:border-b-0 lg:border-r xl:w-96 dark:border-slate-800 dark:bg-slate-900/70 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Albums
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {albums.length} {albums.length === 1 ? 'album' : 'albums'} saved
              </p>
            </div>
            <button
              type="button"
              onClick={startNewAlbum}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Album
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search albums or artists..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <select
            aria-label="Filter albums by artist"
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:bg-slate-900"
          >
            <option value="all">All Artists</option>
            <option value="unassigned">No Artist</option>
            {artists.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.artistName}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Showing {filteredAlbums.length} of {albums.length}
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {firestoreError && (
            <FirestoreErrorCard
              error={firestoreError}
              collectionName="albums"
              onRetry={onRetryFirestore}
            />
          )}

          {loading ? (
            <div className="space-y-2.5 p-1">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40"
                />
              ))}
            </div>
          ) : filteredAlbums.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              <Disc3 className="mb-2.5 h-7 w-7 text-indigo-500" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {albums.length === 0 ? 'No albums yet' : 'No matching albums'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {albums.length === 0
                  ? 'Use the editor on the right to create your first album.'
                  : 'Try adjusting your search or artist filter.'}
              </p>
            </div>
          ) : (
            filteredAlbums.map((album) => {
              const active = !isCreating && selectedAlbumId === album.id;
              const linkedArtist = album.artistId ? artistsById.get(album.artistId) : undefined;

              return (
                <div
                  key={album.id}
                  onClick={() => handleSelectFromList(album.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectFromList(album.id);
                    }
                  }}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 shadow-xs dark:border-indigo-500/80 dark:bg-indigo-950/35'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {album.image ? (
                    <img
                      src={album.image}
                      alt={album.title}
                      className="h-12 w-12 shrink-0 rounded-xl bg-slate-100 object-cover dark:bg-slate-800"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                      <Disc3 className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {album.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                        {formatTimestamp(album.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {linkedArtist ? linkedArtist.artistName : 'No artist assigned'}
                    </p>
                    {album.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                        {album.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Main Album Editor Panel */}
      <section
        className={`flex min-w-0 flex-1 flex-col bg-slate-50/70 dark:bg-slate-950 ${
          mobileShowEditor || albums.length === 0 ? 'flex' : 'hidden lg:flex'
        }`}
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex h-full flex-col">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileShowEditor(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                List
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {isCreating || !selectedAlbum ? 'New Album' : 'Editing Album'}
              </span>
              {isDirty && (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  • Unsaved changes
                </span>
              )}
            </div>
          </div>

          {/* Feedback */}
          {feedback && (
            <div
              className={`mx-4 mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium sm:mx-6 ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Album Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900">
              {/* Top Row: Album Cover Preview + Title + Artist Picker */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  {draft.image && !imagePreviewError ? (
                    <img
                      src={draft.image}
                      alt={draft.title || 'Album cover preview'}
                      onError={() => setImagePreviewError(true)}
                      className="h-28 w-28 rounded-2xl border border-slate-200 object-cover shadow-xs dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-500">
                      <Disc3 className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  {/* Title */}
                  <div>
                    <label
                      htmlFor="album-title"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      Title
                    </label>
                    <input
                      id="album-title"
                      type="text"
                      required
                      maxLength={200}
                      value={draft.title}
                      onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter album title..."
                      className="w-full border-0 border-b border-slate-200 bg-transparent pb-2 text-2xl font-bold tracking-tight text-slate-900 placeholder-slate-300 outline-none transition focus:border-indigo-500 dark:border-slate-800 dark:text-white dark:placeholder-slate-600"
                    />
                  </div>

                  {/* Artist Picker (Optional) */}
                  <div>
                    <label
                      htmlFor="album-artist"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Artist (Optional)
                    </label>
                    <select
                      id="album-artist"
                      value={draft.artistId}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, artistId: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                    >
                      <option value="">No artist selected</option>
                      {artists.map((artist) => (
                        <option key={artist.id} value={artist.id}>
                          {artist.artistName}
                        </option>
                      ))}
                      {draft.artistId && !selectedArtistForDraft && (
                        <option value={draft.artistId}>Unavailable artist ({draft.artistId})</option>
                      )}
                    </select>
                  </div>
                </div>
              </div>

              {/* Album Image (Optional) */}
              <ImageField
                id="album-image"
                label="Image (Optional, JPG or PNG)"
                value={draft.image}
                placeholder="(Optional) Paste a JPG/PNG URL or upload cover art"
                onChange={(nextValue) => {
                  setImagePreviewError(false);
                  setDraft((prev) => ({ ...prev, image: nextValue }));
                }}
                onError={(message) => setFeedback({ type: 'error', message })}
              />

              {/* Description */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="album-description"
                    className="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    Description
                  </label>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {draft.description.length.toLocaleString()} / 10,000 chars
                  </span>
                </div>
                <textarea
                  id="album-description"
                  rows={8}
                  maxLength={10000}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the album concept, tracklist ideas, mood, or production notes..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {/* Footer metadata */}
              {selectedAlbum && !isCreating && (
                <div className="flex justify-end border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  <span>
                    Created {formatTimestamp(selectedAlbum.createdAt)} • Updated{' '}
                    {formatTimestamp(selectedAlbum.updatedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <EditorFooterBar
            entityName="Album"
            isCreating={isCreating || !selectedAlbum}
            saving={saving}
            deleting={deleting}
            confirmDelete={confirmDelete}
            onRequestDelete={() => setConfirmDelete(true)}
            onConfirmDelete={() => void handleDelete()}
            onCancelDelete={() => setConfirmDelete(false)}
          />
        </form>
      </section>
    </div>
  );
}

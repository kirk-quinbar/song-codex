import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Disc3,
  Plus,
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
import { M3Button, M3OutlinedField, M3SearchBar } from './m3/M3Controls';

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
    if (!user || saving) return;
    if (!isCreating && selectedAlbum && !isDirty) return;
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
        className={`flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] lg:w-88 lg:border-b-0 lg:border-r xl:w-96 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-[var(--md-sys-color-outline-variant)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                Albums
              </h1>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {albums.length} {albums.length === 1 ? 'album' : 'albums'} saved
              </p>
            </div>
            <M3Button variant="filled" size="sm" onClick={startNewAlbum}>
              <Plus className="h-4 w-4" />
              New Album
            </M3Button>
          </div>

          <M3SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search albums or artists..."
          />

          <select
            aria-label="Filter albums by artist"
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            className="w-full rounded-lg border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] px-3 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface)] outline-none transition focus:border-[var(--md-sys-color-primary)]"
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
            <div className="flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              <span>
                Showing {filteredAlbums.length} of {albums.length}
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium text-[var(--md-sys-color-primary)] hover:underline"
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
                  className="h-20 animate-pulse rounded-2xl bg-[var(--md-sys-color-surface-container-low)]"
                />
              ))}
            </div>
          ) : filteredAlbums.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-10 text-center">
              <Disc3 className="mb-2.5 h-7 w-7 text-[var(--md-sys-color-primary)]" />
              <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                {albums.length === 0 ? 'No albums yet' : 'No matching albums'}
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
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
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                    active
                      ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                      : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {album.image ? (
                    <img
                      src={album.image}
                      alt={album.title}
                      className="h-12 w-12 shrink-0 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]">
                      <Disc3 className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                        {album.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {formatTimestamp(album.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--md-sys-color-primary)]">
                      {linkedArtist ? linkedArtist.artistName : 'No artist assigned'}
                    </p>
                    {album.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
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
        className={`flex min-w-0 flex-1 flex-col bg-[var(--md-sys-color-surface)] ${
          mobileShowEditor || albums.length === 0 ? 'flex' : 'hidden lg:flex'
        }`}
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex h-full flex-col">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <M3Button
                variant="outlined"
                size="xs"
                onClick={() => setMobileShowEditor(false)}
                className="lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                List
              </M3Button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                {isCreating || !selectedAlbum ? 'New Album' : 'Editing Album'}
              </span>
              {isDirty && (
                <span className="text-xs font-medium text-[var(--md-sys-color-warning)]">
                  • Unsaved changes
                </span>
              )}
            </div>
          </div>

          {/* Feedback */}
          {feedback && (
            <div
              className={`mx-4 mt-3 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium sm:mx-6 ${
                feedback.type === 'success'
                  ? 'bg-[var(--md-sys-color-success-container)] text-[var(--md-sys-color-on-success-container)]'
                  : 'bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]'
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
            <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 sm:p-7">
              {/* Top Row: Cover Preview + Title + Artist Picker */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  {draft.image && !imagePreviewError ? (
                    <img
                      src={draft.image}
                      alt={draft.title || 'Album cover preview'}
                      onError={() => setImagePreviewError(true)}
                      className="h-28 w-28 rounded-2xl border border-[var(--md-sys-color-outline-variant)] object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-dashed border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)]">
                      <Disc3 className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <M3OutlinedField label="Title" htmlFor="album-title">
                    <input
                      id="album-title"
                      type="text"
                      required
                      maxLength={200}
                      value={draft.title}
                      onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter album title..."
                      className="w-full bg-transparent px-4 py-3 text-lg font-medium tracking-tight text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                    />
                  </M3OutlinedField>

                  <M3OutlinedField
                    label={
                      <>
                        <Users className="h-3 w-3" />
                        Artist (Optional)
                      </>
                    }
                    htmlFor="album-artist"
                  >
                    <select
                      id="album-artist"
                      value={draft.artistId}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, artistId: e.target.value }))
                      }
                      className="w-full rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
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
                  </M3OutlinedField>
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
              <M3OutlinedField
                label="Description"
                htmlFor="album-description"
                supportingText={`${draft.description.length.toLocaleString()} / 10,000 chars`}
              >
                <textarea
                  id="album-description"
                  rows={8}
                  maxLength={10000}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the album concept, tracklist ideas, mood, or production notes..."
                  className="w-full resize-y bg-transparent p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              {/* Footer metadata */}
              {selectedAlbum && !isCreating && (
                <div className="flex justify-end border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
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
            hasChanges={isDirty}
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

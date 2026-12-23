import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Disc3,
  History,
  ListMusic,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createSong,
  createSongRevision,
  deleteSong,
  deleteSongRevision,
  subscribeToSongRevisions,
  updateSong,
} from '../services/songsService';
import type { Album } from '../types/album';
import type { Artist } from '../types/artist';
import type { Song, SongInput, SongRevision } from '../types/song';
import { formatTimestamp } from '../utils/date';
import { isValidImageInput } from '../utils/imageUpload';
import { EditorFooterBar } from './EditorFooterBar';
import { FirestoreErrorCard } from './FirestoreErrorCard';
import { ImageField } from './ImageField';
import { M3Button, M3OutlinedField, M3SearchBar } from './m3/M3Controls';
import { SongRevisionsModal } from './SongRevisionsModal';

interface SongsWorkspaceProps {
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  loading: boolean;
  firestoreError: string;
  onRetryFirestore: () => void;
  selectedSongId: string | null;
  onSelectSongId: (id: string | null) => void;
}

const EMPTY_DRAFT: SongInput = {
  title: '',
  description: '',
  image: '',
  lyrics: '',
  styles: '',
  artistId: '',
  albumId: '',
};

export function SongsWorkspace({
  songs,
  artists,
  albums,
  loading,
  firestoreError,
  onRetryFirestore,
  selectedSongId,
  onSelectSongId,
}: SongsWorkspaceProps) {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [artistFilter, setArtistFilter] = useState<string>('all');
  const [albumFilter, setAlbumFilter] = useState<string>('all');
  const [isCreating, setIsCreating] = useState(false);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [draft, setDraft] = useState<SongInput>(EMPTY_DRAFT);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedField, setCopiedField] = useState<'styles' | 'lyrics' | null>(null);
  const [revisions, setRevisions] = useState<SongRevision[]>([]);
  const [revisionsLoading, setRevisionsLoading] = useState(false);
  const [revisionsError, setRevisionsError] = useState('');
  const [revisionsRetryToken, setRevisionsRetryToken] = useState(0);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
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

  const albumsById = useMemo(() => {
    const map = new Map<string, Album>();
    for (const album of albums) {
      map.set(album.id, album);
    }
    return map;
  }, [albums]);

  const selectedSong = useMemo(
    () => songs.find((song) => song.id === selectedSongId) ?? null,
    [songs, selectedSongId]
  );

  useEffect(() => {
    if (!isCreating && !selectedSongId && songs.length > 0) {
      onSelectSongId(songs[0].id);
    }
  }, [songs, isCreating, onSelectSongId, selectedSongId]);

  useEffect(() => {
    setConfirmDelete(false);
    setImagePreviewError(false);
    if (isCreating) {
      setDraft(EMPTY_DRAFT);
      return;
    }
    if (selectedSong) {
      setDraft({
        title: selectedSong.title,
        description: selectedSong.description,
        image: selectedSong.image,
        lyrics: selectedSong.lyrics,
        styles: selectedSong.styles,
        artistId: selectedSong.artistId,
        albumId: selectedSong.albumId,
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  }, [isCreating, selectedSong]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!user || isCreating || !selectedSong) {
      setRevisions([]);
      setRevisionsLoading(false);
      setRevisionsError('');
      setRevisionsOpen(false);
      return;
    }

    setRevisionsLoading(true);
    setRevisionsError('');

    const unsubscribe = subscribeToSongRevisions(
      selectedSong.id,
      user.uid,
      (items) => {
        setRevisions(items);
        setRevisionsLoading(false);
        setRevisionsError('');
      },
      (err) => {
        setRevisionsError(err.message);
        setRevisionsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [isCreating, revisionsRetryToken, selectedSong, user]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return songs.filter((song) => {
      if (artistFilter === 'unassigned' && song.artistId) return false;
      if (artistFilter !== 'all' && artistFilter !== 'unassigned' && song.artistId !== artistFilter) {
        return false;
      }

      if (albumFilter === 'unassigned' && song.albumId) return false;
      if (albumFilter !== 'all' && albumFilter !== 'unassigned' && song.albumId !== albumFilter) {
        return false;
      }

      if (!q) return true;
      const artistName = artistsById.get(song.artistId)?.artistName ?? '';
      const albumTitle = albumsById.get(song.albumId)?.title ?? '';
      return (
        song.title.toLowerCase().includes(q) ||
        song.description.toLowerCase().includes(q) ||
        song.styles.toLowerCase().includes(q) ||
        song.lyrics.toLowerCase().includes(q) ||
        artistName.toLowerCase().includes(q) ||
        albumTitle.toLowerCase().includes(q)
      );
    });
  }, [albumFilter, albumsById, artistFilter, artistsById, searchQuery, songs]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || artistFilter !== 'all' || albumFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setArtistFilter('all');
    setAlbumFilter('all');
  };

  const isDirty = useMemo(() => {
    if (isCreating || !selectedSong) {
      return Boolean(
        draft.title.trim() ||
          draft.description.trim() ||
          draft.image.trim() ||
          draft.lyrics.trim() ||
          draft.styles.trim() ||
          draft.artistId ||
          draft.albumId
      );
    }
    return (
      draft.title !== selectedSong.title ||
      draft.description !== selectedSong.description ||
      draft.image !== selectedSong.image ||
      draft.lyrics !== selectedSong.lyrics ||
      draft.styles !== selectedSong.styles ||
      draft.artistId !== selectedSong.artistId ||
      draft.albumId !== selectedSong.albumId
    );
  }, [draft, isCreating, selectedSong]);

  const startNewSong = () => {
    setIsCreating(true);
    onSelectSongId(null);
    setDraft(EMPTY_DRAFT);
    setConfirmDelete(false);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSelectFromList = (id: string) => {
    setIsCreating(false);
    onSelectSongId(id);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!user || saving) return;
    if (!isCreating && selectedSong && !isDirty) return;
    if (!draft.title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a title for your song.' });
      return;
    }
    if (!isValidImageInput(draft.image)) {
      setFeedback({
        type: 'error',
        message: 'Song image must be an http(s) URL or an uploaded JPG/PNG under 200KB.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (isCreating || !selectedSong) {
        const newId = await createSong(user.uid, draft);
        await createSongRevision(newId, user.uid, draft, 1);
        setIsCreating(false);
        onSelectSongId(newId);
        setFeedback({ type: 'success', message: 'Song created (revision v1 saved).' });
      } else {
        await updateSong(selectedSong.id, draft);
        const nextVersion =
          revisions.reduce((max, item) => Math.max(max, item.versionNumber), 0) + 1;
        await createSongRevision(selectedSong.id, user.uid, draft, nextVersion);
        setFeedback({ type: 'success', message: `Song saved (revision v${nextVersion}).` });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save song.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedSong || !user) return;
    setDeleting(true);
    try {
      const deletedId = selectedSong.id;
      await deleteSong(deletedId, user.uid);
      setConfirmDelete(false);
      const remaining = songs.filter((s) => s.id !== deletedId);
      onSelectSongId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        setIsCreating(true);
      }
      setMobileShowEditor(false);
      setFeedback({ type: 'success', message: 'Song deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete song.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreRevision = (revision: SongRevision) => {
    setDraft({
      title: revision.title,
      description: revision.description,
      image: revision.image,
      lyrics: revision.lyrics,
      styles: revision.styles,
      artistId: revision.artistId,
      albumId: revision.albumId,
    });
    setImagePreviewError(false);
    setRevisionsOpen(false);
    setFeedback({
      type: 'success',
      message: `Loaded revision v${revision.versionNumber} into editor. Click Save Changes to keep it.`,
    });
  };

  const handleDeleteRevision = async (revisionId: string) => {
    if (!selectedSong) return;
    await deleteSongRevision(selectedSong.id, revisionId);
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

  const handleCopyField = async (field: 'styles' | 'lyrics', text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      setFeedback({ type: 'error', message: 'Could not copy to clipboard.' });
    }
  };

  const renderCopyButton = (field: 'styles' | 'lyrics', text: string, label: string) => {
    const isCopied = copiedField === field;
    return (
      <M3Button
        variant="tonal"
        size="xs"
        disabled={!text}
        onClick={() => void handleCopyField(field, text)}
        title={`Copy ${label.toLowerCase()} to clipboard`}
        aria-label={`Copy ${label.toLowerCase()} to clipboard`}
      >
        {isCopied ? (
          <>
            <Check className="h-3 w-3 text-[var(--md-sys-color-success)]" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </>
        )}
      </M3Button>
    );
  };

  const selectedArtistForDraft = draft.artistId ? artistsById.get(draft.artistId) : undefined;
  const selectedAlbumForDraft = draft.albumId ? albumsById.get(draft.albumId) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Songs List Column */}
      <section
        className={`flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] lg:w-88 lg:border-b-0 lg:border-r xl:w-96 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-[var(--md-sys-color-outline-variant)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                Songs
              </h1>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {songs.length} {songs.length === 1 ? 'song' : 'songs'} saved
              </p>
            </div>
            <M3Button variant="filled" size="sm" onClick={startNewSong}>
              <Plus className="h-4 w-4" />
              New Song
            </M3Button>
          </div>

          <M3SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search songs, styles, lyrics..."
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter songs by artist"
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="w-full rounded-lg border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] px-2.5 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface)] outline-none transition focus:border-[var(--md-sys-color-primary)]"
            >
              <option value="all">All Artists</option>
              <option value="unassigned">No Artist</option>
              {artists.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.artistName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter songs by album"
              value={albumFilter}
              onChange={(e) => setAlbumFilter(e.target.value)}
              className="w-full rounded-lg border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] px-2.5 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface)] outline-none transition focus:border-[var(--md-sys-color-primary)]"
            >
              <option value="all">All Albums</option>
              <option value="unassigned">No Album</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.title}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              <span>
                Showing {filteredSongs.length} of {songs.length}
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
              collectionName="songs"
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
          ) : filteredSongs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-10 text-center">
              <ListMusic className="mb-2.5 h-7 w-7 text-[var(--md-sys-color-primary)]" />
              <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                {songs.length === 0 ? 'No songs yet' : 'No matching songs'}
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {songs.length === 0
                  ? 'Use the editor on the right to add your first song.'
                  : 'Try adjusting your search or artist/album filters.'}
              </p>
            </div>
          ) : (
            filteredSongs.map((song) => {
              const active = !isCreating && selectedSongId === song.id;
              const linkedArtist = song.artistId ? artistsById.get(song.artistId) : undefined;
              const linkedAlbum = song.albumId ? albumsById.get(song.albumId) : undefined;
              const displayImage = song.image.trim() || linkedArtist?.artistImage || '';
              const subtitleParts = [
                linkedArtist?.artistName,
                linkedAlbum?.title,
              ].filter(Boolean);

              return (
                <div
                  key={song.id}
                  onClick={() => handleSelectFromList(song.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectFromList(song.id);
                    }
                  }}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                    active
                      ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                      : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {displayImage ? (
                    <img
                      src={displayImage}
                      alt={song.title}
                      className="h-12 w-12 shrink-0 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                      <ListMusic className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                        {song.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {formatTimestamp(song.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--md-sys-color-primary)]">
                      {subtitleParts.length > 0 ? subtitleParts.join(' • ') : 'Unassigned'}
                    </p>
                    {song.styles && (
                      <p className="mt-0.5 truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {song.styles}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Main Song Editor Panel */}
      <section
        className={`flex min-w-0 flex-1 flex-col bg-[var(--md-sys-color-surface)] ${
          mobileShowEditor || songs.length === 0 ? 'flex' : 'hidden lg:flex'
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
                {isCreating || !selectedSong ? 'New Song' : 'Editing Song'}
              </span>
              {isDirty && (
                <span className="text-xs font-medium text-[var(--md-sys-color-warning)]">
                  • Unsaved changes
                </span>
              )}
            </div>

            {!isCreating && selectedSong && (
              <M3Button variant="outlined" size="xs" onClick={() => setRevisionsOpen(true)}>
                <History className="h-3.5 w-3.5" />
                <span>Revisions ({revisions.length})</span>
              </M3Button>
            )}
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

          {/* Song Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 sm:p-7">
              {/* Top Row: Cover Preview + Title + Artist/Album Pickers */}
              {(() => {
                const effectivePreviewImage =
                  draft.image.trim() || selectedArtistForDraft?.artistImage || '';
                const usingArtistFallback =
                  !draft.image.trim() && Boolean(selectedArtistForDraft?.artistImage);

                return (
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                    <div className="flex shrink-0 flex-col items-center gap-1.5">
                      {effectivePreviewImage && !imagePreviewError ? (
                        <img
                          src={effectivePreviewImage}
                          alt={draft.title || selectedArtistForDraft?.artistName || 'Song artwork preview'}
                          onError={() => setImagePreviewError(true)}
                          className="h-28 w-28 rounded-2xl border border-[var(--md-sys-color-outline-variant)] object-cover"
                        />
                      ) : (
                        <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-dashed border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)]">
                          <ListMusic className="h-8 w-8" />
                        </div>
                      )}
                      {usingArtistFallback && !imagePreviewError && (
                        <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-secondary-container)]">
                          Artist image
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-4">
                      <M3OutlinedField label="Title" htmlFor="song-title">
                        <input
                          id="song-title"
                          type="text"
                          required
                          maxLength={200}
                          value={draft.title}
                          onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="Enter song title..."
                          className="w-full bg-transparent px-4 py-3 text-lg font-medium tracking-tight text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                        />
                      </M3OutlinedField>

                      {/* Optional Artist & Album Pickers */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <M3OutlinedField
                          label={
                            <>
                              <Users className="h-3 w-3" />
                              Artist (Optional)
                            </>
                          }
                          htmlFor="song-artist"
                        >
                          <select
                            id="song-artist"
                            value={draft.artistId}
                            onChange={(e) => {
                              setImagePreviewError(false);
                              setDraft((prev) => ({ ...prev, artistId: e.target.value }));
                            }}
                            className="w-full rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                          >
                            <option value="">No artist selected</option>
                            {artists.map((artist) => (
                              <option key={artist.id} value={artist.id}>
                                {artist.artistName}
                              </option>
                            ))}
                            {draft.artistId && !selectedArtistForDraft && (
                              <option value={draft.artistId}>
                                Unavailable artist ({draft.artistId})
                              </option>
                            )}
                          </select>
                        </M3OutlinedField>

                        <M3OutlinedField
                          label={
                            <>
                              <Disc3 className="h-3 w-3" />
                              Album (Optional)
                            </>
                          }
                          htmlFor="song-album"
                        >
                          <select
                            id="song-album"
                            value={draft.albumId}
                            onChange={(e) =>
                              setDraft((prev) => ({ ...prev, albumId: e.target.value }))
                            }
                            className="w-full rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                          >
                            <option value="">No album selected</option>
                            {albums.map((album) => {
                              const albumArtist = album.artistId
                                ? artistsById.get(album.artistId)?.artistName
                                : undefined;
                              return (
                                <option key={album.id} value={album.id}>
                                  {albumArtist ? `${album.title} (${albumArtist})` : album.title}
                                </option>
                              );
                            })}
                            {draft.albumId && !selectedAlbumForDraft && (
                              <option value={draft.albumId}>
                                Unavailable album ({draft.albumId})
                              </option>
                            )}
                          </select>
                        </M3OutlinedField>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Song Image (Optional) */}
              <ImageField
                id="song-image"
                label="Image (Optional, JPG or PNG)"
                value={draft.image}
                placeholder="(Optional) Paste a JPG/PNG URL or upload artwork"
                onChange={(nextValue) => {
                  setImagePreviewError(false);
                  setDraft((prev) => ({ ...prev, image: nextValue }));
                }}
                onError={(message) => setFeedback({ type: 'error', message })}
              />

              {/* Description */}
              <M3OutlinedField
                label="Description"
                htmlFor="song-description"
                supportingText={`${draft.description.length.toLocaleString()} / 10,000 chars`}
              >
                <textarea
                  id="song-description"
                  rows={4}
                  maxLength={10000}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the song's concept, mood, arrangement, or inspiration..."
                  className="w-full resize-y bg-transparent p-3.5 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              {/* Styles */}
              <M3OutlinedField
                label={
                  <>
                    <Sparkles className="h-3 w-3" />
                    Styles
                  </>
                }
                htmlFor="song-styles"
                trailing={renderCopyButton('styles', draft.styles, 'Styles')}
                supportingText={`${draft.styles.length.toLocaleString()} / 10,000 chars`}
              >
                <textarea
                  id="song-styles"
                  rows={4}
                  maxLength={10000}
                  value={draft.styles}
                  onChange={(e) => setDraft((prev) => ({ ...prev, styles: e.target.value }))}
                  placeholder="e.g. Indie Folk, Acoustic Guitar, 92 BPM, Warm harmonies..."
                  className="w-full resize-y bg-transparent px-3.5 pb-3.5 pt-1.5 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              {/* Lyrics */}
              <M3OutlinedField
                label="Lyrics"
                htmlFor="song-lyrics"
                trailing={renderCopyButton('lyrics', draft.lyrics, 'Lyrics')}
                supportingText={`${draft.lyrics.length.toLocaleString()} / 50,000 chars`}
              >
                <textarea
                  id="song-lyrics"
                  rows={14}
                  maxLength={50000}
                  value={draft.lyrics}
                  onChange={(e) => setDraft((prev) => ({ ...prev, lyrics: e.target.value }))}
                  placeholder="[Verse 1]&#10;Write your lyrics, sections, and vocal phrasing..."
                  className="w-full resize-y bg-transparent px-4 pb-4 pt-1.5 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              {/* Footer metadata */}
              {selectedSong && !isCreating && (
                <div className="flex justify-end border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  <span>
                    Created {formatTimestamp(selectedSong.createdAt)} • Updated{' '}
                    {formatTimestamp(selectedSong.updatedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <EditorFooterBar
            entityName="Song"
            isCreating={isCreating || !selectedSong}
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

      <SongRevisionsModal
        open={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        songTitle={draft.title || selectedSong?.title || ''}
        currentDraft={draft}
        revisions={revisions}
        loading={revisionsLoading}
        error={revisionsError}
        onRetry={() => setRevisionsRetryToken((n) => n + 1)}
        onRestoreRevision={handleRestoreRevision}
        onDeleteRevision={handleDeleteRevision}
        artistsById={artistsById}
        albumsById={albumsById}
      />
    </div>
  );
}

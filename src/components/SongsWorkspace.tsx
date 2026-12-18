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
  Search,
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
    if (!user) return;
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
      <button
        type="button"
        disabled={!text}
        onClick={() => void handleCopyField(field, text)}
        title={`Copy ${label.toLowerCase()} to clipboard`}
        aria-label={`Copy ${label.toLowerCase()} to clipboard`}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        {isCopied ? (
          <>
            <Check className="h-3 w-3 text-emerald-500" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </>
        )}
      </button>
    );
  };

  const selectedArtistForDraft = draft.artistId ? artistsById.get(draft.artistId) : undefined;
  const selectedAlbumForDraft = draft.albumId ? albumsById.get(draft.albumId) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Songs List Column */}
      <section
        className={`flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-88 lg:border-b-0 lg:border-r xl:w-96 dark:border-slate-800 dark:bg-slate-900/70 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Songs
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {songs.length} {songs.length === 1 ? 'song' : 'songs'} saved
              </p>
            </div>
            <button
              type="button"
              onClick={startNewSong}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Song
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, styles, lyrics..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter songs by artist"
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:bg-slate-900"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:bg-slate-900"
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
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Showing {filteredSongs.length} of {songs.length}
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
              collectionName="songs"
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
          ) : filteredSongs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              <ListMusic className="mb-2.5 h-7 w-7 text-indigo-500" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {songs.length === 0 ? 'No songs yet' : 'No matching songs'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 shadow-xs dark:border-indigo-500/80 dark:bg-indigo-950/35'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {song.image ? (
                    <img
                      src={song.image}
                      alt={song.title}
                      className="h-12 w-12 shrink-0 rounded-xl bg-slate-100 object-cover dark:bg-slate-800"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                      <ListMusic className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {song.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                        {formatTimestamp(song.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {subtitleParts.length > 0 ? subtitleParts.join(' • ') : 'Unassigned'}
                    </p>
                    {song.styles && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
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
        className={`flex min-w-0 flex-1 flex-col bg-slate-50/70 dark:bg-slate-950 ${
          mobileShowEditor || songs.length === 0 ? 'flex' : 'hidden lg:flex'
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
                {isCreating || !selectedSong ? 'New Song' : 'Editing Song'}
              </span>
              {isDirty && (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  • Unsaved changes
                </span>
              )}
            </div>

            {!isCreating && selectedSong && (
              <button
                type="button"
                onClick={() => setRevisionsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <History className="h-3.5 w-3.5 text-indigo-500" />
                <span>Revisions ({revisions.length})</span>
              </button>
            )}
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

          {/* Song Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900">
              {/* Top Row: Cover Preview + Title + Artist/Album Pickers */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  {draft.image && !imagePreviewError ? (
                    <img
                      src={draft.image}
                      alt={draft.title || 'Song artwork preview'}
                      onError={() => setImagePreviewError(true)}
                      className="h-28 w-28 rounded-2xl border border-slate-200 object-cover shadow-xs dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-500">
                      <ListMusic className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  {/* Title */}
                  <div>
                    <label
                      htmlFor="song-title"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      Title
                    </label>
                    <input
                      id="song-title"
                      type="text"
                      required
                      maxLength={200}
                      value={draft.title}
                      onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter song title..."
                      className="w-full border-0 border-b border-slate-200 bg-transparent pb-2 text-2xl font-bold tracking-tight text-slate-900 placeholder-slate-300 outline-none transition focus:border-indigo-500 dark:border-slate-800 dark:text-white dark:placeholder-slate-600"
                    />
                  </div>

                  {/* Optional Artist & Album Pickers */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="song-artist"
                        className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Artist (Optional)
                      </label>
                      <select
                        id="song-artist"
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
                          <option value={draft.artistId}>
                            Unavailable artist ({draft.artistId})
                          </option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="song-album"
                        className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                      >
                        <Disc3 className="h-3.5 w-3.5" />
                        Album (Optional)
                      </label>
                      <select
                        id="song-album"
                        value={draft.albumId}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, albumId: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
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
                    </div>
                  </div>
                </div>
              </div>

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
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="song-description"
                    className="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    Description
                  </label>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {draft.description.length.toLocaleString()} / 10,000 chars
                  </span>
                </div>
                <textarea
                  id="song-description"
                  rows={4}
                  maxLength={10000}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the song's concept, mood, arrangement, or inspiration..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {/* Styles */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="song-styles"
                    className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Styles
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {draft.styles.length.toLocaleString()} / 10,000 chars
                    </span>
                    {renderCopyButton('styles', draft.styles, 'Styles')}
                  </div>
                </div>
                <textarea
                  id="song-styles"
                  rows={4}
                  maxLength={10000}
                  value={draft.styles}
                  onChange={(e) => setDraft((prev) => ({ ...prev, styles: e.target.value }))}
                  placeholder="e.g. Indie Folk, Acoustic Guitar, 92 BPM, Warm harmonies..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {/* Lyrics */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="song-lyrics"
                    className="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    Lyrics
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {draft.lyrics.length.toLocaleString()} / 50,000 chars
                    </span>
                    {renderCopyButton('lyrics', draft.lyrics, 'Lyrics')}
                  </div>
                </div>
                <textarea
                  id="song-lyrics"
                  rows={14}
                  maxLength={50000}
                  value={draft.lyrics}
                  onChange={(e) => setDraft((prev) => ({ ...prev, lyrics: e.target.value }))}
                  placeholder="[Verse 1]&#10;Write your lyrics, sections, and vocal phrasing..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {/* Footer metadata */}
              {selectedSong && !isCreating && (
                <div className="flex justify-end border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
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

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createArtist,
  deleteArtist,
  MAX_ARTIST_MEMBERS,
  updateArtist,
} from '../services/artistsService';
import type { Artist, ArtistInput, ArtistMember } from '../types/artist';
import { formatTimestamp } from '../utils/date';
import { isValidImageInput } from '../utils/imageUpload';
import { EditorFooterBar } from './EditorFooterBar';
import { FirestoreErrorCard } from './FirestoreErrorCard';
import { ImageField } from './ImageField';

interface ArtistsWorkspaceProps {
  artists: Artist[];
  loading: boolean;
  firestoreError: string;
  onRetryFirestore: () => void;
  selectedArtistId: string | null;
  onSelectArtistId: (id: string | null) => void;
}

const EMPTY_DRAFT: ArtistInput = {
  artistName: '',
  artistImage: '',
  members: [],
};

export function ArtistsWorkspace({
  artists,
  loading,
  firestoreError,
  onRetryFirestore,
  selectedArtistId,
  onSelectArtistId,
}: ArtistsWorkspaceProps) {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [draft, setDraft] = useState<ArtistInput>(EMPTY_DRAFT);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const selectedArtist = useMemo(
    () => artists.find((artist) => artist.id === selectedArtistId) ?? null,
    [artists, selectedArtistId]
  );

  useEffect(() => {
    if (!isCreating && !selectedArtistId && artists.length > 0) {
      onSelectArtistId(artists[0].id);
    }
  }, [artists, isCreating, onSelectArtistId, selectedArtistId]);

  useEffect(() => {
    setConfirmDelete(false);
    setImagePreviewError(false);
    if (isCreating) {
      setDraft(EMPTY_DRAFT);
      return;
    }
    if (selectedArtist) {
      setDraft({
        artistName: selectedArtist.artistName,
        artistImage: selectedArtist.artistImage,
        members: selectedArtist.members.map((m) => ({ ...m })),
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  }, [isCreating, selectedArtist]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return artists;
    return artists.filter(
      (artist) =>
        artist.artistName.toLowerCase().includes(q) ||
        artist.members.some(
          (m) => m.name.toLowerCase().includes(q) || m.title.toLowerCase().includes(q)
        )
    );
  }, [artists, searchQuery]);

  const isDirty = useMemo(() => {
    if (isCreating || !selectedArtist) {
      return Boolean(
        draft.artistName.trim() || draft.artistImage.trim() || draft.members.length > 0
      );
    }
    return (
      draft.artistName !== selectedArtist.artistName ||
      draft.artistImage !== selectedArtist.artistImage ||
      JSON.stringify(draft.members) !== JSON.stringify(selectedArtist.members)
    );
  }, [draft, isCreating, selectedArtist]);

  const startNewArtist = () => {
    setIsCreating(true);
    onSelectArtistId(null);
    setDraft(EMPTY_DRAFT);
    setConfirmDelete(false);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSelectFromList = (id: string) => {
    setIsCreating(false);
    onSelectArtistId(id);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleAddMember = () => {
    if (draft.members.length >= MAX_ARTIST_MEMBERS) {
      setFeedback({
        type: 'error',
        message: `You can add up to ${MAX_ARTIST_MEMBERS} members per artist.`,
      });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      members: [...prev.members, { name: '', title: '' }],
    }));
  };

  const handleUpdateMember = (
    index: number,
    field: keyof ArtistMember,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    }));
  };

  const handleRemoveMember = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;
    if (!draft.artistName.trim()) {
      setFeedback({ type: 'error', message: 'Please enter an artist name.' });
      return;
    }
    if (!isValidImageInput(draft.artistImage)) {
      setFeedback({
        type: 'error',
        message: 'Artist image must be an http(s) JPG/PNG URL or an uploaded JPG/PNG under 200KB.',
      });
      return;
    }
    const missingMemberName = draft.members.some((m) => m.title.trim() && !m.name.trim());
    if (missingMemberName) {
      setFeedback({
        type: 'error',
        message: 'Each member row with a title needs a member name (or remove the empty row).',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (isCreating || !selectedArtist) {
        const newId = await createArtist(user.uid, draft);
        setIsCreating(false);
        onSelectArtistId(newId);
        setFeedback({ type: 'success', message: 'Artist created in Firestore.' });
      } else {
        await updateArtist(selectedArtist.id, draft);
        setFeedback({ type: 'success', message: 'Artist saved.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save artist.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedArtist) return;
    setDeleting(true);
    try {
      const deletedId = selectedArtist.id;
      await deleteArtist(deletedId);
      setConfirmDelete(false);
      const remaining = artists.filter((a) => a.id !== deletedId);
      onSelectArtistId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        setIsCreating(true);
      }
      setMobileShowEditor(false);
      setFeedback({ type: 'success', message: 'Artist deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete artist.',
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

  const getInitials = (name: string) =>
    (name || 'A')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Artists List Column */}
      <section
        className={`flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-88 lg:border-b-0 lg:border-r xl:w-96 dark:border-slate-800 dark:bg-slate-900/70 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Artists
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {artists.length} {artists.length === 1 ? 'artist' : 'artists'} saved
              </p>
            </div>
            <button
              type="button"
              onClick={startNewArtist}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Artist
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search artists or members..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {firestoreError && (
            <FirestoreErrorCard
              error={firestoreError}
              collectionName="artists"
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
          ) : filteredArtists.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              <Users className="mb-2.5 h-7 w-7 text-indigo-500" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {artists.length === 0 ? 'No artists yet' : 'No matching artists'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {artists.length === 0
                  ? 'Add your first artist, band, or collaborator in the editor.'
                  : 'Try a different search term.'}
              </p>
            </div>
          ) : (
            filteredArtists.map((artist) => {
              const active = !isCreating && selectedArtistId === artist.id;
              const memberSummary =
                artist.members.length > 0
                  ? artist.members.map((m) => m.name).join(', ')
                  : 'No members listed';

              return (
                <div
                  key={artist.id}
                  onClick={() => handleSelectFromList(artist.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectFromList(artist.id);
                    }
                  }}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 shadow-xs dark:border-indigo-500/80 dark:bg-indigo-950/35'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {artist.artistImage ? (
                    <img
                      src={artist.artistImage}
                      alt={artist.artistName}
                      className="h-11 w-11 shrink-0 rounded-xl bg-slate-100 object-cover dark:bg-slate-800"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {getInitials(artist.artistName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {artist.artistName}
                      </h3>
                      <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {artist.members.length}{' '}
                        {artist.members.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {memberSummary}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Main Artist Editor Panel */}
      <section
        className={`flex min-w-0 flex-1 flex-col bg-slate-50/70 dark:bg-slate-950 ${
          mobileShowEditor || artists.length === 0 ? 'flex' : 'hidden lg:flex'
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
                {isCreating || !selectedArtist ? 'New Artist' : 'Editing Artist'}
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

          {/* Artist Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900">
              {/* Top Profile Row: Image Preview + Artist Name + Image Input */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  {draft.artistImage && !imagePreviewError ? (
                    <img
                      src={draft.artistImage}
                      alt={draft.artistName || 'Artist preview'}
                      onError={() => setImagePreviewError(true)}
                      className="h-24 w-24 rounded-2xl border border-slate-200 object-cover shadow-xs dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-500">
                      {draft.artistName.trim() ? (
                        <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                          {getInitials(draft.artistName)}
                        </span>
                      ) : (
                        <ImageIcon className="h-7 w-7" />
                      )}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  {/* Artist Name */}
                  <div>
                    <label
                      htmlFor="artist-name"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      Artist Name
                    </label>
                    <input
                      id="artist-name"
                      type="text"
                      required
                      maxLength={200}
                      value={draft.artistName}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, artistName: e.target.value }))
                      }
                      placeholder="Enter artist or band name..."
                      className="w-full border-0 border-b border-slate-200 bg-transparent pb-2 text-2xl font-bold tracking-tight text-slate-900 placeholder-slate-300 outline-none transition focus:border-indigo-500 dark:border-slate-800 dark:text-white dark:placeholder-slate-600"
                    />
                  </div>

                  {/* Artist Image (Optional, JPG or PNG) */}
                  <ImageField
                    id="artist-image"
                    label="Artist Image (Optional, JPG or PNG)"
                    value={draft.artistImage}
                    onChange={(nextValue) => {
                      setImagePreviewError(false);
                      setDraft((prev) => ({ ...prev, artistImage: nextValue }));
                    }}
                    onError={(message) => setFeedback({ type: 'error', message })}
                  />
                </div>
              </div>

              {/* Members (multiple): Name & Title */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Members ({draft.members.length})
                    </label>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Add one or more members with their name and title/role.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add Member
                  </button>
                </div>

                {draft.members.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    No members added yet. Click &ldquo;Add Member&rdquo; to add members.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {draft.members.map((member, index) => (
                      <div
                        key={index}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/70"
                      >
                        <div className="min-w-0 flex-1">
                          <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Name
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={member.name}
                            onChange={(e) => handleUpdateMember(index, 'name', e.target.value)}
                            placeholder="Member name..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Title
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={member.title}
                            onChange={(e) => handleUpdateMember(index, 'title', e.target.value)}
                            placeholder="e.g. Lead Vocals, Guitar, Producer..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          title="Remove member"
                          aria-label="Remove member"
                          className="self-end rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 sm:mt-4 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer metadata */}
              {selectedArtist && !isCreating && (
                <div className="flex justify-end border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  <span>
                    Created {formatTimestamp(selectedArtist.createdDate)} • Modified{' '}
                    {formatTimestamp(selectedArtist.modifiedDate)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <EditorFooterBar
            entityName="Artist"
            isCreating={isCreating || !selectedArtist}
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

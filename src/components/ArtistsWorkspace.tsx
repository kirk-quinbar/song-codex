import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Image as ImageIcon,
  Plus,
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
import { M3Button, M3OutlinedField, M3SearchBar } from './m3/M3Controls';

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
    if (!user || saving) return;
    if (!isCreating && selectedArtist && !isDirty) return;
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
        className={`flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] lg:w-88 lg:border-b-0 lg:border-r xl:w-96 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-[var(--md-sys-color-outline-variant)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                Artists
              </h1>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {artists.length} {artists.length === 1 ? 'artist' : 'artists'} saved
              </p>
            </div>
            <M3Button variant="filled" size="sm" onClick={startNewArtist}>
              <Plus className="h-4 w-4" />
              New Artist
            </M3Button>
          </div>

          <M3SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search artists or members..."
          />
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
                  className="h-20 animate-pulse rounded-2xl bg-[var(--md-sys-color-surface-container-low)]"
                />
              ))}
            </div>
          ) : filteredArtists.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-10 text-center">
              <Users className="mb-2.5 h-7 w-7 text-[var(--md-sys-color-primary)]" />
              <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                {artists.length === 0 ? 'No artists yet' : 'No matching artists'}
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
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
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                    active
                      ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                      : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {artist.artistImage ? (
                    <img
                      src={artist.artistImage}
                      alt={artist.artistName}
                      className="h-12 w-12 shrink-0 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-xs font-bold text-[var(--md-sys-color-on-primary-container)]">
                      {getInitials(artist.artistName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                        {artist.artistName}
                      </h3>
                      <span className="shrink-0 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                        {artist.members.length}{' '}
                        {artist.members.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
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
        className={`flex min-w-0 flex-1 flex-col bg-[var(--md-sys-color-surface)] ${
          mobileShowEditor || artists.length === 0 ? 'flex' : 'hidden lg:flex'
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
                {isCreating || !selectedArtist ? 'New Artist' : 'Editing Artist'}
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

          {/* Artist Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 sm:p-7">
              {/* Top Profile Row */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  {draft.artistImage && !imagePreviewError ? (
                    <img
                      src={draft.artistImage}
                      alt={draft.artistName || 'Artist preview'}
                      onError={() => setImagePreviewError(true)}
                      className="h-28 w-28 rounded-2xl border border-[var(--md-sys-color-outline-variant)] object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-dashed border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)]">
                      {draft.artistName.trim() ? (
                        <span className="text-2xl font-bold text-[var(--md-sys-color-primary)]">
                          {getInitials(draft.artistName)}
                        </span>
                      ) : (
                        <ImageIcon className="h-8 w-8" />
                      )}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <M3OutlinedField label="Artist Name" htmlFor="artist-name">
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
                      className="w-full bg-transparent px-4 py-3 text-lg font-medium tracking-tight text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                    />
                  </M3OutlinedField>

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
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                      Members ({draft.members.length})
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      Add one or more members with their name and title/role.
                    </p>
                  </div>
                  <M3Button variant="tonal" size="sm" onClick={handleAddMember}>
                    <UserPlus className="h-3.5 w-3.5" />
                    Add Member
                  </M3Button>
                </div>

                {draft.members.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--md-sys-color-outline-variant)] p-5 text-center text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    No members added yet. Click &ldquo;Add Member&rdquo; to add members.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {draft.members.map((member, index) => (
                      <div
                        key={index}
                        className="flex flex-col gap-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3.5 sm:flex-row sm:items-center"
                      >
                        <M3OutlinedField
                          label="Name"
                          surfaceBgClass="bg-[var(--md-sys-color-surface-container)]"
                          className="min-w-0 flex-1"
                        >
                          <input
                            type="text"
                            maxLength={120}
                            value={member.name}
                            onChange={(e) => handleUpdateMember(index, 'name', e.target.value)}
                            placeholder="Member name..."
                            className="w-full bg-transparent px-3.5 py-2 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                          />
                        </M3OutlinedField>

                        <M3OutlinedField
                          label="Title"
                          surfaceBgClass="bg-[var(--md-sys-color-surface-container)]"
                          className="min-w-0 flex-1"
                        >
                          <input
                            type="text"
                            maxLength={120}
                            value={member.title}
                            onChange={(e) => handleUpdateMember(index, 'title', e.target.value)}
                            placeholder="e.g. Lead Vocals, Guitar, Producer..."
                            className="w-full bg-transparent px-3.5 py-2 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                          />
                        </M3OutlinedField>

                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          title="Remove member"
                          aria-label="Remove member"
                          className="self-end rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-error-container)] hover:text-[var(--md-sys-color-on-error-container)] sm:self-center"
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
                <div className="flex justify-end border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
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

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createIdea,
  deleteIdea,
  setIdeaArchived,
  updateIdea,
} from '../services/ideasService';
import type { Idea, IdeaInput } from '../types/idea';
import { formatTimestamp } from '../utils/date';
import { EditorFooterBar } from './EditorFooterBar';
import { FirestoreErrorCard } from './FirestoreErrorCard';
import { M3Button, M3OutlinedField, M3SearchBar, M3SegmentedButton } from './m3/M3Controls';

interface IdeasWorkspaceProps {
  ideas: Idea[];
  loading: boolean;
  firestoreError: string;
  onRetryFirestore: () => void;
  selectedIdeaId: string | null;
  onSelectIdeaId: (id: string | null) => void;
}

type IdeaViewMode = 'active' | 'archived';

const EMPTY_DRAFT: IdeaInput = {
  title: '',
  details: '',
};

export function IdeasWorkspace({
  ideas,
  loading,
  firestoreError,
  onRetryFirestore,
  selectedIdeaId,
  onSelectIdeaId,
}: IdeasWorkspaceProps) {
  const { user } = useAuth();

  const [viewMode, setViewMode] = useState<IdeaViewMode>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [draft, setDraft] = useState<IdeaInput>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const activeIdeas = useMemo(() => ideas.filter((idea) => !idea.archived), [ideas]);
  const archivedIdeas = useMemo(() => ideas.filter((idea) => idea.archived), [ideas]);
  const visiblePool = viewMode === 'active' ? activeIdeas : archivedIdeas;

  const selectedIdea = useMemo(
    () => ideas.find((idea) => idea.id === selectedIdeaId) ?? null,
    [ideas, selectedIdeaId]
  );

  // Auto-select first idea in the current view if none is selected and not creating
  useEffect(() => {
    if (isCreating) return;
    if (selectedIdea && Boolean(selectedIdea.archived) === (viewMode === 'archived')) {
      return;
    }
    if (visiblePool.length > 0) {
      onSelectIdeaId(visiblePool[0].id);
    } else if (selectedIdeaId !== null) {
      onSelectIdeaId(null);
    }
  }, [isCreating, onSelectIdeaId, selectedIdea, selectedIdeaId, viewMode, visiblePool]);

  // Sync editor form whenever the selected idea changes
  useEffect(() => {
    setConfirmDelete(false);
    if (isCreating) {
      setDraft(EMPTY_DRAFT);
      return;
    }
    if (selectedIdea) {
      setDraft({
        title: selectedIdea.title,
        details: selectedIdea.details,
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  }, [isCreating, selectedIdea]);

  // Clear toast automatically
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visiblePool;
    return visiblePool.filter(
      (idea) =>
        idea.title.toLowerCase().includes(q) || idea.details.toLowerCase().includes(q)
    );
  }, [searchQuery, visiblePool]);

  const isDirty = useMemo(() => {
    if (isCreating) {
      return Boolean(draft.title.trim() || draft.details.trim());
    }
    if (!selectedIdea) return false;
    return draft.title !== selectedIdea.title || draft.details !== selectedIdea.details;
  }, [draft, isCreating, selectedIdea]);

  const startNewIdea = () => {
    setViewMode('active');
    setIsCreating(true);
    onSelectIdeaId(null);
    setDraft(EMPTY_DRAFT);
    setConfirmDelete(false);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSwitchViewMode = (nextMode: IdeaViewMode) => {
    setViewMode(nextMode);
    setIsCreating(false);
    setConfirmDelete(false);
    setFeedback(null);
    const pool = nextMode === 'active' ? activeIdeas : archivedIdeas;
    onSelectIdeaId(pool[0]?.id ?? null);
  };

  const handleSelectFromList = (id: string) => {
    setIsCreating(false);
    onSelectIdeaId(id);
    setFeedback(null);
    setMobileShowEditor(true);
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!user || saving) return;
    if (!isCreating && selectedIdea && !isDirty) return;
    if (viewMode === 'archived' && !isCreating && !selectedIdea) return;
    if (!draft.title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a title for your idea.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (isCreating || !selectedIdea) {
        const newId = await createIdea(user.uid, draft);
        setViewMode('active');
        setIsCreating(false);
        onSelectIdeaId(newId);
        setFeedback({ type: 'success', message: 'Idea created in Firestore.' });
      } else {
        await updateIdea(selectedIdea.id, draft, selectedIdea.archived);
        setFeedback({ type: 'success', message: 'Idea saved.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save idea.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async (targetIdea: Idea) => {
    const nextArchived = !targetIdea.archived;
    setArchiving(true);
    setFeedback(null);
    try {
      await setIdeaArchived(targetIdea.id, nextArchived);
      setConfirmDelete(false);

      if (nextArchived) {
        const nextActive = activeIdeas.filter((i) => i.id !== targetIdea.id);
        onSelectIdeaId(nextActive[0]?.id ?? null);
        if (nextActive.length === 0) {
          setIsCreating(true);
        }
        setFeedback({ type: 'success', message: 'Idea archived.' });
      } else {
        const nextArchivedList = archivedIdeas.filter((i) => i.id !== targetIdea.id);
        if (nextArchivedList.length === 0) {
          setViewMode('active');
          onSelectIdeaId(targetIdea.id);
        } else {
          onSelectIdeaId(nextArchivedList[0].id);
        }
        setFeedback({ type: 'success', message: 'Idea restored to active ideas.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update archive state.',
      });
    } finally {
      setArchiving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedIdea) return;
    setDeleting(true);
    try {
      const deletedId = selectedIdea.id;
      await deleteIdea(deletedId);
      setConfirmDelete(false);
      const remaining = visiblePool.filter((i) => i.id !== deletedId);
      onSelectIdeaId(remaining[0]?.id ?? null);
      if (remaining.length === 0 && viewMode === 'active') {
        setIsCreating(true);
      }
      setMobileShowEditor(false);
      setFeedback({ type: 'success', message: 'Idea deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete idea.',
      });
    } finally {
      setDeleting(false);
    }
  };

  // Support Ctrl+S / Cmd+S shortcut inside the Ideas Editor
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

  const showEditorForm = viewMode === 'active' || isCreating || Boolean(selectedIdea);

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Ideas List Column */}
      <section
        className={`flex w-full shrink-0 flex-col border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] lg:w-88 lg:border-b-0 lg:border-r xl:w-96 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-[var(--md-sys-color-outline-variant)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                Ideas
              </h1>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {activeIdeas.length} active
                {archivedIdeas.length > 0 ? ` • ${archivedIdeas.length} archived` : ''}
              </p>
            </div>
            <M3Button variant="filled" size="sm" onClick={startNewIdea}>
              <Plus className="h-4 w-4" />
              New Idea
            </M3Button>
          </div>

          <M3SegmentedButton
            ariaLabel="Ideas view filter"
            value={viewMode}
            onChange={handleSwitchViewMode}
            options={[
              { value: 'active', label: `Active (${activeIdeas.length})` },
              {
                value: 'archived',
                label: `Archived (${archivedIdeas.length})`,
                icon: <Archive className="h-3.5 w-3.5" />,
              },
            ]}
          />

          <M3SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={viewMode === 'active' ? 'Search active ideas...' : 'Search archived ideas...'}
          />
        </div>

        {/* List Body */}
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {firestoreError && (
            <FirestoreErrorCard
              error={firestoreError}
              collectionName="ideas"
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
          ) : filteredIdeas.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-10 text-center">
              {viewMode === 'archived' ? (
                <Archive className="mb-2.5 h-7 w-7 text-[var(--md-sys-color-on-surface-variant)]" />
              ) : (
                <Sparkles className="mb-2.5 h-7 w-7 text-[var(--md-sys-color-primary)]" />
              )}
              <p className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                {visiblePool.length === 0
                  ? viewMode === 'archived'
                    ? 'No archived ideas'
                    : 'No active ideas yet'
                  : 'No matching ideas'}
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {visiblePool.length === 0
                  ? viewMode === 'archived'
                    ? 'Ideas you archive will appear here and can be restored anytime.'
                    : 'Use the editor on the right to capture your first song idea.'
                  : 'Try a different search term.'}
              </p>
            </div>
          ) : (
            filteredIdeas.map((idea) => {
              const active = !isCreating && selectedIdeaId === idea.id;

              return (
                <div
                  key={idea.id}
                  onClick={() => handleSelectFromList(idea.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectFromList(idea.id);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    active
                      ? 'border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                      : 'border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                      {idea.title}
                    </h3>
                    <span className="shrink-0 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      {formatTimestamp(idea.updatedAt)}
                    </span>
                  </div>

                  {idea.details ? (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                      {idea.details}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs italic text-[var(--md-sys-color-on-surface-variant)]/70">
                      No details added
                    </p>
                  )}

                  {idea.archived && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--md-sys-color-outline-variant)]/50 pt-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                        <Archive className="h-3 w-3" />
                        Archived
                      </span>
                      <button
                        type="button"
                        disabled={archiving}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleToggleArchive(idea);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-success-container)] px-3 py-1 text-[11px] font-medium text-[var(--md-sys-color-on-success-container)] transition hover:opacity-90"
                      >
                        <ArchiveRestore className="h-3 w-3" />
                        Restore
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Main Ideas Editor Panel */}
      <section
        className={`flex min-w-0 flex-1 flex-col bg-[var(--md-sys-color-surface)] ${
          mobileShowEditor || (viewMode === 'active' && activeIdeas.length === 0)
            ? 'flex'
            : 'hidden lg:flex'
        }`}
      >
        {!showEditorForm ? (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]">
              <Archive className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-bold text-[var(--md-sys-color-on-surface)]">
              No archived ideas selected
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
              Archive an idea from your active list to store it out of the way, or switch back to
              Active ideas.
            </p>
            <M3Button
              variant="filled"
              size="sm"
              onClick={() => handleSwitchViewMode('active')}
              className="mt-4"
            >
              View Active Ideas
            </M3Button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSave(e)} className="flex h-full flex-col">
            {/* Material 3 Editor Top Bar */}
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
                  {isCreating || !selectedIdea ? 'New Idea' : 'Editing Idea'}
                </span>
                {selectedIdea?.archived && !isCreating && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-warning-container)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-warning-container)]">
                    <Archive className="h-3.5 w-3.5" />
                    Archived
                  </span>
                )}
                {isDirty && (
                  <span className="text-xs font-medium text-[var(--md-sys-color-warning)]">
                    • Unsaved changes
                  </span>
                )}
              </div>
            </div>

            {/* Feedback Banner */}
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

            {/* Editor Fields — Title & Details only */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 sm:p-7">
                <M3OutlinedField label="Title" htmlFor="idea-title">
                  <input
                    id="idea-title"
                    type="text"
                    required
                    maxLength={200}
                    value={draft.title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter a title for your idea..."
                    className="w-full bg-transparent px-4 py-3 text-lg font-medium tracking-tight text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                  />
                </M3OutlinedField>

                <M3OutlinedField
                  label="Details"
                  htmlFor="idea-details"
                  supportingText={`${draft.details.length.toLocaleString()} / 20,000 chars`}
                >
                  <textarea
                    id="idea-details"
                    rows={16}
                    maxLength={20000}
                    value={draft.details}
                    onChange={(e) => setDraft((prev) => ({ ...prev, details: e.target.value }))}
                    placeholder="Write lyrics, hooks, chord progressions, melodies, or notes..."
                    className="w-full resize-y bg-transparent p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                  />
                </M3OutlinedField>

                {/* Footer metadata */}
                {selectedIdea && !isCreating && (
                  <div className="flex justify-end border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    <span>
                      Created {formatTimestamp(selectedIdea.createdAt)} • Updated{' '}
                      {formatTimestamp(selectedIdea.updatedAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <EditorFooterBar
              entityName="Idea"
              isCreating={isCreating || !selectedIdea}
              hasChanges={isDirty}
              saving={saving}
              deleting={deleting}
              confirmDelete={confirmDelete}
              onRequestDelete={() => setConfirmDelete(true)}
              onConfirmDelete={() => void handleDelete()}
              onCancelDelete={() => setConfirmDelete(false)}
              isArchived={Boolean(selectedIdea?.archived)}
              archiving={archiving}
              onToggleArchive={
                selectedIdea ? () => void handleToggleArchive(selectedIdea) : undefined
              }
            />
          </form>
        )}
      </section>
    </div>
  );
}

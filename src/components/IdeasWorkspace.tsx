import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  Plus,
  Search,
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
    if (!user) return;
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
        className={`flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-88 lg:border-b-0 lg:border-r xl:w-96 dark:border-slate-800 dark:bg-slate-900/70 ${
          mobileShowEditor ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}
      >
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Ideas
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeIdeas.length} active
                {archivedIdeas.length > 0 ? ` • ${archivedIdeas.length} archived` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={startNewIdea}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Idea
            </button>
          </div>

          {/* Active / Archived View Switcher */}
          <div
            role="tablist"
            aria-label="Ideas view filter"
            className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'active'}
              onClick={() => handleSwitchViewMode('active')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'active'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Active ({activeIdeas.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'archived'}
              onClick={() => handleSwitchViewMode('archived')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'archived'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              Archived ({archivedIdeas.length})
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={viewMode === 'active' ? 'Search active ideas...' : 'Search archived ideas...'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>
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
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40"
                />
              ))}
            </div>
          ) : filteredIdeas.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              {viewMode === 'archived' ? (
                <Archive className="mb-2.5 h-7 w-7 text-slate-400" />
              ) : (
                <Sparkles className="mb-2.5 h-7 w-7 text-indigo-500" />
              )}
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {visiblePool.length === 0
                  ? viewMode === 'archived'
                    ? 'No archived ideas'
                    : 'No active ideas yet'
                  : 'No matching ideas'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 shadow-xs dark:border-indigo-500/80 dark:bg-indigo-950/35'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {idea.title}
                    </h3>
                    <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                      {formatTimestamp(idea.updatedAt)}
                    </span>
                  </div>

                  {idea.details ? (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {idea.details}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs italic text-slate-400 dark:text-slate-500">
                      No details added
                    </p>
                  )}

                  {idea.archived && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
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
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/80"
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
        className={`flex min-w-0 flex-1 flex-col bg-slate-50/70 dark:bg-slate-950 ${
          mobileShowEditor || (viewMode === 'active' && activeIdeas.length === 0)
            ? 'flex'
            : 'hidden lg:flex'
        }`}
      >
        {!showEditorForm ? (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Archive className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              No archived ideas selected
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Archive an idea from your active list to store it out of the way, or switch back to
              Active ideas.
            </p>
            <button
              type="button"
              onClick={() => handleSwitchViewMode('active')}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              View Active Ideas
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSave(e)} className="flex h-full flex-col">
            {/* Editor Toolbar */}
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
                  {isCreating || !selectedIdea ? 'New Idea' : 'Editing Idea'}
                </span>
                {selectedIdea?.archived && !isCreating && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    <Archive className="h-3.5 w-3.5" />
                    Archived
                  </span>
                )}
                {isDirty && (
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    • Unsaved changes
                  </span>
                )}
              </div>
            </div>

            {/* Feedback Banner */}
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

            {/* Editor Fields — Title & Details only */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-4xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900">
                {/* Title */}
                <div>
                  <label
                    htmlFor="idea-title"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    Title
                  </label>
                  <input
                    id="idea-title"
                    type="text"
                    required
                    maxLength={200}
                    value={draft.title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter a title for your idea..."
                    className="w-full border-0 border-b border-slate-200 bg-transparent pb-2 text-2xl font-bold tracking-tight text-slate-900 placeholder-slate-300 outline-none transition focus:border-indigo-500 dark:border-slate-800 dark:text-white dark:placeholder-slate-600"
                  />
                </div>

                {/* Details */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="idea-details"
                      className="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      Details
                    </label>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {draft.details.length.toLocaleString()} / 20,000 chars
                    </span>
                  </div>
                  <textarea
                    id="idea-details"
                    rows={16}
                    maxLength={20000}
                    value={draft.details}
                    onChange={(e) => setDraft((prev) => ({ ...prev, details: e.target.value }))}
                    placeholder="Write lyrics, hooks, chord progressions, melodies, or notes..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                  />
                </div>

                {/* Footer metadata */}
                {selectedIdea && !isCreating && (
                  <div className="flex justify-end border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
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

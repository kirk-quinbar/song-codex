import { Archive, ArchiveRestore, Save, Trash2 } from 'lucide-react';

interface EditorFooterBarProps {
  entityName: string;
  isCreating: boolean;
  saving: boolean;
  deleting: boolean;
  confirmDelete: boolean;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  isArchived?: boolean;
  archiving?: boolean;
  onToggleArchive?: () => void;
}

export function EditorFooterBar({
  entityName,
  isCreating,
  saving,
  deleting,
  confirmDelete,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
  isArchived = false,
  archiving = false,
  onToggleArchive,
}: EditorFooterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
      <span className="hidden text-xs text-slate-400 sm:inline dark:text-slate-500">
        Tip: Press Ctrl+S / Cmd+S to save quickly
      </span>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {!isCreating && onToggleArchive && (
          <button
            type="button"
            disabled={archiving}
            onClick={onToggleArchive}
            title={
              isArchived
                ? `Restore ${entityName.toLowerCase()}`
                : `Archive ${entityName.toLowerCase()}`
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition disabled:opacity-60 ${
              isArchived
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isArchived ? (
              <ArchiveRestore className="h-3.5 w-3.5" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
            <span>{archiving ? '...' : isArchived ? 'Restore' : 'Archive'}</span>
          </button>
        )}

        {!isCreating && (
          <>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={onRequestDelete}
                title={`Delete ${entityName.toLowerCase()}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Delete?
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={onConfirmDelete}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {deleting ? '...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={onCancelDelete}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            )}
          </>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : isCreating ? `Create ${entityName}` : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

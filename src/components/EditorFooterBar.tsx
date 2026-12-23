import { Archive, ArchiveRestore, Save, Trash2 } from 'lucide-react';
import { M3Button } from './m3/M3Controls';

interface EditorFooterBarProps {
  entityName: string;
  isCreating: boolean;
  hasChanges?: boolean;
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
  hasChanges = true,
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3 sm:px-6">
      <span className="hidden text-xs text-[var(--md-sys-color-on-surface-variant)] sm:inline">
        Tip: Press Ctrl+S / Cmd+S to save quickly
      </span>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {!isCreating && onToggleArchive && (
          <M3Button
            variant={isArchived ? 'tonal' : 'outlined'}
            size="sm"
            disabled={archiving}
            onClick={onToggleArchive}
            title={
              isArchived
                ? `Restore ${entityName.toLowerCase()}`
                : `Archive ${entityName.toLowerCase()}`
            }
          >
            {isArchived ? (
              <ArchiveRestore className="h-3.5 w-3.5" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
            <span>{archiving ? '...' : isArchived ? 'Restore' : 'Archive'}</span>
          </M3Button>
        )}

        {!isCreating && (
          <>
            {!confirmDelete ? (
              <M3Button
                variant="error-outlined"
                size="sm"
                onClick={onRequestDelete}
                title={`Delete ${entityName.toLowerCase()}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </M3Button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--md-sys-color-error)] bg-[var(--md-sys-color-error-container)] px-3 py-1 text-[var(--md-sys-color-on-error-container)]">
                <span className="text-xs font-medium">Delete?</span>
                <M3Button
                  variant="error-filled"
                  size="xs"
                  disabled={deleting}
                  onClick={onConfirmDelete}
                >
                  {deleting ? '...' : 'Confirm'}
                </M3Button>
                <button
                  type="button"
                  onClick={onCancelDelete}
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--md-sys-color-on-error-container)] hover:bg-black/10 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            )}
          </>
        )}

        <M3Button
          type="submit"
          variant="filled"
          size="sm"
          disabled={saving || (!isCreating && !hasChanges)}
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : isCreating ? `Create ${entityName}` : 'Save Changes'}</span>
        </M3Button>
      </div>
    </div>
  );
}

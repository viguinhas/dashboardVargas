import { Archive, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { useDeleteColumn } from "@/hooks/mutations/column/use-delete-column";
import { useUpdateColumn } from "@/hooks/mutations/column/use-update-column";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getColumnIcon } from "@/lib/column";
import { isComposing } from "@/lib/is-composing";
import { toast } from "@/lib/toast";
import type { ProjectWithTasks } from "@/types/project";
import { ArchiveTasksModal } from "../../shared/modals/archive-tasks-modal";
import { useArchiveTasks } from "../../shared/modals/use-archive-tasks";

type ColumnHeaderProps = {
  projectId: string;
  workspaceId: string;
  archiveTasks: ProjectWithTasks["columns"][number]["tasks"];
  column: ProjectWithTasks["columns"][number];
  onCreateTask: () => void;
  disableCollectionActions?: boolean;
};

export function ColumnHeader({
  projectId,
  workspaceId,
  column,
  archiveTasks,
  onCreateTask,
  disableCollectionActions = false,
}: ColumnHeaderProps) {
  const { t } = useTranslation();
  const { canUpdateTasks, canCreateTasks, canUpdateProjects } =
    useWorkspacePermission();
  const canTask = canUpdateTasks();
  const canCreate = canCreateTasks();
  const columnId = column.columnId;
  const canEditColumn = Boolean(canUpdateProjects?.() && columnId);

  const { mutateAsync: updateColumn } = useUpdateColumn();
  const { mutateAsync: deleteColumn, isPending: isDeleting } =
    useDeleteColumn();

  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(column.name);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const cancelledRef = useRef(false);

  const { openArchive, archiveModal } = useArchiveTasks(
    { id: projectId, workspaceId },
    [{ ...column, tasks: archiveTasks }],
    disableCollectionActions || !canTask,
  );

  const startEditing = () => {
    if (!canEditColumn) return;
    cancelledRef.current = false;
    setDraftName(column.name);
    setIsEditing(true);
  };

  const commitRename = async () => {
    setIsEditing(false);
    const trimmed = draftName.trim();
    if (
      cancelledRef.current ||
      !trimmed ||
      trimmed === column.name ||
      !columnId
    ) {
      cancelledRef.current = false;
      setDraftName(column.name);
      return;
    }

    try {
      await updateColumn({
        id: columnId,
        projectId,
        data: { name: trimmed },
      });
    } catch (error) {
      setDraftName(column.name);
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastRenameError")),
      );
    }
  };

  const handleRenameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (isComposing(event.nativeEvent)) return;
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      cancelledRef.current = true;
      event.currentTarget.blur();
    }
  };

  const confirmDelete = async () => {
    if (!columnId) return;
    try {
      await deleteColumn({ id: columnId, projectId });
      setIsDeleteOpen(false);
    } catch (error) {
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastDeleteError")),
      );
    }
  };

  return (
    <div className="flex h-8 items-center justify-between gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="shrink-0 text-chip-icon">
          {getColumnIcon(column.id, column.isFinal, column.icon)}
        </span>
        {isEditing ? (
          <input
            autoFocus
            value={draftName}
            aria-label={t("settings:columnEditor.renameAria", {
              name: column.name,
            })}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={() => void commitRename()}
            onKeyDown={handleRenameKeyDown}
            onPointerDown={(event) => event.stopPropagation()}
            className="h-6 min-w-0 flex-1 rounded-md border border-ring bg-background px-1.5 font-medium text-[13px] text-board-title outline-none ring-2 ring-ring/24"
          />
        ) : canEditColumn ? (
          <button
            type="button"
            onClick={startEditing}
            title={t("settings:columnEditor.renameAria", {
              name: column.name,
            })}
            className="min-w-0 truncate rounded px-1 -ml-1 text-left font-medium text-[13px] text-board-title leading-5 transition-colors hover:bg-chip-hover"
          >
            {column.name}
          </button>
        ) : (
          <span className="truncate font-medium text-[13px] text-board-title leading-5">
            {column.name}
          </span>
        )}
        <span className="shrink-0 text-board-id text-xs tabular-nums">
          {column.tasks.length}
        </span>
      </div>

      <div className="flex shrink-0 items-center">
        {canTask && column.isFinal && column.tasks.length > 0 && (
          <button
            type="button"
            disabled={disableCollectionActions}
            onClick={() => openArchive(column)}
            className="flex size-6 cursor-pointer items-center justify-center rounded-md text-chip-icon transition-colors hover:bg-chip-hover hover:text-board-title"
            title={t("tasks:listView.archiveAllTooltip")}
            aria-label={t("tasks:listView.archiveAllTooltip")}
          >
            <Archive className="size-3.5" />
          </button>
        )}
        {canEditColumn && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="flex size-6 cursor-pointer items-center justify-center rounded-md text-chip-icon transition-colors hover:bg-chip-hover hover:text-board-title"
                  aria-label={t("navigation:sidebar.more")}
                  title={t("navigation:sidebar.more")}
                />
              }
            >
              <MoreHorizontal className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40 rounded-lg">
              <DropdownMenuItem
                className="h-7 cursor-pointer text-sm"
                onClick={startEditing}
              >
                <Pencil className="size-3.5 text-muted-foreground" />
                <span>
                  {t("settings:columnEditor.renameAria", {
                    name: column.name,
                  })}
                </span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="h-7 cursor-pointer text-sm text-destructive"
                onClick={() => setIsDeleteOpen(true)}
              >
                <Trash2 className="size-3.5 text-destructive" />
                <span>{t("settings:columnEditor.deleteConfirm")}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {canCreate && (
          <button
            type="button"
            onClick={onCreateTask}
            className="flex size-6 cursor-pointer items-center justify-center rounded-md text-chip-icon transition-colors hover:bg-chip-hover hover:text-board-title"
            title={t("tasks:kanban.addTask")}
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      <ArchiveTasksModal {...archiveModal} />
      {canEditColumn && (
        <ConfirmDialog
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          title={t("settings:columnEditor.deleteTitle", {
            name: column.name,
          })}
          description={t("settings:columnEditor.deleteDescription")}
          confirmLabel={t("settings:columnEditor.deleteConfirm")}
          pendingLabel={t("common:actions.deleting")}
          pending={isDeleting}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}

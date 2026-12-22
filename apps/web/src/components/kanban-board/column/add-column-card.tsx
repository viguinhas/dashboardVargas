import { Plus, X } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import { useCreateColumn } from "@/hooks/mutations/column/use-create-column";
import { cn } from "@/lib/cn";
import { isComposing } from "@/lib/is-composing";
import { toast } from "@/lib/toast";
import { useBackgroundStore } from "@/store/background";

type AddColumnCardProps = {
  projectId: string;
};

export function AddColumnCard({ projectId }: AddColumnCardProps) {
  const { t } = useTranslation();
  const { background } = useBackgroundStore();
  const { mutateAsync: createColumn, isPending } = useCreateColumn();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const close = () => {
    setIsOpen(false);
    setName("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || isPending) return;

    try {
      await createColumn({
        projectId,
        data: { name: trimmed, icon: "Circle" },
      });
      setName("");
      inputRef.current?.focus();
    } catch (error) {
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastCreateError")),
      );
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(event.nativeEvent)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border/70 px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:bg-board-lane hover:text-foreground",
          background &&
            "bg-background/60 backdrop-blur-xs hover:bg-background/80",
        )}
      >
        <Plus className="size-4 shrink-0" aria-hidden="true" />
        <span>{t("settings:columnEditor.addColumn")}</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className={cn(
        "flex w-full flex-col gap-2 rounded-xl p-3",
        background
          ? "border border-border/70 bg-background/85 shadow-md backdrop-blur-xs"
          : "bg-board-lane",
      )}
    >
      <input
        ref={inputRef}
        autoFocus
        value={name}
        disabled={isPending}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("settings:columnEditor.newColumnPlaceholder")}
        aria-label={t("settings:columnEditor.newColumnPlaceholder")}
        className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/24"
      />
      <div className="flex items-center gap-1.5">
        <Button
          type="submit"
          size="sm"
          disabled={!name.trim() || isPending}
          className="h-7 px-2.5 text-xs"
        >
          {t("settings:columnEditor.addColumn")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={close}
          aria-label={t("common:actions.cancel")}
          className="size-7 text-muted-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

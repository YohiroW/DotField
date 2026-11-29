import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";

export default function PatternDialog({
  name,
  hidden,
  onClose,
  onReplace,
  restoreFocus,
}: {
  name: string;
  hidden: boolean;
  onClose: () => void;
  onReplace: () => void;
  restoreFocus: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="modal"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <DialogTitle className="wrap-anywhere">
          {t("Replace the pattern in “{name}”?", { name })}
        </DialogTitle>
        <DialogDescription className="my-4">
          {t(
            hidden
              ? "This generates a new pattern and shows the hidden layer. You can undo this change."
              : "This generates a new pattern in the same layer. You can undo this change.",
          )}
        </DialogDescription>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button onClick={onReplace}>{t("Replace pattern")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

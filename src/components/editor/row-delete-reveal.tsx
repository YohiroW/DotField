import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ellipsis, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolButton } from "./controls";

export function RowDeleteReveal({
  children,
  deleteLabel,
  actionsLabel,
  onDelete,
}: {
  children: ReactNode;
  deleteLabel: string;
  actionsLabel: string;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div
      className="row-reveal"
      data-open={open}
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div
        className="row-reveal-track"
        onPointerDownCapture={(event) => {
          swiped.current = false;
          start.current =
            event.isPrimary && event.pointerType === "touch"
              ? { x: event.clientX, y: event.clientY }
              : null;
        }}
        onPointerUpCapture={(event) => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const dx = event.clientX - origin.x;
          const dy = event.clientY - origin.y;
          if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(dy)) {
            swiped.current = true;
            setOpen(dx < 0);
          }
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onClickCapture={(event) => {
          // A swipe can end with a synthetic click on the row or its delete button.
          if (swiped.current && event.detail !== 0) {
            event.stopPropagation();
            event.preventDefault();
            swiped.current = false;
          }
        }}
      >
        {children}
        <ToolButton
          className="row-delete-action"
          title={deleteLabel}
          onClick={onDelete}
        >
          <Trash2 size={15} />
        </ToolButton>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="row-action-toggle"
        aria-label={actionsLabel}
        title={actionsLabel}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={15} />
      </Button>
    </div>
  );
}

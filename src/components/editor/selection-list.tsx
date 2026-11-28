import { useRef, type ReactNode } from "react";
import { ToggleGroup } from "@/components/ui/toggle-group";

export function SelectionList({
  label,
  className,
  value,
  onSelect,
  children,
}: {
  label: string;
  className: string;
  value: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const navigating = useRef(false);
  return (
    <ToggleGroup
      type="single"
      orientation="vertical"
      loop={false}
      role="radiogroup"
      aria-label={label}
      value={value}
      className={`${className} items-stretch border-0 bg-transparent p-0`}
      onValueChange={(id) => onSelect(id || value)}
      onPointerDownCapture={() => {
        navigating.current = false;
      }}
      onKeyDownCapture={(event) => {
        navigating.current = ["ArrowUp", "ArrowDown", "Home", "End"].includes(
          event.key,
        );
      }}
      onFocusCapture={(event) => {
        // Radix moves focus. The editor also inspects the row reached by the keyboard.
        if (
          navigating.current &&
          event.target instanceof HTMLButtonElement &&
          event.target.dataset.rowId
        ) {
          navigating.current = false;
          onSelect(event.target.dataset.rowId);
        }
      }}
    >
      {children}
    </ToggleGroup>
  );
}

import { Tooltip } from "radix-ui";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/i18n";
import { shapeNames, type BuiltinShape, type Shape } from "@/shapes";
import { PatternGlyph } from "./pattern-glyph";

const builtins = (Object.keys(shapeNames) as Shape[]).filter(
  (shape) => shape !== "custom",
);

export function PatternPicker({
  shape,
  onSelect,
}: {
  shape: Shape;
  onSelect: (shape: BuiltinShape) => void;
}) {
  return (
    <Tooltip.Provider delayDuration={350}>
      <div className="pattern-picker">
        <ToggleGroup
          type="single"
          role="radiogroup"
          aria-label={t("Basic patterns")}
          className="pattern-strip"
          value={shape === "custom" ? "" : shape}
          onValueChange={(value) => {
            if (value) onSelect(value as BuiltinShape);
          }}
        >
          {builtins.map((value) => (
            <Tooltip.Root key={value}>
              <Tooltip.Trigger asChild>
                <ToggleGroupItem
                  value={value}
                  aria-label={t(shapeNames[value])}
                >
                  <svg
                    viewBox="-0.5 -0.5 1 1"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <PatternGlyph shape={value} />
                  </svg>
                </ToggleGroupItem>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  sideOffset={5}
                  collisionPadding={6}
                  className="pattern-tooltip"
                >
                  {t(shapeNames[value])}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          ))}
        </ToggleGroup>
      </div>
    </Tooltip.Provider>
  );
}

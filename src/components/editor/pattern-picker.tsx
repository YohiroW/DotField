import { ChevronDown, FileImage, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { t } from "@/i18n";
import { shapeNames, type Shape } from "@/shapes";
import { PatternGlyph } from "./pattern-glyph";

function ShapeIcon({ shape }: { shape: Shape }) {
  return shape === "custom" ? (
    <FileImage size={16} aria-hidden="true" />
  ) : (
    <svg
      width="16"
      height="16"
      viewBox="-0.5 -0.5 1 1"
      fill="currentColor"
      aria-hidden="true"
    >
      <PatternGlyph shape={shape} />
    </svg>
  );
}

export function PatternPicker({
  shape,
  assetName,
  busy,
  onSelect,
  onImport,
}: {
  shape: Shape;
  assetName?: string;
  busy: boolean;
  onSelect: (shape: Shape) => void;
  onImport: () => void;
}) {
  const name =
    shape === "custom" && assetName ? assetName : t(shapeNames[shape]);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start gap-3"
          aria-label={t("Choose pattern · {name}", { name })}
        >
          <ShapeIcon shape={shape} />
          <span className="truncate">{name}</span>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className="ml-auto text-muted-foreground"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        collisionPadding={8}
        className="pattern-menu"
      >
        <DropdownMenuRadioGroup
          value={shape}
          onValueChange={(value) => onSelect(value as Shape)}
        >
          {(Object.keys(shapeNames) as Shape[]).map((value) =>
            value === "custom" ? null : (
              <DropdownMenuRadioItem key={value} value={value}>
                <ShapeIcon shape={value} />
                {t(shapeNames[value])}
              </DropdownMenuRadioItem>
            ),
          )}
          {assetName !== undefined && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuRadioItem value="custom">
                <ShapeIcon shape="custom" />
                <span className="truncate">
                  {assetName || t(shapeNames.custom)}
                </span>
              </DropdownMenuRadioItem>
            </>
          )}
        </DropdownMenuRadioGroup>
        {assetName === undefined && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={busy} onSelect={onImport}>
              <Upload aria-hidden="true" />
              {t("Import pattern…")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

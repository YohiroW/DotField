import { useContext } from "react";
import { t, localizedName } from "@/i18n";
import { clamp } from "@/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { EditContext, NumericParameter, OptionField } from "./controls";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { Asset, Layer, Project } from "@/model";
import {
  Grid2X2,
  Plus,
  RotateCcw,
  Shapes,
  Shuffle,
  Upload,
} from "lucide-react";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { InspectorSection } from "./navigation";
import { AssetPreview } from "./previews";

export function LayerInspector({
  active,
  project,
  asset,
  busy,
  setLayer,
  apply,
  crop,
  importPattern,
}: {
  active: Layer;
  project: Project;
  asset: Asset | undefined;
  busy: boolean;
  setLayer: (patch: Partial<Layer>) => void;
  apply: (edit: (draft: Project) => void) => void;
  crop: () => void;
  importPattern: () => void;
}) {
  const { begin, end } = useContext(EditContext);
  return (
    <>
      <section>
        <div className="property-heading">
          <span>{t("Pattern")}</span>
          <Shapes size={15} />
        </div>
        <Input
          className="layer-name-input"
          aria-label={t("Layer name")}
          value={localizedName(active)}
          maxLength={100}
          onFocus={begin}
          onBlur={end}
          onChange={(e) => setLayer({ name: e.target.value, customName: true })}
        />
        <ToggleGroup
          type="single"
          aria-label={t("Pattern")}
          className="grid w-full grid-cols-4 gap-1 border-0 bg-transparent p-0"
          spacing={1}
          value={active.shape}
          onValueChange={(shape) => {
            if (!shape) return;
            if (shape === "custom" && !asset) {
              importPattern();
              return;
            }
            setLayer({ shape: shape as Layer["shape"] });
          }}
        >
          {(["circle", "square", "diamond", "custom"] as const).map((shape) => {
            const name = t(
              {
                circle: "Circle",
                square: "Square",
                diamond: "Diamond",
                custom: "Custom",
              }[shape],
            );
            return (
              <ToggleGroupItem
                key={shape}
                value={shape}
                title={name}
                variant="outline"
                className="h-[58px] flex-col rounded-md border border-border bg-control px-1 text-xs data-[state=on]:border-primary/65 data-[state=on]:bg-selected data-[state=on]:text-ink-accent"
              >
                {shape === "custom" ? (
                  <Upload size={18} />
                ) : (
                  <i className={"shape-icon " + shape} />
                )}
                {name}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
        <InspectorSection
          title={t("Pattern library")}
          key={active.shape}
          defaultOpen={active.shape === "custom"}
        >
          <Button
            variant="ghost"
            size="content"
            className="upload-pattern"
            disabled={busy}
            onClick={importPattern}
          >
            <Upload size={15} />
            <span>
              {active.shape === "custom" && asset
                ? asset.name
                : t("Import pattern")}
              <small>{t("SVG or transparent PNG · Single-color shape")}</small>
            </span>
            <Plus size={13} />
          </Button>
          {active.shape === "custom" && asset && (
            <>
              <AssetPreview asset={asset} color={active.color} />
              <div className="field-reorder">
                <Button variant="outline" disabled={busy} onClick={crop}>
                  {t("Trim transparent padding")}
                </Button>
                {asset.crop && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      apply((p) => {
                        delete p.assets.find((a) => a.id === asset.id)!.crop;
                      })
                    }
                  >
                    {t("Restore")}
                  </Button>
                )}
              </div>
            </>
          )}
          {project.assets.length > 0 && (
            <OptionField
              label={t("Assets")}
              value={active.assetId || ""}
              onChange={(v) => {
                if (v) setLayer({ assetId: v, shape: "custom" });
              }}
              options={{
                "": t("Choose an asset"),
                ...Object.fromEntries(
                  project.assets
                    .filter((a) => a.purpose !== "picture")
                    .map((a) => [a.id, a.name]),
                ),
              }}
            />
          )}
        </InspectorSection>
        <NumericParameter
          label={t("Pattern rotation")}
          value={active.rotation}
          min={-180}
          max={180}
          suffix="°"
          onChange={(v) => setLayer({ rotation: v })}
        />
      </section>
      <section>
        <div className="property-heading">
          <span>{t("Grid")}</span>
          <Grid2X2 size={14} />
        </div>
        <ToggleGroup
          type="single"
          aria-label={t("Grid")}
          value={active.grid}
          onValueChange={(grid) => {
            if (grid === "square" || grid === "hex") setLayer({ grid });
          }}
        >
          <ToggleGroupItem value="square">{t("Square grid")}</ToggleGroupItem>
          <ToggleGroupItem value="hex">{t("Staggered grid")}</ToggleGroupItem>
        </ToggleGroup>
        <NumericParameter
          label={t("Grid spacing")}
          value={active.spacing}
          min={4}
          max={120}
          suffix="px"
          onChange={(v) => setLayer({ spacing: v })}
        />
        <NumericParameter
          label={t("Grid angle")}
          value={active.angle}
          min={-180}
          max={180}
          suffix="°"
          onChange={(v) => setLayer({ angle: v })}
        />
        <NumericParameter
          label={t("Minimum size")}
          value={active.min}
          min={0}
          max={120}
          suffix="px"
          onChange={(v) => setLayer({ min: v, max: Math.max(v, active.max) })}
        />
        <NumericParameter
          label={t("Maximum size")}
          value={active.max}
          min={0}
          max={160}
          suffix="px"
          onChange={(v) => setLayer({ max: v, min: Math.min(v, active.min) })}
        />
        <NumericParameter
          label={t("Tone curve")}
          value={active.gamma}
          min={0.1}
          max={4}
          step={0.05}
          onChange={(v) => setLayer({ gamma: v })}
        />
        <InspectorSection title={t("Position offset")}>
          <NumericParameter
            label={t("Horizontal offset")}
            value={active.offsetX}
            min={-200}
            max={200}
            suffix="px"
            onChange={(v) => setLayer({ offsetX: v })}
          />
          <NumericParameter
            label={t("Vertical offset")}
            value={active.offsetY}
            min={-200}
            max={200}
            suffix="px"
            onChange={(v) => setLayer({ offsetY: v })}
          />
        </InspectorSection>
      </section>
      <section>
        <div className="property-heading">
          <span>{t("Appearance")}</span>
          <span className="small-dot" style={{ background: active.color }} />
        </div>
        <Label className="color-row">
          <span>{t("Layer color")}</span>
          <div>
            <Input
              aria-label={t("Layer color")}
              type="color"
              value={active.color}
              onFocus={begin}
              onBlur={end}
              onChange={(e) => setLayer({ color: e.target.value })}
            />
            <code>{active.color.toUpperCase()}</code>
          </div>
        </Label>
        <NumericParameter
          label={t("Opacity")}
          percent
          value={active.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => setLayer({ opacity: v })}
        />
        <OptionField
          label={t("Layer blend")}
          value={active.blend}
          onChange={(v) => setLayer({ blend: v as Layer["blend"] })}
          options={{
            normal: t("Normal"),
            multiply: t("Multiply"),
            screen: t("Screen"),
          }}
        />
      </section>
      <InspectorSection
        title={t("Image contour")}
        defaultOpen={!!active.attachment}
      >
        <Label className="check-row">
          <span>{t("Source image")}</span>
          <NativeSelect
            aria-label={t("Linked image")}
            value={active.attachment?.pictureId ?? ""}
            onChange={(e) =>
              setLayer({
                attachment: e.target.value
                  ? {
                      pictureId: e.target.value,
                      offsetX: active.attachment?.offsetX ?? 0,
                      offsetY: active.attachment?.offsetY ?? 0,
                      mode: active.attachment?.mode ?? "halo",
                      spread: active.attachment?.spread ?? 12,
                      feather: active.attachment?.feather ?? 60,
                    }
                  : undefined,
              })
            }
          >
            <NativeSelectOption value="">{t("None")}</NativeSelectOption>
            {active.attachment &&
              !project.layers.some(
                (l) => l.id === active.attachment!.pictureId,
              ) && (
                <NativeSelectOption value={active.attachment.pictureId}>
                  {t("Image deleted")}
                </NativeSelectOption>
              )}
            {project.layers
              .filter((l) => l.kind === "image")
              .map((l) => (
                <NativeSelectOption key={l.id} value={l.id}>
                  {localizedName(l)}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </Label>
        {active.attachment && (
          <>
            <Label className="check-row">
              <span>{t("Mode")}</span>
              <NativeSelect
                aria-label={t("Contour mode")}
                value={active.attachment.mode}
                onChange={(e) =>
                  setLayer({
                    attachment: {
                      ...active.attachment!,
                      mode: e.target.value as "inside" | "halo",
                    },
                  })
                }
              >
                <NativeSelectOption value="halo">
                  {t("Outer halo")}
                </NativeSelectOption>
                <NativeSelectOption value="inside">
                  {t("Clip inside")}
                </NativeSelectOption>
              </NativeSelect>
            </Label>
            {(["offsetX", "offsetY"] as const).map((axis) => (
              <NumericParameter
                key={axis}
                label={
                  axis === "offsetX"
                    ? t("Contour offset X")
                    : t("Contour offset Y")
                }
                value={active.attachment![axis] ?? 0}
                min={-4096}
                max={4096}
                suffix="px"
                onChange={(v) =>
                  setLayer({
                    attachment: {
                      ...active.attachment!,
                      [axis]: v,
                    },
                  })
                }
              />
            ))}
            <Button
              variant="outline"
              className="mt-3 w-full whitespace-normal"
              disabled={
                !(active.attachment.offsetX || active.attachment.offsetY)
              }
              onClick={() =>
                setLayer({
                  attachment: {
                    ...active.attachment!,
                    offsetX: 0,
                    offsetY: 0,
                  },
                })
              }
            >
              <RotateCcw size={13} />
              {t("Reset contour offset")}
            </Button>
            {active.attachment.mode === "halo" && (
              <>
                <NumericParameter
                  label={t("Spread")}
                  value={active.attachment.spread}
                  min={0}
                  max={300}
                  suffix="px"
                  onChange={(v) =>
                    setLayer({
                      attachment: {
                        ...active.attachment!,
                        spread: v,
                      },
                    })
                  }
                />
                <NumericParameter
                  label={t("Falloff")}
                  value={active.attachment.feather}
                  min={0}
                  max={300}
                  suffix="px"
                  onChange={(v) =>
                    setLayer({
                      attachment: {
                        ...active.attachment!,
                        feather: v,
                      },
                    })
                  }
                />
              </>
            )}
            <p className="control-hint">
              {t(
                "Move the contour independently of the image and grid. Positive X moves right; positive Y moves down, in canvas pixels. Place the layer below the image for a silhouette, or above it for an overlay.",
              )}
            </p>
            {!project.layers.some(
              (l) => l.id === active.attachment!.pictureId,
            ) && (
              <p role="status">
                {t(
                  "The source image was deleted. Relink an image or choose None to show these dots.",
                )}
              </p>
            )}
          </>
        )}
        {!project.layers.some((l) => l.kind === "image") && (
          <p className="control-hint">
            {t("Add a transparent PNG or WebP image to use its contour.")}
          </p>
        )}
      </InspectorSection>
      <InspectorSection
        title={t("Random variation")}
        defaultOpen={active.jitter.enabled}
      >
        <Label className="check-row">
          <span>{t("Enable variation")}</span>
          <Checkbox
            aria-label={t("Enable variation")}

            checked={active.jitter.enabled}
            onCheckedChange={(checked) =>
              setLayer({
                jitter: {
                  ...active.jitter,
                  enabled: checked === true,
                },
              })
            }
          />
        </Label>
        <p className="jitter-help">
          {t(
            "Vary each cell independently. Keep the seed to reproduce the same pattern.",
          )}
        </p>
        <fieldset className="jitter-controls" disabled={!active.jitter.enabled}>
          <NumericParameter
            disabled={!active.jitter.enabled}
            label={t("Rotation variation")}
            value={active.jitter.rotation}
            min={0}
            max={180}
            suffix="±°"
            onChange={(v) =>
              setLayer({
                jitter: { ...active.jitter, rotation: v },
              })
            }
          />
          <NumericParameter
            disabled={!active.jitter.enabled}
            label={t("Position variation")}
            value={active.jitter.position * 100}
            min={0}
            max={100}
            suffix="%"
            onChange={(v) =>
              setLayer({
                jitter: { ...active.jitter, position: v / 100 },
              })
            }
          />
          <NumericParameter
            disabled={!active.jitter.enabled}
            label={t("Size variation")}
            value={active.jitter.size * 100}
            min={0}
            max={100}
            suffix="±%"
            onChange={(v) =>
              setLayer({
                jitter: { ...active.jitter, size: v / 100 },
              })
            }
          />
          <Label className="select-row">
            <span>{t("Variation seed")}</span>
            <Input
              aria-label={t("Variation seed")}
              type="number"
              value={active.jitter.seed}
              min={0}
              max={2147483647}
              onFocus={begin}
              onBlur={end}
              onChange={(e) => {
                if (
                  e.target.value !== "" &&
                  Number.isFinite(e.target.valueAsNumber)
                )
                  setLayer({
                    jitter: {
                      ...active.jitter,
                      seed: Math.round(
                        clamp(e.target.valueAsNumber, 0, 2147483647),
                      ),
                    },
                  });
              }}
            />
          </Label>
          <Button
            variant="outline"
            className="mt-3 w-full whitespace-normal"
            onClick={() =>
              setLayer({
                jitter: {
                  ...active.jitter,
                  seed:
                    crypto.getRandomValues(new Uint32Array(1))[0] % 2147483648,
                },
              })
            }
          >
            <Shuffle size={14} />
            {t("Randomize")}
          </Button>
        </fieldset>
        <p className="jitter-help">
          {t(
            "Position uses grid spacing as its radius. Size variation can exceed the maximum dot size. Rotation has no visible effect on circles.",
          )}
        </p>
      </InspectorSection>
    </>
  );
}

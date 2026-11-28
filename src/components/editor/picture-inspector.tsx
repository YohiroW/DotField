import React from "react";
import { Layers, Move, Shapes, Upload } from "lucide-react";
import { t, localizedName } from "@/i18n";
import {
  fitPicture,
  type Asset,
  type PictureLayer,
  type Project,
} from "@/model";
import { clamp } from "@/engine";
import { EditContext, NumericParameter, OptionField } from "./controls";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
export function PictureInspector({
  layer: l,
  asset,
  project,
  change,
  replace,
  busy,
}: {
  layer: PictureLayer;
  asset: Asset;
  project: Project;
  change: (patch: Partial<PictureLayer>) => void;
  replace: () => void;
  busy: boolean;
}) {
  const { begin, end } = React.useContext(EditContext);
  return (
    <>
      <section>
        <div className="property-heading">
          <span>{t("Image")}</span>
          <Shapes size={15} />
        </div>
        <Input
          className="layer-name-input"
          aria-label={t("Layer name")}
          value={localizedName(l)}
          maxLength={100}
          onFocus={begin}
          onBlur={end}
          onChange={(e) => change({ name: e.target.value, customName: true })}
        />
        <div className="picture-preview checker">
          <img src={asset.data} alt={asset.name} />
        </div>
        <p className="jitter-help">
          {t("{width} × {height} px · Original color and alpha", {
            width: asset.width,
            height: asset.height,
          })}
        </p>
        <Button
          variant="outline"
          className="mt-3 w-full whitespace-normal"
          disabled={busy || l.locked}
          onClick={replace}
        >
          <Upload size={14} />
          {t("Replace image")}
        </Button>
        <Label className="check-row">
          <span>{t("Lock image")}</span>
          <Checkbox
            aria-label={t("Lock image")}

            checked={l.locked}
            onCheckedChange={(checked) => change({ locked: checked === true })}
          />
        </Label>
        <p className="jitter-help">
          {l.locked
            ? t("Image placement is locked. Other layers are still editable.")
            : t("Drag the selected image or enter an exact position.")}
        </p>
      </section>
      <section>
        <div className="property-heading">
          <span>{t("Transform")}</span>
          <Move size={14} />
        </div>
        <fieldset className="jitter-controls" disabled={l.locked}>
          <div className="dimension-row">
            {(["x", "y"] as const).map((key) => (
              <Label key={key}>
                <span>{key.toUpperCase()}</span>
                <Input
                  aria-label={t("Image center {axis}", {
                    axis: key.toUpperCase(),
                  })}
                  type="number"
                  value={+l[key].toFixed(2)}
                  min={-1000000}
                  max={1000000}
                  onFocus={begin}
                  onBlur={end}
                  onChange={(e) => {
                    if (
                      e.target.value !== "" &&
                      Number.isFinite(e.target.valueAsNumber)
                    )
                      change({
                        [key]: clamp(e.target.valueAsNumber, -1000000, 1000000),
                      });
                  }}
                />
              </Label>
            ))}
          </div>
          <NumericParameter
            disabled={l.locked}
            label={t("Image scale")}
            value={l.scaleX * 100}
            min={Math.max(0.01, (0.01 * l.scaleX) / l.scaleY)}
            max={Math.min(
              Math.max(1000, Math.ceil(l.scaleX * 100)),
              1000000,
              (1000000 * l.scaleX) / l.scaleY,
            )}
            step={0.1}
            suffix="%"
            onChange={(v) =>
              change({
                scaleX: v / 100,
                scaleY: (l.scaleY * (v / 100)) / l.scaleX,
              })
            }
          />
          <div className="dimension-row picture-dimensions">
            {(["width", "height"] as const).map((axis, i) => (
              <Label key={axis}>
                <span>{i ? t("H") : t("W")}</span>
                <Input
                  aria-label={i ? t("Image height") : t("Image width")}
                  type="number"
                  value={+(asset[axis] * (i ? l.scaleY : l.scaleX)).toFixed(2)}
                  min={Math.max(0.5, asset[axis] * 0.0001)}
                  max={Math.min(1000000, asset[axis] * 10000)}
                  step={1}
                  onFocus={begin}
                  onBlur={end}
                  onChange={(e) => {
                    if (
                      e.target.value !== "" &&
                      Number.isFinite(e.target.valueAsNumber)
                    ) {
                      const size = clamp(
                        e.target.valueAsNumber,
                        Math.max(0.5, asset[axis] * 0.0001),
                        Math.min(1000000, asset[axis] * 10000),
                      );
                      change(
                        i
                          ? { scaleY: size / asset.height }
                          : { scaleX: size / asset.width },
                      );
                    }
                  }}
                />
              </Label>
            ))}
          </div>
          <Button
            variant="outline"
            className="mt-3 w-full whitespace-normal"
            title={t(
              "Restore the original aspect ratio and fit size, keeping position and rotation",
            )}
            onClick={() => {
              const scale = Math.min(
                project.width / asset.width,
                project.height / asset.height,
              );
              change({ scaleX: scale, scaleY: scale });
            }}
          >
            {t("Reset size")}
          </Button>
          <p className="jitter-help">
            {t(
              "Drag an edge to stretch, or a corner to keep proportions. Hold Shift while dragging an edge to keep proportions. Press Esc to cancel. Reset size restores the original ratio and fit without moving the image.",
            )}
          </p>
          <NumericParameter
            disabled={l.locked}
            label={t("Image rotation")}
            value={l.rotation}
            min={-180}
            max={180}
            suffix="°"
            onChange={(v) => change({ rotation: v })}
          />
          <div className="picture-placement">
            <Button
              variant="outline"
              onClick={() =>
                change({ x: project.width / 2, y: project.height / 2 })
              }
            >
              {t("Center image")}
            </Button>
            <Button
              variant="outline"
              onClick={() => change(fitPicture(l, asset, project))}
            >
              {t("Fit canvas")}
            </Button>
            <Button
              variant="outline"
              onClick={() => change(fitPicture(l, asset, project, true))}
            >
              {t("Fill canvas")}
            </Button>
          </div>
        </fieldset>
      </section>
      <section>
        <div className="property-heading">
          <span>{t("Appearance and export")}</span>
          <Layers size={14} />
        </div>
        <NumericParameter
          label={t("Image opacity")}
          percent
          value={l.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => change({ opacity: v })}
        />
        <OptionField
          label={t("Image blend")}
          value={l.blend}
          onChange={(v) => change({ blend: v as PictureLayer["blend"] })}
          options={{
            normal: t("Normal"),
            multiply: t("Multiply"),
            screen: t("Screen"),
          }}
        />
        <Label className="check-row">
          <span>{t("Include in export")}</span>
          <Checkbox
            aria-label={t("Include in export")}

            checked={l.exportEnabled}
            onCheckedChange={(checked) =>
              change({ exportEnabled: checked === true })
            }
          />
        </Label>
        <p className="jitter-help">
          {l.exportEnabled
            ? t(
                "Included in exports when visible. SVG embeds the full-color image.",
              )
            : t(
                "Shown only in the workspace. Excluded from PNG and SVG exports, but kept in the project.",
              )}
        </p>
      </section>
    </>
  );
}

import { InspectorSection } from "./navigation";
import { CoordinateParameter } from "./coordinate-parameter";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { localizedName, t } from "@/i18n";
import type { Field, LineSettings, PhotoSettings, Project } from "@/model";
import { NumericParameter, OptionField } from "./controls";

export function ControllerInspector({
  field,
  project,
  change,
}: {
  field: Field;
  project: Project;
  change: (patch: Partial<Field>) => void;
}) {
  if (field.kind === "photo" && field.photo) {
    const photo = field.photo;
    const images = project.layers.filter((l) => l.kind === "image");
    const missing =
      photo.pictureId && !images.some((l) => l.id === photo.pictureId);
    return (
      <InspectorSection title={t("Image sampling")} defaultOpen>
        <OptionField
          label={t("Tone source")}
          value={photo.pictureId}
          options={{
            "": t("Choose an image"),
            ...(missing && { [photo.pictureId]: t("Image deleted") }),
            ...Object.fromEntries(images.map((l) => [l.id, localizedName(l)])),
          }}
          onChange={(pictureId) => change({ photo: { ...photo, pictureId } })}
        />
        {!images.length && (
          <p className="control-hint">
            {t("Add an image layer to sample its tones.")}
          </p>
        )}
        <OptionField
          label={t("Sample channel")}
          value={photo.channel}
          onChange={(channel) =>
            change({
              photo: { ...photo, channel: channel as PhotoSettings["channel"] },
            })
          }
          options={{
            luma: t("Luminance"),
            red: t("Red"),
            green: t("Green"),
            blue: t("Blue"),
          }}
        />
        <NumericParameter
          label={t("Contrast")}
          value={photo.contrast}
          min={0}
          max={4}
          step={0.05}
          onChange={(contrast) => change({ photo: { ...photo, contrast } })}
        />
      </InspectorSection>
    );
  }
  if (!field.line || field.kind !== "line") return null;
  const line = field.line;
  const unit = Math.min(project.width, project.height);
  return (
    <InspectorSection title={t("Line geometry")} defaultOpen>
      <OptionField
        label={t("Control target")}
        value={line.target}
        onChange={(v) =>
          change({ line: { ...line, target: v as "size" | "rotation" } })
        }
        options={{ size: t("Dot size"), rotation: t("Pattern rotation") }}
      />
      {line.target === "rotation" && (
        <NumericParameter
          label={t("Rotation at line")}
          value={line.rotation}
          min={-180}
          max={180}
          suffix="°"
          onChange={(rotation) => change({ line: { ...line, rotation } })}
        />
      )}
      <NumericParameter
        label={t("Influence radius")}
        value={field.scale * unit}
        min={1}
        max={3 * unit}
        suffix="px"
        onChange={(v) => change({ scale: v / unit })}
      />
      <OptionField
        label={t("Affected side")}
        value={line.side ?? "both"}
        options={{
          both: t("Both sides"),
          left: t("Left of line"),
          right: t("Right of line"),
        }}
        onChange={(side) =>
          change({ line: { ...line, side: side as LineSettings["side"] } })
        }
      />
      <Label className="check-row">
        <span>{t("Infinite extension")}</span>
        <Checkbox
          checked={line.infinite ?? false}
          onCheckedChange={(v) =>
            change({ line: { ...line, infinite: v === true } })
          }
        />
      </Label>
      <p className="control-hint">
        {t(
          "Drag across the artwork to draw. Move either endpoint, or drag the side handle to adjust the falloff.",
        )}
      </p>
      <CoordinateParameter
        label={t("Start")}
        value={{ x: field.x * project.width, y: field.y * project.height }}
        min={0}
        max={{ x: project.width, y: project.height }}
        unit="px"
        onChange={(axis, value) =>
          change({
            [axis]: value / (axis === "x" ? project.width : project.height),
          })
        }
      />
      <CoordinateParameter
        label={t("End")}
        value={{ x: line.endX * project.width, y: line.endY * project.height }}
        min={0}
        max={{ x: project.width, y: project.height }}
        unit="px"
        onChange={(axis, value) =>
          change({
            line:
              axis === "x"
                ? { ...line, endX: value / project.width }
                : { ...line, endY: value / project.height },
          })
        }
      />
    </InspectorSection>
  );
}

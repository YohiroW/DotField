import { localizedName, t } from "@/i18n";
import type { Field, PhotoSettings, Project } from "@/model";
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
      <section>
        <div className="property-heading">{t("Image sampling")}</div>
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
      </section>
    );
  }
  if (!field.line || field.kind !== "line") return null;
  const line = field.line;
  const unit = Math.min(project.width, project.height);
  return (
    <section>
      <div className="property-heading">{t("Line controller")}</div>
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
      <p className="control-hint">
        {t(
          "Drag across the artwork to draw. Move either endpoint, or drag the side handle to adjust the falloff.",
        )}
      </p>
      <div className="line-coordinates">
        <NumericParameter
          label={t("Start X")}
          value={field.x * project.width}
          min={0}
          max={project.width}
          suffix="px"
          onChange={(x) => change({ x: x / project.width })}
        />
        <NumericParameter
          label={t("Start Y")}
          value={field.y * project.height}
          min={0}
          max={project.height}
          suffix="px"
          onChange={(y) => change({ y: y / project.height })}
        />
        <NumericParameter
          label={t("End X")}
          value={line.endX * project.width}
          min={0}
          max={project.width}
          suffix="px"
          onChange={(x) =>
            change({ line: { ...line, endX: x / project.width } })
          }
        />
        <NumericParameter
          label={t("End Y")}
          value={line.endY * project.height}
          min={0}
          max={project.height}
          suffix="px"
          onChange={(y) =>
            change({ line: { ...line, endY: y / project.height } })
          }
        />
      </div>
    </section>
  );
}

import { ControllerInspector } from "./controller-inspector";
import { useContext } from "react";
import { t } from "@/i18n";
import { clamp } from "@/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  EditContext,
  fieldIcons,
  NumericParameter,
  OptionField,
  ToolButton,
} from "./controls";
import {
  type Field,
  type FieldKind,
  type Layer,
  type Project,
  dotLayer,
  field,
  uid,
  labels,
} from "@/model";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Crosshair,
  Shuffle,
  Trash2,
} from "lucide-react";

export function FieldInspector({
  active,
  project,
  activeField,
  setField,
  setFieldId,
  reorderField,
  apply,
}: {
  active: Layer;
  project: Project;
  activeField: Field;
  setField: (patch: Partial<Field>) => void;
  setFieldId: (id: string | null) => void;
  reorderField: (id: string, delta: number) => void;
  apply: (edit: (draft: Project) => void) => void;
}) {
  const { begin, end } = useContext(EditContext);
  return (
    <>
      <ControllerInspector
        field={activeField}
        project={project}
        change={setField}
      />
      <section>
        <div className="property-heading">
          <span>
            {fieldIcons[activeField.kind]} {t(labels[activeField.kind])}
          </span>
          <div className="inline-actions">
            <ToolButton
              title={t("Duplicate field")}
              disabled={active.fields.length >= 8}
              onClick={() => {
                const f = { ...activeField, id: uid() };
                apply((p) => dotLayer(p, active.id).fields.push(f));
                setFieldId(f.id);
              }}
            >
              <Copy size={14} />
            </ToolButton>
            <ToolButton
              title={t("Delete field")}
              onClick={() => {
                apply((p) => {
                  const l = dotLayer(p, active.id);
                  l.fields = l.fields.filter((f) => f.id !== activeField.id);
                });
                setFieldId(null);
              }}
            >
              <Trash2 size={14} />
            </ToolButton>
          </div>
        </div>
        <OptionField
          label={t("Type")}
          value={activeField.kind}
          onChange={(v) => {
            const defaults = field(v as FieldKind);
            if (defaults.photo)
              defaults.photo.pictureId =
                project.layers.find((l) => l.kind === "image")?.id ?? "";
            setField({
              kind: defaults.kind,
              line: defaults.line,
              photo: defaults.photo,
              scale: Math.max(0.05, activeField.scale),
              ...(defaults.line && {
                x: defaults.x,
                y: defaults.y,
                scale: defaults.scale,
              }),
            });
          }}
          options={Object.fromEntries(
            Object.entries(labels).map(([key, value]) => [key, t(value)]),
          )}
        />
        {activeField.line?.target !== "rotation" && (
          <OptionField
            label={t("Field blend")}
            value={activeField.blend}
            onChange={(v) => setField({ blend: v as Field["blend"] })}
            options={{
              replace: t("Replace"),
              add: t("Add"),
              multiply: t("Multiply"),
              max: t("Maximum"),
              min: t("Minimum"),
            }}
          />
        )}
        <NumericParameter
          label={t("Strength")}
          percent
          value={activeField.strength}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => setField({ strength: v })}
        />
        <Label className="check-row">
          <span>{t("Invert")}</span>
          <Checkbox
            checked={activeField.invert}
            onCheckedChange={(checked) =>
              setField({ invert: checked === true })
            }
          />
        </Label>
        <div className="field-reorder">
          <Button
            variant="outline"
            disabled={active.fields.at(-1)?.id === activeField.id}
            onClick={() => reorderField(activeField.id, 1)}
          >
            <ArrowUp size={13} />
            {t("Move up")}
          </Button>
          <Button
            variant="outline"
            disabled={active.fields[0]?.id === activeField.id}
            onClick={() => reorderField(activeField.id, -1)}
          >
            <ArrowDown size={13} />
            {t("Move down")}
          </Button>
        </div>
      </section>
      {!(["uniform", "photo", "line"] as FieldKind[]).includes(
        activeField.kind,
      ) && (
        <section>
          <div className="property-heading">
            <span>{t("Distribution")}</span>
            <Crosshair size={14} />
          </div>
          <NumericParameter
            label={t("Center X")}
            value={activeField.x}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) => setField({ x: v })}
          />
          <NumericParameter
            label={t("Center Y")}
            value={activeField.y}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) => setField({ y: v })}
          />
          <NumericParameter
            label={t("Scale")}
            value={activeField.scale}
            min={0.05}
            max={3}
            step={0.01}
            onChange={(v) => setField({ scale: v })}
          />
          {["linear", "waves"].includes(activeField.kind) && (
            <NumericParameter
              label={t("Direction")}
              value={activeField.angle}
              min={-180}
              max={180}
              suffix="°"
              onChange={(v) => setField({ angle: v })}
            />
          )}
          {["waves", "rings"].includes(activeField.kind) && (
            <>
              <NumericParameter
                label={t("Frequency")}
                value={activeField.frequency}
                min={0.1}
                max={12}
                step={0.1}
                onChange={(v) => setField({ frequency: v })}
              />
              <NumericParameter
                label={t("Phase")}
                value={activeField.phase}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => setField({ phase: v })}
              />
            </>
          )}
          {activeField.kind === "noise" && (
            <>
              <NumericParameter
                label={t("Detail")}
                value={activeField.detail}
                min={1}
                max={6}
                onChange={(v) => setField({ detail: v })}
              />
              <Label className="select-row">
                <span>{t("Seed")}</span>
                <Input
                  aria-label={t("Noise seed")}
                  type="number"
                  min={0}
                  max={2147483647}
                  value={activeField.seed}
                  onFocus={begin}
                  onBlur={end}
                  onChange={(e) =>
                    setField({
                      seed: Math.round(clamp(+e.target.value, 0, 2147483647)),
                    })
                  }
                />
              </Label>
              <Button
                variant="outline"
                className="mt-3 w-full whitespace-normal"
                onClick={() =>
                  setField({
                    seed:
                      crypto.getRandomValues(new Uint32Array(1))[0] %
                      2147483648,
                  })
                }
              >
                <Shuffle size={14} />
                {t("New seed")}
              </Button>
            </>
          )}
        </section>
      )}
    </>
  );
}

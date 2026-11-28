import { useLayoutEffect, useRef, useState } from "react";
import { t, useLocale } from "@/i18n";
import { presets, type Project } from "@/model";
import { ArrowLeft, ChevronRight, Download, X } from "lucide-react";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { EditorNotice, type Notice } from "./notice";
import { Label } from "@/components/ui/label";
import { ToolButton } from "./controls";
import { PresetPreview } from "./previews";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
export default function ArtworkDialog({
  modal,
  onClose,
  restoreFocus,
  onPreset,
  exportFile,
  project,
  count,
  busy,
  invalidGeometry,
  notice,
  pngScale,
  setPngScale,
}: {
  modal: "presets" | "export";
  onClose: () => void;
  restoreFocus: () => void;
  onPreset: (i: number) => void;
  exportFile: (format: "png" | "svg") => void;
  project: Project;
  count: number;
  busy: boolean;
  invalidGeometry: boolean;
  notice: Notice | null;
  pngScale: number;
  setPngScale: (scale: number) => void;
}) {
  const locale = useLocale();
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const selectedCard = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (previewIndex !== null) backButton.current?.focus();
    else selectedCard.current?.focus();
  }, [previewIndex]);
  const canPng = (scale: number) =>
    project.width * scale <= 8192 &&
    project.height * scale <= 8192 &&
    project.width * project.height * scale * scale <= 16000000;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        aria-label={modal === "presets" ? t("Presets") : t("Export")}
        aria-labelledby={undefined}
        aria-describedby={undefined}
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
        className={
          "modal " +
          (modal === "presets" && previewIndex === null ? "preset-modal" : "")
        }
      >
        <div className="modal-heading">
          <div className="flex items-center gap-2">
            {previewIndex !== null && (
              <Button
                ref={backButton}
                variant="ghost"
                size="icon"
                aria-label={t("Back to presets")}
                title={t("Back to presets")}
                onClick={() => setPreviewIndex(null)}
              >
                <ArrowLeft size={17} />
              </Button>
            )}
            <DialogTitle>
              {modal === "presets"
                ? previewIndex === null
                  ? t("Choose a preset")
                  : t(presets[previewIndex])
                : t("Export artwork")}
            </DialogTitle>
          </div>
          <ToolButton
            title={t("Close dialog")}
            onClick={() => onClose()}
            disabled={busy}
          >
            <X size={18} />
          </ToolButton>
        </div>
        {modal === "presets" ? (
          <>
            <p className="modal-description">
              {t(
                "Applying a preset replaces this composition. You can undo this change.",
              )}
            </p>
            {previewIndex !== null && (
              <>
                <div className="preset-detail">
                  <PresetPreview index={previewIndex} width={600} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={onClose}>
                    {t("Cancel")}
                  </Button>
                  <Button onClick={() => onPreset(previewIndex)}>
                    {t("Apply preset")}
                  </Button>
                </div>
              </>
            )}
            <div className="preset-grid" hidden={previewIndex !== null}>
              {presets.map((name, i) => (
                <Button
                  variant="ghost"
                  size="content"
                  className="preset-card"
                  key={name}
                  aria-label={t("Preview {name}", { name: t(name) })}
                  onClick={(event) => {
                    selectedCard.current = event.currentTarget;
                    setPreviewIndex(i);
                  }}
                >
                  <PresetPreview index={i} />
                  <div>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <strong>{t(name)}</strong>
                    <ChevronRight size={14} aria-hidden="true" />
                  </div>
                </Button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="export-info">
              <div>
                <span>{t("Canvas size")}</span>
                <strong>
                  {project.width} × {project.height}
                </strong>
              </div>
              <div>
                <span>{t("Pattern cells")}</span>
                <strong>{count.toLocaleString(locale)}</strong>
              </div>
            </div>
            <Button
              variant="ghost"
              size="content"
              className="export-option"
              onClick={() => void exportFile("svg")}
              disabled={busy || invalidGeometry}
            >
              <span className="file-type">SVG</span>
              <div>
                <strong>{t("Editable vector")}</strong>
                <p>
                  {project.layers.some(
                    (l) => l.kind === "image" && l.visible && l.exportEnabled,
                  )
                    ? t(
                        "Images are embedded in full color. Dots remain vectors.",
                      )
                    : project.layers.some(
                          (l) =>
                            l.visible &&
                            l.kind === "dots" &&
                            l.shape === "custom" &&
                            project.assets.find((a) => a.id === l.assetId)
                              ?.kind === "png",
                        )
                      ? t(
                          "PNG pattern cells stay embedded images; they are not converted to vectors.",
                        )
                      : t("Preserves vector shapes, layers and transparency.")}
                </p>
              </div>
              <Download size={18} />
            </Button>
            <div className="png-settings">
              <Label>{t("PNG scale")}</Label>
              <ToggleGroup
                type="single"
                aria-label={t("PNG scale")}
                value={String(pngScale)}
                onValueChange={(scale) => {
                  if (scale) setPngScale(Number(scale));
                }}
              >
                {[1, 2, 4].map((s) => (
                  <ToggleGroupItem
                    value={String(s)}
                    key={s}
                    disabled={!canPng(s)}
                    title={
                      !canPng(s)
                        ? t("Exceeds 8,192 pixels per side or 16 megapixels")
                        : undefined
                    }
                  >
                    {s}×
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <small>{t("Up to 8,192 px per side and 16 megapixels")}</small>
            </div>
            <Button
              variant="ghost"
              size="content"
              className="export-option"
              onClick={() => void exportFile("png")}
              disabled={busy || invalidGeometry || !canPng(pngScale)}
            >
              <span className="file-type">PNG</span>
              <div>
                <strong>{t("High-resolution image")}</strong>
                <p>
                  {project.width * pngScale} × {project.height * pngScale} ·{" "}
                  {project.transparent
                    ? t("Transparent background")
                    : t("Includes background color")}
                </p>
              </div>
              <Download size={18} />
            </Button>
            {busy && (
              <p className="export-progress">{t("Preparing your file…")}</p>
            )}
            <p className="modal-footnote">
              {t(
                "Files are generated locally. SVG blending may look different in other editors.",
              )}
            </p>
          </>
        )}
        {notice && <EditorNotice notice={notice} className="dialog-notice" />}
      </DialogContent>
    </Dialog>
  );
}

import { useState, type PointerEvent } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { t } from "@/i18n";
import { clamp } from "@/engine";
import type { Project, PictureLayer, Asset } from "@/model";

export function SourceComparison({
  source,
  asset,
  project,
  scale,
}: {
  source: PictureLayer;
  asset: Asset;
  project: Project;
  scale: number;
}) {
  const [split, setSplit] = useState(50);
  function move(e: PointerEvent<HTMLElement>) {
    const rect = e.currentTarget.parentElement!.getBoundingClientRect();
    setSplit(clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100));
  }
  return (
    <div className="source-comparison">
      <div
        className={"source-pane " + (project.transparent ? "checker" : "")}
        style={{
          backgroundColor: project.transparent ? undefined : project.background,
          clipPath: `inset(0 ${100 - split}% 0 0)`,
        }}
      >
        <img
          src={asset.data}
          alt=""
          draggable={false}
          style={{
            left: source.x * scale,
            top: source.y * scale,
            width: asset.width * source.scaleX * scale,
            height: asset.height * source.scaleY * scale,
            transform: `translate(-50%, -50%) rotate(${source.rotation}deg)`,
          }}
        />
      </div>
      {split > 18 && <span className="source-caption">{t("Source")}</span>}
      {split < 82 && <span className="result-caption">{t("Artwork")}</span>}
      <div
        className="compare-divider"
        style={{ left: split + "%" }}
        role="slider"
        tabIndex={0}
        aria-label={t("Comparison divider")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 1;
          if (e.key === "Home") setSplit(0);
          else if (e.key === "End") setSplit(100);
          else if (e.key === "ArrowLeft")
            setSplit((v) => clamp(v - step, 0, 100));
          else if (e.key === "ArrowRight")
            setSplit((v) => clamp(v + step, 0, 100));
          else return;
          e.preventDefault();
        }}
      >
        <ChevronsLeftRight size={22} />
      </div>
    </div>
  );
}

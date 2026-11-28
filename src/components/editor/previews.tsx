import { useEffect, useRef } from "react";
import { t } from "@/i18n";
import { preset, type Asset } from "@/model";
import { generate } from "@/engine";
import { prepareProjectPhotoSamplers } from "@/photo-sampling";
import { paint } from "@/render";
import { assetBox, assetImage } from "@/assets";
export function PresetPreview({
  index,
  width = 300,
}: {
  index: number;
  width?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    const p = preset(index),
      c = document.createElement("canvas");
    async function draw() {
      const photos = await prepareProjectPhotoSamplers(p, new Map());
      if (!alive) return;
      await paint(
        c,
        p,
        generate(p, photos),
        width,
        Math.round((width * p.height) / p.width),
      );
      if (alive && ref.current) {
        ref.current.width = c.width;
        ref.current.height = c.height;
        ref.current.getContext("2d")!.drawImage(c, 0, 0);
      }
    }
    void draw();
    return () => {
      alive = false;
    };
  }, [index, width]);
  return <canvas ref={ref} />;
}

export function AssetPreview({
  asset,
  color,
}: {
  asset: Asset;
  color: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    assetImage(asset, color)
      .then((im) => {
        if (!live || !ref.current) return;
        const b = assetBox(asset),
          c = ref.current;
        c.width = 160;
        c.height = 112;
        const ctx = c.getContext("2d")!,
          ratio = Math.min(140 / b.w, 92 / b.h),
          w = b.w * ratio,
          h = b.h * ratio;
        ctx.clearRect(0, 0, 160, 112);
        ctx.drawImage(
          im,
          b.x,
          b.y,
          b.w,
          b.h,
          (160 - w) / 2,
          (112 - h) / 2,
          w,
          h,
        );
        if (asset.kind === "png") {
          ctx.globalCompositeOperation = "source-in";
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 160, 112);
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [asset, color]);
  return (
    <div className="asset-preview checker">
      <canvas ref={ref} aria-label={t("Current pattern cell")} />
      <span>
        {asset.kind.toUpperCase()} · {Math.round(assetBox(asset).w)} ×{" "}
        {Math.round(assetBox(asset).h)}
      </span>
    </div>
  );
}

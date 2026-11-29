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

export function AssetThumbnail({
  asset,
  color,
  label,
}: {
  asset: Asset;
  color: string;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { x, y, w: width, h: height } = assetBox(asset);
  useEffect(() => {
    let live = true;
    assetImage(asset, color)
      .then((im) => {
        if (!live || !ref.current) return;
        const c = ref.current;
        c.width = 160;
        c.height = 112;
        const ctx = c.getContext("2d")!,
          ratio = Math.min(140 / width, 92 / height),
          w = width * ratio,
          h = height * ratio;
        ctx.clearRect(0, 0, 160, 112);
        ctx.drawImage(
          im,
          x,
          y,
          width,
          height,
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
  }, [
    asset.data,
    asset.kind,
    asset.width,
    asset.height,
    x,
    y,
    width,
    height,
    color,
  ]);
  return (
    <canvas
      ref={ref}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={label ? undefined : "checker"}
    />
  );
}

export function AssetPreview({
  asset,
  color,
}: {
  asset: Asset;
  color: string;
}) {
  return (
    <div className="asset-preview checker">
      <AssetThumbnail
        asset={asset}
        color={color}
        label={t("Current pattern cell")}
      />
      <span>
        {asset.kind.toUpperCase()} · {Math.round(assetBox(asset).w)} ×{" "}
        {Math.round(assetBox(asset).h)}
      </span>
    </div>
  );
}

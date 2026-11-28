import { useEffect, useRef, useState } from "react";
import type { Layer, Project } from "@/model";
import { generate, estimate, type Geometry } from "@/engine";
import { preparePhotoSamplers, type PixelCache } from "@/photo-sampling";

export function useArtworkGeometry(project: Project) {
  const cache = useRef(new Map<string, Geometry>());
  const pixels = useRef<PixelCache>(new Map());
  const [result, setResult] = useState<{
    project?: Project;
    geometry: Geometry[];
    error: string;
  }>({ geometry: [], error: "" });
  useEffect(() => {
    let cancelled = false;
    async function build() {
      if (estimate(project) > 50000)
        throw Error(
          "Over 50,000 candidate cells. Increase spacing or hide some layers.",
        );
      const layers = project.layers.filter(
        (l): l is Layer => l.kind === "dots" && l.visible,
      );
      const fields = layers.flatMap((l) =>
        l.fields.filter((f) => f.enabled && f.kind === "photo"),
      );
      const photos = await preparePhotoSamplers(
        project,
        fields,
        pixels.current,
      );
      if (cancelled) return;
      const nextCache = new Map<string, Geometry>();
      const geometry: Geometry[] = [];
      for (const l of layers) {
        // Photo geometry also depends on the linked source's data and placement.
        const imageDriven = l.fields.some(
          (f) => f.enabled && f.kind === "photo",
        );
        const key = JSON.stringify([
          project.width,
          project.height,
          l.grid,
          l.spacing,
          l.angle,
          l.offsetX,
          l.offsetY,
          l.min,
          l.max,
          l.gamma,
          l.fields,
          l.jitter,
        ]);
        const prior = imageDriven ? undefined : cache.current.get(key);
        const g = prior
          ? { layer: l, points: prior.points }
          : generate({ ...project, layers: [l] }, photos)[0];
        if (!imageDriven) nextCache.set(key, g);
        geometry.push(g);
      }
      cache.current = nextCache;
      setResult({ project, geometry, error: "" });
    }
    build().catch((e) => {
      if (!cancelled) setResult({ project, geometry: [], error: e.message });
    });
    return () => {
      cancelled = true;
    };
  }, [project]);
  return { ...result, pending: result.project !== project };
}

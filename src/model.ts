export type FieldKind =
  | "uniform"
  | "linear"
  | "radial"
  | "waves"
  | "rings"
  | "noise"
  | "line"
  | "photo";
export type Blend = "replace" | "add" | "multiply" | "max" | "min";
export interface LineSettings {
  endX: number;
  endY: number;
  target: "size" | "rotation";
  rotation: number;
}
export interface PhotoSettings {
  pictureId: string;
  channel: "luma" | "red" | "green" | "blue";
  contrast: number;
}
export interface Field {
  line?: LineSettings;
  photo?: PhotoSettings;
  id: string;
  kind: FieldKind;
  enabled: boolean;
  strength: number;
  blend: Blend;
  invert: boolean;
  angle: number;
  x: number;
  y: number;
  scale: number;
  frequency: number;
  phase: number;
  seed: number;
  detail: number;
}
export interface Asset {
  id: string;
  name: string;
  kind: "svg" | "png";
  data: string;
  width: number;
  height: number;
  purpose?: "picture";
  crop?: { x: number; y: number; w: number; h: number };
}
export interface Jitter {
  enabled: boolean;
  position: number;
  rotation: number;
  size: number;
  seed: number;
}
export const defaultJitter = (): Jitter => ({
  enabled: false,
  position: 0,
  rotation: 45,
  size: 0,
  seed: 618,
});
export interface Layer {
  customName?: boolean;
  attachment?: {
    pictureId: string;
    offsetX?: number;
    offsetY?: number;
    mode: "inside" | "halo";
    spread: number;
    feather: number;
  };
  kind: "dots";
  id: string;
  name: string;
  visible: boolean;
  color: string;
  opacity: number;
  blend: "normal" | "multiply" | "screen";
  shape: "circle" | "square" | "diamond" | "custom";
  assetId?: string;
  grid: "square" | "hex";
  spacing: number;
  angle: number;
  offsetX: number;
  offsetY: number;
  min: number;
  max: number;
  rotation: number;
  gamma: number;
  jitter: Jitter;
  fields: Field[];
}
export interface PictureLayer {
  customName?: boolean;
  kind: "image";
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  blend: "normal" | "multiply" | "screen";
  assetId: string;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  locked: boolean;
  exportEnabled: boolean;
}
export type ProjectLayer = Layer | PictureLayer;
export function dotLayer(p: Project, id: string): Layer {
  const l = p.layers.find((l) => l.id === id);
  if (!l || l.kind === "image") throw Error("Halftone layer not found");
  return l;
}
export function pictureLayer(asset: Asset, p: Project): PictureLayer {
  return {
    kind: "image",
    id: uid(),
    name: asset.name,
    customName: true,
    visible: true,
    opacity: 1,
    blend: "normal",
    assetId: asset.id,
    x: p.width / 2,
    y: p.height / 2,
    scaleX: Math.min(p.width / asset.width, p.height / asset.height),
    scaleY: Math.min(p.width / asset.width, p.height / asset.height),
    rotation: 0,
    locked: false,
    exportEnabled: true,
  };
}
export function fitPicture(
  l: PictureLayer,
  asset: Asset,
  p: Project,
  cover = false,
): Partial<PictureLayer> {
  const angle = (l.rotation * Math.PI) / 180,
    c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  const aspect = l.scaleY / l.scaleX;
  const height = asset.height * aspect;
  const scale = cover
    ? Math.max(
        (p.width * c + p.height * s) / asset.width,
        (p.width * s + p.height * c) / height,
      )
    : Math.min(
        p.width / (asset.width * c + height * s),
        p.height / (asset.width * s + height * c),
      );
  return {
    x: p.width / 2,
    y: p.height / 2,
    scaleX: scale,
    scaleY: scale * aspect,
  };
}
export interface Project {
  customName?: boolean;
  version: 1;
  generator: "1";
  name: string;
  width: number;
  height: number;
  background: string;
  transparent: boolean;
  layers: ProjectLayer[];
  assets: Asset[];
}
export const uid = () => crypto.randomUUID();
export const labels: Record<FieldKind, string> = {
  uniform: "Uniform",
  linear: "Linear gradient",
  radial: "Radial gradient",
  waves: "Waves",
  rings: "Rings",
  noise: "Noise",
  line: "Line controller",
  photo: "Photo tone",
};
export function field(kind: FieldKind = "radial"): Field {
  return {
    id: uid(),
    kind,
    enabled: true,
    strength: 1,
    blend: "replace",
    invert: false,
    angle: 0,
    x: kind === "line" ? 0.25 : 0.5,
    y: 0.5,
    scale: kind === "line" ? 0.18 : 0.7,
    ...(kind === "line" && {
      line: { endX: 0.75, endY: 0.5, target: "size" as const, rotation: 90 },
    }),
    ...(kind === "photo" && {
      photo: { pictureId: "", channel: "luma" as const, contrast: 1 },
    }),
    frequency: 3,
    phase: 0,
    seed: 618,
    detail: 3,
  };
}
// Fixed sRGB equivalents of the Claude+ paper, ink and chart colors for project files.
const printColors = {
  paper: "#faf9f5",
  sand: "#ded8c4",
  graphite: "#262624",
  terracotta: "#c96442",
  sienna: "#b05730",
  violet: "#9c87f5",
  lavender: "#dbd3f0",
  plum: "#2f2b48",
};

export function layer(): Layer {
  return {
    id: uid(),
    name: "Halftone layer",
    kind: "dots",
    visible: true,
    color: printColors.terracotta,
    opacity: 1,
    blend: "normal",
    shape: "circle",
    grid: "square",
    spacing: 22,
    angle: 0,
    offsetX: 0,
    offsetY: 0,
    min: 0,
    max: 22,
    rotation: 0,
    gamma: 1,
    jitter: defaultJitter(),
    fields: [field()],
  };
}
export function photoHalftoneLayer(source: PictureLayer): Layer {
  const tone = field("photo");
  tone.photo!.pictureId = source.id;
  return {
    ...layer(),
    name: "Halftone / " + source.name,
    color: printColors.graphite,
    fields: [tone],
  };
}

export function blank(): Project & { layers: Layer[] } {
  return {
    version: 1,
    generator: "1",
    name: "Untitled",
    width: 1200,
    height: 1200,
    background: printColors.paper,
    transparent: false,
    layers: [{ ...layer(), color: printColors.graphite }],
    assets: [],
  };
}
export const presets = [
  "Two-tone tide",
  "Gradient dots",
  "Radial bloom",
  "Noise cloud",
  "Ripple study",
  "Crossed grids",
  "Star study",
];
export function preset(index = 0): Project & { layers: Layer[] } {
  const p = blank();
  p.name = presets[index];
  const a = p.layers[0] as Layer;
  if (index === 0) {
    a.color = printColors.terracotta;
    a.fields = [
      { ...field("rings"), x: 0.32, y: 0.55, frequency: 2.1, scale: 1.2 },
      { ...field("noise"), blend: "multiply", strength: 0.38 },
    ];
    a.spacing = 20;
    a.max = 24;
    const b = layer();
    b.name = "Graphite / Ripples";
    b.color = printColors.graphite;
    b.blend = "multiply";
    b.angle = 30;
    b.spacing = 23;
    b.max = 23;
    b.fields = [
      { ...field("rings"), x: 0.7, y: 0.45, frequency: 1.6, scale: 1.2 },
    ];
    a.name = "Terracotta / Ripples";
    p.layers.push(b);
  }
  if (index === 1) {
    a.fields = [{ ...field("linear"), angle: 135 }];
    a.angle = 15;
  }
  if (index === 2) {
    a.fields = [field("radial")];
    a.grid = "hex";
    p.background = printColors.graphite;
    a.color = printColors.violet;
  }
  if (index === 3) {
    a.fields = [{ ...field("noise"), scale: 0.42, detail: 4 }];
    p.background = printColors.lavender;
    a.color = printColors.plum;
    a.max = 27;
  }
  if (index === 4) {
    a.color = printColors.sienna;
    a.fields = [{ ...field("waves"), angle: 35, frequency: 3 }];
    a.shape = "diamond";
    a.max = 25;
  }
  if (index === 5) {
    p.background = printColors.sand;
    a.color = printColors.terracotta;
    a.fields = [{ ...field("uniform"), strength: 0.65 }];
    a.spacing = 20;
    a.max = 19;
    const b = structuredClone(a);
    b.id = uid();
    b.name = "Graphite / Rotation";
    b.color = printColors.graphite;
    b.angle = 12;
    b.blend = "multiply";
    b.fields[0].id = uid();
    p.layers.push(b);
  }
  if (index === 6) {
    p.background = printColors.plum;
    a.color = printColors.paper;
    const id = uid();
    p.assets.push({
      id,
      name: "four-point-star.svg",
      kind: "svg",
      width: 100,
      height: 100,
      data: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="currentColor" d="M50 0Q56 44 100 50Q56 56 50 100Q44 56 0 50Q44 44 50 0Z"/></svg>',
    });
    a.shape = "custom";
    a.assetId = id;
    a.spacing = 32;
    a.max = 40;
    a.fields = [{ ...field("noise"), scale: 0.5 }];
  }
  return p;
}

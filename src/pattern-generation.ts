import { clamp, estimate, MAX_CANDIDATE_CELLS, seeded } from "./engine";
import { field, layer, type Project, type Layer } from "./model";

export const patternNames = [
  "Offset rings",
  "Diagonal waves",
  "Folded squares",
  "Spiral",
] as const;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function generatePattern(
  project: Project,
  seed: number,
  previous?: string,
): Layer {
  const random = seeded(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const pick = <T>(values: readonly T[]) =>
    values[Math.floor(random() * values.length)];
  const name = pick(patternNames.filter((item) => item !== previous));
  const paper = luminance(project.transparent ? "#ffffff" : project.background);
  const inks = [
    "#242923",
    "#94432f",
    "#245b85",
    "#3b6656",
    "#faf4dc",
    "#f6b884",
    "#a9dcdd",
    "#ffffff",
    "#101010",
  ];
  const ink = pick(
    inks.filter((color) => {
      const light = luminance(color);
      return (
        (Math.max(paper, light) + 0.05) / (Math.min(paper, light) + 0.05) >= 3
      );
    }),
  );
  const shortSide = Math.min(project.width, project.height);
  const dots = layer();
  dots.name = name;
  dots.color = ink;
  dots.grid = pick(["square", "hex"] as const);
  dots.spacing = Math.round(clamp(shortSide / between(27, 54), 4, 120));
  dots.angle = Math.round(between(-28, 28));
  let diameterRatio = between(0.75, 1);
  if (name === "Spiral") {
    dots.grid = "spiral";
    dots.spiral = {
      turns: Math.round(between(3, 9) * 2) / 2,
      radius: Math.round(between(34, 48)) / 100,
      followTangent: true,
    };
    dots.shape = pick(["square", "diamond", "circle"] as const);
    dots.fields = [field("uniform")];
    diameterRatio = between(0.5, 0.84);
  } else if (name === "Folded squares") {
    dots.grid = "square";
    dots.shape = "square";
    const fold = field("line");
    fold.x = 0.2;
    fold.y = between(0.15, 0.85);
    fold.scale = between(0.12, 0.36);
    Object.assign(fold.line!, {
      endX: 0.8,
      endY: 1 - fold.y,
      rotation: pick([-130, -100, 100, 130]),
      target: "rotation",
      infinite: true,
    });
    dots.fields = [field("uniform"), fold];
    diameterRatio = between(0.72, 0.87);
  } else {
    const tone = field(name === "Offset rings" ? "rings" : "waves");
    tone.x = between(0.12, 0.8);
    tone.y = between(0.12, 0.8);
    tone.angle = pick([-1, 1]) * Math.round(between(22, 68));
    tone.frequency = between(2, 5);
    tone.scale = 1;
    tone.phase = random();
    dots.gamma = between(1.5, 2.7);
    dots.fields = [tone];
  }

  // Budget against the entire composition. Keep dot-to-spacing proportions as
  // density decreases. The caller checks the final candidate before committing.
  const available = MAX_CANDIDATE_CELLS - estimate(project);
  for (;;) {
    dots.max = Math.max(1, Math.round(dots.spacing * diameterRatio));
    const count = estimate({ ...project, layers: [dots] });
    if (count <= available || dots.spacing >= 120) break;
    dots.spacing = Math.min(120, Math.ceil(dots.spacing * 1.4));
  }
  return dots;
}

export function rollRandomLayer(
  project: Project,
  previous: Layer | undefined,
  seed: number,
): Layer {
  if (!previous && project.layers.length >= 8)
    throw Error("A project can contain up to 8 layers.");
  const base = previous
    ? {
        ...project,
        layers: project.layers.filter((layer) => layer.id !== previous.id),
      }
    : project;
  const result = generatePattern(base, seed, previous?.name);
  result.randomLayer = true;
  if (previous) {
    result.id = previous.id;
    result.opacity = previous.opacity;
    result.blend = previous.blend;
    if (previous.attachment) result.attachment = previous.attachment;
    if (previous.customName) {
      result.name = previous.name;
      result.customName = true;
    }
  }
  if (
    estimate({ ...base, layers: [...base.layers, result] }) >
    MAX_CANDIDATE_CELLS
  ) {
    throw Error(
      "Over 50,000 candidate cells. Increase spacing or hide some layers.",
    );
  }
  return result;
}

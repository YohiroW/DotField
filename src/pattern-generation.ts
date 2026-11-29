import { clamp, estimate, MAX_CANDIDATE_CELLS, seeded } from "./engine";
import { layer, type PatternSequence, type Project, type Layer } from "./model";
import { recipes, patternNames, type Draw } from "./pattern-recipes";
export { patternNames } from "./pattern-recipes";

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
  sequence?: PatternSequence,
): Layer {
  const random = seeded(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const pick = <T>(values: readonly T[]) =>
    values[Math.floor(random() * values.length)];
  const used =
    sequence && sequence.families.length < patternNames.length
      ? sequence.families
      : [];
  const lastFamily = sequence?.families.at(-1) ?? previous;
  const name = pick(
    patternNames.filter((item) => item !== lastFamily && !used.includes(item)),
  );
  const recipe = recipes[name];
  const draw: Draw = { range: between, pick };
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
    "#563889",
    "#9a273d",
    "#11656c",
    "#2852a9",
    "#dfceff",
    "#bce887",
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
  const recentMarks = sequence?.marks ?? [];
  const marks = recipe.marks.filter((shape) => !recentMarks.includes(shape));
  const stamps = project.assets.filter(
    (asset) =>
      asset.purpose !== "picture" && !recentMarks.includes("asset:" + asset.id),
  );
  const dots = layer();
  dots.name = name;
  dots.color = ink;
  dots.grid = pick(["square", "hex"] as const);
  dots.angle = Math.round(between(-48, 48));
  dots.rotation = pick([0, 0, dots.angle, 45, 90]);
  dots.shape = pick(marks);
  if (stamps.length && random() < 0.2) {
    dots.shape = "custom";
    dots.assetId = pick(stamps).id;
  }
  Object.assign(dots, recipe.compose(draw, project));
  dots.spacing = Math.round(
    clamp(shortSide / between(...recipe.density), 4, 120),
  );
  const diameterRatio = between(...recipe.diameter);

  // Budget against the entire composition. Keep dot-to-spacing proportions as
  // density decreases. The caller checks the final candidate before committing.
  const available = MAX_CANDIDATE_CELLS - estimate(project);
  for (;;) {
    dots.max = clamp(Math.round(dots.spacing * diameterRatio), 1, 160);
    const count = estimate({ ...project, layers: [dots] });
    if (count <= available || dots.spacing >= 120) break;
    dots.spacing = Math.min(120, Math.ceil(dots.spacing * 1.4));
  }
  return dots;
}

function markId(layer: Layer) {
  return layer.shape === "custom" ? "asset:" + layer.assetId : layer.shape;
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
  const sequence = previous?.randomSequence ?? {
    families: [],
    marks: previous ? [markId(previous)] : [],
  };
  const result = generatePattern(base, seed, previous?.name, sequence);
  result.randomSequence = {
    families: [
      ...(sequence.families.length < patternNames.length
        ? sequence.families
        : []),
      result.name,
    ],
    marks: [...sequence.marks.slice(-2), markId(result)],
  };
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

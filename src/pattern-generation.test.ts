import { expect, it } from "vitest";
import { blank, defaultSpiral, field, type Layer } from "./model";
import { estimate, generate } from "./engine";
import { patternNames, rollRandomLayer } from "./pattern-generation";
import { shapeNames } from "./shapes";
import { validateProject } from "./storage";

it("each shuffle generates all editable families within the project budget", async () => {
  const seen = new Set<string>();
  for (const [width, height] of [
    [1200, 1200],
    [4096, 64],
    [64, 4096],
  ]) {
    const p = blank();
    Object.assign(p, { width, height });
    const original = structuredClone(p);
    let previous: Layer | undefined;
    const cycle = new Set<string>();
    for (let seed = 0; seed < patternNames.length; seed++) {
      const candidate = rollRandomLayer(p, previous, seed);
      expect(cycle.has(candidate.name)).toBe(false);
      cycle.add(candidate.name);
      seen.add(candidate.name);
      const composition = { ...p, layers: [...p.layers, candidate] };
      const geometry = generate(composition).at(-1)!;
      expect(geometry.points.length).toBeGreaterThan(0);
      expect(estimate(composition)).toBeLessThanOrEqual(50000);
      await expect(
        validateProject(JSON.parse(JSON.stringify(composition))),
      ).resolves.toEqual(composition);
      const replay = rollRandomLayer(p, previous, seed);
      expect(replay.color).toBe(candidate.color);
      expect(replay.name).toBe(candidate.name);
      expect(generate({ ...p, layers: [replay] })[0].points).toEqual(
        geometry.points,
      );
      previous = candidate;
    }
    expect(p).toEqual(original);
  }
  expect(seen).toEqual(new Set(patternNames));
});

it("shuffles compositions without replacement, varies marks, and remembers the sequence after a rename or reload", async () => {
  const p = blank();
  const seen = new Set<string>();
  let previous: Layer | undefined;
  const recent: string[] = [];
  for (let cycle = 0; cycle < 10; cycle++) {
    const families = new Set<string>();
    for (let i = 0; i < patternNames.length; i++) {
      const seed = cycle * patternNames.length + i;
      const next = rollRandomLayer(p, previous, seed);
      const family = next.randomSequence!.families.at(-1)!;
      expect(family).not.toBe(previous?.randomSequence?.families.at(-1));
      expect(recent.slice(-3)).not.toContain(next.shape);
      seen.add(next.shape);
      recent.push(next.shape);
      families.add(family);
      if (i === 4) {
        next.name = "My print";
        next.customName = true;
        const reopened = await validateProject(
          JSON.parse(JSON.stringify({ ...p, layers: [next] })),
        );
        const restored = reopened.layers[0] as Layer;
        expect(rollRandomLayer(p, restored, seed + 1).randomSequence).toEqual(
          rollRandomLayer(p, next, seed + 1).randomSequence,
        );
        previous = restored;
      } else previous = next;
    }
    expect(families).toEqual(new Set(patternNames));
  }
  expect(seen).toEqual(
    new Set(Object.keys(shapeNames).filter((s) => s !== "custom")),
  );
});

it("uses imported marks without treating a picture as a stamp or adding more assets", () => {
  const p = blank();
  const stamp = {
    id: "ink",
    kind: "svg" as const,
    name: "Ink",
    width: 16,
    height: 16,
    data: '<svg viewBox="0 0 16 16"><rect width="16" height="16"/></svg>',
  };
  p.assets = [
    stamp,
    { ...stamp, id: "photo", purpose: "picture", kind: "png" },
  ];
  let previous: Layer | undefined;
  let uses = 0;
  for (let seed = 0; seed < 100; seed++) {
    const next = rollRandomLayer(p, previous, seed);
    if (next.shape === "custom") {
      expect(next.assetId).toBe(stamp.id);
      expect(previous?.randomSequence?.marks).not.toContain("asset:ink");
      uses++;
    }
    previous = next;
  }
  expect(uses).toBeGreaterThan(0);
  expect(p.assets).toHaveLength(2);
});

it.each(["concentric", "sunflower"] as const)(
  "budgets and places every %s site within its configured disk",
  (grid) => {
    const p = blank();
    p.width = 900;
    p.height = 500;
    const l = p.layers[0];
    Object.assign(l, {
      grid,
      radialRadius: 0.4,
      spacing: 20,
      offsetX: 10,
      offsetY: -20,
      fields: [field("uniform")],
    });
    const points = generate(p)[0].points;
    expect(points.length).toBe(estimate(p));
    expect(points[0]).toMatchObject({ x: 460, y: 230 });
    const radii = points.map((pt) => Math.hypot(pt.x - 460, pt.y - 230));
    expect(Math.max(...radii)).toBeCloseTo(200);
    expect(new Set(radii.map((r) => r.toFixed(4))).size).toBe(
      grid === "concentric" ? 11 : points.length,
    );
    l.angle = 90;
    const rotated = generate(p)[0].points;
    points.forEach((pt, i) => {
      expect(rotated[i].x).toBeCloseTo(460 - (pt.y - 230));
      expect(rotated[i].y).toBeCloseTo(230 + (pt.x - 460));
    });
  },
);

it("places spiral points at equal arc intervals and rotates stamps along the tangent", () => {
  const p = blank();
  p.width = 800;
  p.height = 420;
  const l = p.layers[0];
  Object.assign(l, {
    grid: "spiral",
    spiral: defaultSpiral(),
    offsetX: 14,
    offsetY: -6,
    spacing: 12,
    angle: 30,
    fields: [field("uniform")],
  });
  const points = generate(p)[0].points;
  expect(estimate(p)).toBe(points.length);
  const cx = p.width / 2 + l.offsetX,
    cy = p.height / 2 + l.offsetY;
  const end = 2 * Math.PI * l.spiral!.turns;
  const pitch = (p.height * l.spiral!.radius) / end;
  const arc = (theta: number) =>
    (pitch * (theta * Math.hypot(1, theta) + Math.asinh(theta))) / 2;
  const step = arc(end) / (points.length - 1);
  points.forEach((point, i) => {
    const theta = Math.hypot(point.x - cx, point.y - cy) / pitch;
    expect(arc(theta)).toBeCloseTo(i * step, 5);
    expect(point.rotation).toBeCloseTo(
      l.angle + ((theta + Math.atan(theta)) * 180) / Math.PI,
      5,
    );
  });
  const last = points.at(-1)!;
  const controller = field("point");
  controller.x = last.x / p.width;
  controller.y = last.y / p.height;
  controller.strength = 0.5;
  Object.assign(controller.point!, { target: "rotation", rotation: 45 });
  l.fields.push(controller);
  const adjusted = generate(p)[0].points.at(-1)!;
  const delta = ((((45 - last.rotation) % 360) + 540) % 360) - 180;
  expect(adjusted.rotation).toBeCloseTo(last.rotation + delta / 2);
  l.fields.pop();

  l.spiral!.followTangent = false;
  expect(generate(p)[0].points).toEqual(
    points.map((p) => ({ ...p, rotation: 0 })),
  );
});

it("rejects malformed spiral data and keeps older square-grid geometry", async () => {
  const p = blank();
  const geometry = generate(p);
  expect(generate(await validateProject(p))).toEqual(geometry);
  p.layers[0].grid = "spiral";
  await expect(validateProject(p)).rejects.toThrow("Spiral settings");
  p.layers[0].spiral = { ...defaultSpiral(), turns: 0 };
  await expect(validateProject(p)).rejects.toThrow("Spiral settings");
});

it("rejects ambiguous random-layer markers on import and leaves unmarked projects alone", async () => {
  const project = blank();
  const first = rollRandomLayer(project, undefined, 14);
  project.layers.push(first);
  await expect(validateProject(project)).resolves.toEqual(project);
  project.layers[0].randomLayer = true;
  await expect(validateProject(project)).rejects.toThrow(
    "Invalid random layer",
  );
});

it("checks the budget before committing a roll, excluding the layer it replaces", () => {
  const project = blank();
  project.width = project.height = 4096;
  project.layers[0].spacing = 4;
  expect(() => rollRandomLayer(project, undefined, 12)).toThrow("50,000");
  const current = project.layers[0];
  Object.assign(current, {
    randomLayer: true,
    blend: "multiply",
    opacity: 0.7,
  });
  const next = rollRandomLayer(project, current, 12);
  expect(next).toMatchObject({
    id: current.id,
    randomLayer: true,
    opacity: 0.7,
    blend: "multiply",
  });
  expect(estimate({ ...project, layers: [next] })).toBeLessThanOrEqual(50000);
});

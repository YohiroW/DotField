import { expect, it } from "vitest";
import { blank, defaultSpiral, field } from "./model";
import { estimate, generate } from "./engine";
import {
  generatePattern,
  patternNames,
  rollRandomLayer,
} from "./pattern-generation";
import { validateProject } from "./storage";

it("generates all four editable recipes deterministically within the project budget", async () => {
  const seen = new Set<string>();
  for (const [width, height] of [
    [1200, 1200],
    [4096, 64],
    [64, 4096],
  ]) {
    const p = blank();
    Object.assign(p, { width, height });
    const original = structuredClone(p);
    for (let seed = 0; seed < 12; seed++) {
      const candidate = generatePattern(p, seed);
      seen.add(candidate.name);
      const composition = { ...p, layers: [...p.layers, candidate] };
      const geometry = generate(composition).at(-1)!;
      expect(geometry.points.length).toBeGreaterThan(0);
      expect(estimate(composition)).toBeLessThanOrEqual(50000);
      await expect(
        validateProject(JSON.parse(JSON.stringify(composition))),
      ).resolves.toEqual(composition);
      const replay = generatePattern(p, seed);
      expect(replay.color).toBe(candidate.color);
      expect(replay.name).toBe(candidate.name);
      expect(generate({ ...p, layers: [replay] })[0].points).toEqual(
        geometry.points,
      );
      expect(generatePattern(p, seed, candidate.name).name).not.toBe(
        candidate.name,
      );
    }
    expect(p).toEqual(original);
  }
  expect(seen).toEqual(new Set(patternNames));
});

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

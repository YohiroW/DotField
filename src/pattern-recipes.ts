import {
  defaultJitter,
  field,
  type Field,
  type Layer,
  type Project,
} from "./model";
import type { BuiltinShape } from "./shapes";

type Range = readonly [number, number];
export interface Draw {
  range: (min: number, max: number) => number;
  pick: <T>(choices: readonly T[]) => T;
}
interface Recipe {
  marks: readonly BuiltinShape[];
  // Cells across the canvas's short side and diameter relative to spacing.
  density: Range;
  diameter: Range;
  compose: (
    draw: Draw,
    canvas: Pick<Project, "width" | "height">,
  ) => Partial<Layer>;
}

function tone(kind: Field["kind"], settings: Partial<Field> = {}): Field {
  return { ...field(kind), ...settings };
}
function bands(kind: "rings" | "waves", { range }: Draw) {
  return tone(kind, {
    x: range(0.1, 0.9),
    y: range(0.1, 0.9),
    angle: range(-80, 80),
    frequency: range(1.7, 5.5),
    scale: 1,
    phase: range(0, 1),
  });
}
function rotationFold(
  draw: Draw,
  x: number,
  y: number,
  endX: number,
  endY: number,
) {
  const f = tone("line", { x, y, scale: draw.range(0.12, 0.4) });
  Object.assign(f.line!, {
    target: "rotation",
    rotation: draw.pick([-140, -80, 80, 140]),
    endX,
    endY,
    infinite: true,
  });
  return f;
}
function scatter(draw: Draw, position: number, size: number, rotation: number) {
  return {
    ...defaultJitter(),
    enabled: true,
    position,
    size,
    rotation,
    seed: Math.floor(draw.range(0, 2147483647)),
  };
}

export const recipes = {
  "Offset rings": {
    marks: ["circle", "hexagon", "diamond", "arch", "star", "dash"],
    density: [21, 55],
    diameter: [0.8, 1.22],
    compose: (r) => ({ fields: [bands("rings", r)], gamma: r.range(1.4, 3.2) }),
  },
  "Diagonal waves": {
    marks: ["triangle", "chevron", "dash", "circle", "leaf", "square"],
    density: [16, 48],
    diameter: [0.85, 1.3],
    compose: (r) => ({
      fields: [
        { ...bands("waves", r), angle: r.pick([-1, 1]) * r.range(20, 70) },
      ],
      gamma: r.range(1.4, 3.4),
    }),
  },
  "Ribbon folds": {
    marks: ["square", "dash", "chevron", "leaf", "cross", "triangle"],
    density: [12, 32],
    diameter: [0.82, 1.16],
    compose: (r) => ({
      grid: "square",
      fields: [
        field("uniform"),
        rotationFold(r, 0.2, r.range(0.15, 0.4), 0.8, r.range(0.55, 0.85)),
        rotationFold(r, 0.1, r.range(0.6, 0.95), 0.9, r.range(0.05, 0.35)),
      ],
    }),
  },
  Spiral: {
    marks: [
      "circle",
      "leaf",
      "diamond",
      "crescent",
      "arch",
      "dash",
      "triangle",
    ],
    density: [21, 55],
    diameter: [0.62, 1.05],
    compose: (r) => ({
      grid: "spiral",
      spiral: {
        turns: Math.round(r.range(2, 10) * 2) / 2,
        radius: r.range(0.31, 0.49),
        followTangent: true,
      },
      fields: [field("uniform")],
    }),
  },
  "Orbital tracks": {
    marks: ["dash", "arch", "chevron", "leaf", "triangle", "crescent"],
    density: [10, 32],
    diameter: [0.84, 1.32],
    compose: (r) => ({
      grid: "concentric",
      radialRadius: r.range(0.34, 0.51),
      rotation: r.pick([0, 0, 30, 90]),
      fields: [field("uniform")],
    }),
  },
  "Seed head": {
    marks: ["leaf", "diamond", "triangle", "hexagon", "dash", "crescent"],
    density: [19, 48],
    diameter: [0.85, 1.22],
    compose: (r) => ({
      grid: "sunflower",
      radialRadius: r.range(0.38, 0.51),
      rotation: r.range(-70, 70),
      fields: [
        tone("radial", {
          scale: r.range(0.57, 0.92),
          invert: r.pick([true, false]),
        }),
      ],
    }),
  },
  "Stipple cloud": {
    marks: ["circle", "star", "triangle", "diamond", "hexagon"],
    density: [46, 84],
    diameter: [0.95, 1.42],
    compose: (r) => ({
      gamma: r.range(2, 3.8),
      jitter: scatter(r, r.range(0.48, 0.94), 0.29, 55),
      fields: [
        tone("noise", {
          seed: Math.floor(r.range(0, 1e7)),
          scale: r.range(0.14, 0.45),
          detail: r.pick([2, 3, 4]),
        }),
        tone("radial", {
          x: r.range(0.34, 0.66),
          y: r.range(0.34, 0.66),
          scale: r.range(0.44, 0.76),
          blend: "multiply",
        }),
      ],
    }),
  },
  "Woven lattice": {
    marks: ["cross", "square", "dash", "arch", "chevron", "diamond"],
    density: [23, 58],
    diameter: [0.93, 1.31],
    compose: (r) => {
      const warp = bands("waves", r);
      return {
        grid: "square",
        angle: warp.angle,
        rotation: warp.angle,
        gamma: r.range(1.6, 2.8),
        fields: [
          warp,
          {
            ...field("waves"),
            phase: warp.phase,
            scale: warp.scale,
            angle: warp.angle + 90,
            frequency: r.range(3.5, 7.5),
            blend: "max",
          },
        ],
      };
    },
  },
  "Ripple interference": {
    marks: ["circle", "hexagon", "diamond", "square", "star"],
    density: [36, 68],
    diameter: [1.0, 1.38],
    compose: (r) => {
      const left = bands("rings", r);
      return {
        gamma: r.range(1.5, 3),
        fields: [
          { ...left, x: r.range(0.12, 0.37) },
          tone("rings", {
            x: r.range(0.62, 0.88),
            y: r.range(0.23, 0.77),
            scale: 1,
            frequency: left.frequency * r.range(0.82, 1.24),
            blend: "multiply",
          }),
        ],
      };
    },
  },
  "Petal rosette": {
    marks: ["leaf", "crescent", "star", "circle", "triangle", "arch"],
    density: [26, 60],
    diameter: [0.8, 1.22],
    compose: (r, canvas) => {
      const count = r.pick([3, 4, 5, 6]),
        phase = r.range(0, Math.PI * 2),
        reach = Math.min(canvas.width, canvas.height) * r.range(0.17, 0.26),
        scale = r.range(0.25, 0.37);
      return {
        gamma: r.range(0.8, 1.6),
        fields: Array.from({ length: count }, (_, i) => {
          const a = phase + (Math.PI * 2 * i) / count;
          return tone("radial", {
            x: 0.5 + (reach * Math.cos(a)) / canvas.width,
            y: 0.5 + (reach * Math.sin(a)) / canvas.height,
            scale,
            blend: "max",
          });
        }),
      };
    },
  },
  "Tiled ornaments": {
    marks: ["arch", "crescent", "cross", "chevron", "star", "leaf"],
    density: [8, 16],
    diameter: [0.86, 1.28],
    compose: (r) => ({
      grid: r.pick(["hex", "square"] as const),
      angle: r.pick([0, 0, 30, 45]),
      rotation: r.pick([0, 45, 90, 135]),
      fields: [field("uniform")],
    }),
  },
  "Split screen": {
    marks: ["dash", "triangle", "square", "hexagon", "diamond", "cross"],
    density: [14, 42],
    diameter: [0.83, 1.18],
    compose: (r) => {
      const f = tone("line", {
        x: 0.2,
        y: r.range(0.08, 0.32),
        scale: r.range(1.6, 2.9),
        line: {
          endX: 0.8,
          endY: r.range(0.68, 0.93),
          target: "size",
          diameter: 0,
          rotation: 0,
          infinite: true,
          side: r.pick(["left", "right"]),
        },
      });
      return { fields: [bands("waves", r), f], gamma: r.range(1.5, 2.6) };
    },
  },
} satisfies Record<string, Recipe>;

export const patternNames = Object.keys(recipes) as (keyof typeof recipes)[];

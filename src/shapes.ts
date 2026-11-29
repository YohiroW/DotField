export const shapeNames = {
  circle: "Circle",
  square: "Square",
  diamond: "Diamond",
  triangle: "Triangle",
  hexagon: "Hexagon",
  cross: "Cross",
  star: "Star",
  dash: "Dash",
  arch: "Arch",
  chevron: "Chevron",
  leaf: "Leaf",
  crescent: "Crescent",
  custom: "Custom",
} as const;

export type Shape = keyof typeof shapeNames;
export type BuiltinShape = Exclude<Shape, "custom">;
type Vertex = readonly [number, number];

// A unit cell rotates about its grid point at (0, 0), with its first tip up.
function radialVertices(count: number, innerRadius = 0.5): Vertex[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    const radius = i % 2 === 0 ? 0.5 : innerRadius;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  });
}

function curve(segments: number, vertex: (t: number) => Vertex): Vertex[] {
  return Array.from({ length: segments + 1 }, (_, i) => vertex(i / segments));
}

const arm = 1 / 6;
export const polygons: Record<Exclude<BuiltinShape, "circle">, Vertex[]> = {
  square: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ],
  diamond: [
    [0, -0.5],
    [0.5, 0],
    [0, 0.5],
    [-0.5, 0],
  ],
  triangle: radialVertices(3),
  hexagon: radialVertices(6),
  cross: [
    [-arm, -0.5],
    [arm, -0.5],
    [arm, -arm],
    [0.5, -arm],
    [0.5, arm],
    [arm, arm],
    [arm, 0.5],
    [-arm, 0.5],
    [-arm, arm],
    [-0.5, arm],
    [-0.5, -arm],
    [-arm, -arm],
  ],
  star: radialVertices(10, 0.235),
  dash: [
    [-0.5, -0.125],
    [0.5, -0.125],
    [0.5, 0.125],
    [-0.5, 0.125],
  ],
  chevron: [
    [-0.5, -0.36],
    [0, -0.04],
    [0.5, -0.36],
    [0.5, 0.04],
    [0, 0.4],
    [-0.5, 0.04],
  ],
  arch: [
    ...curve(16, (t) => [
      -0.5 * Math.cos(Math.PI * t),
      0.25 - 0.5 * Math.sin(Math.PI * t),
    ]),
    ...curve(16, (t) => [
      0.29 * Math.cos(Math.PI * t),
      0.25 - 0.29 * Math.sin(Math.PI * t),
    ]),
  ],
  leaf: [
    ...curve(12, (t) => [t - 0.5, -0.25 * Math.sin(Math.PI * t)]),
    ...curve(12, (t) => [0.5 - t, 0.25 * Math.sin(Math.PI * t)]),
  ],
  crescent: [
    ...curve(20, (t) => [
      -0.5 * Math.sin(Math.PI * t),
      -0.5 * Math.cos(Math.PI * t),
    ]),
    ...curve(16, (t) => [
      -0.2 * Math.sin(Math.PI * t),
      0.5 * Math.cos(Math.PI * t),
    ]),
  ],
};

export function polygonPoints(shape: keyof typeof polygons) {
  return polygons[shape]
    .map(([x, y]) => `${+x.toFixed(6)},${+y.toFixed(6)}`)
    .join(" ");
}

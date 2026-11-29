export const shapeNames = {
  circle: "Circle",
  square: "Square",
  diamond: "Diamond",
  triangle: "Triangle",
  hexagon: "Hexagon",
  cross: "Cross",
  star: "Star",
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
};

export function polygonPoints(shape: keyof typeof polygons) {
  return polygons[shape]
    .map(([x, y]) => `${+x.toFixed(6)},${+y.toFixed(6)}`)
    .join(" ");
}

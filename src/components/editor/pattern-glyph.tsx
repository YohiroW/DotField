import { useId } from "react";
import { polygonPoints, type BuiltinShape } from "@/shapes";

export function PatternGlyph({ shape }: { shape: BuiltinShape }) {
  return shape === "circle" ? (
    <circle r={0.5} />
  ) : (
    <polygon points={polygonPoints(shape)} />
  );
}

export function PatternThumbnail({ shape }: { shape: BuiltinShape }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className="pattern-thumb size-full">
      <defs>
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
          <g transform="translate(6 6) scale(8)" fill="var(--ink)">
            <PatternGlyph shape={shape} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

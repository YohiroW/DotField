import { useEffect, useId, useRef, type PointerEvent } from "react";
import { clamp } from "@/engine";
import { t } from "@/i18n";
import type { Field } from "@/model";

type Part = "start" | "end" | "move" | "width" | "draw";
type Point = { x: number; y: number };

export function CanvasController({
  field,
  place,
  width,
  height,
  displayScale,
  change,
  begin,
  end,
  cancel,
}: {
  field: Field;
  place?: (field: Field) => void;
  width: number;
  height: number;
  displayScale: number;
  change: (patch: Partial<Field>) => void;
  begin: () => void;
  end: () => void;
  cancel: () => void;
}) {
  const drag = useRef<{
    part: Part;
    origin: Point;
    field: Field;
    pointerId: number;
  } | null>(null);
  const line = field.kind === "line" ? field.line : undefined;
  const drawing = !!place;
  const overlay = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (drawing) overlay.current?.focus({ preventScroll: true });
  }, [drawing]);
  const sideClipId = useId();
  const a = { x: field.x * width, y: field.y * height };
  const b = line ? { x: line.endX * width, y: line.endY * height } : a;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const normal = length
    ? { x: (a.y - b.y) / length, y: (b.x - a.x) / length }
    : line
      ? { x: 0, y: 1 }
      : { x: a.x > width / 2 ? -1 : 1, y: 0 };
  const unit = Math.min(width, height);
  const radius = field.scale * unit;
  const oneSided =
    length > 0 && (line?.side === "left" || line?.side === "right");
  const sideSign = oneSided && line.side === "left" ? -1 : 1;
  const extension =
    length > 0 && line?.infinite ? Math.hypot(width, height) : 0;
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const widthPoint = {
    x: mid.x + sideSign * radius * normal.x,
    y: mid.y + sideSign * radius * normal.y,
  };
  function position(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / rect.width),
      y: clamp((e.clientY - rect.top) / rect.height),
    };
  }
  function placed(origin: Point, point: Point): Field {
    return line
      ? { ...field, ...origin, line: { ...line, endX: point.x, endY: point.y } }
      : { ...field, ...point };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || drag.current) return;
    const part = drawing
      ? "draw"
      : ((e.target as SVGElement).dataset.part as Part);
    if (!part) return;
    e.stopPropagation();
    e.preventDefault();
    drag.current = { part, field, origin: position(e), pointerId: e.pointerId };
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (drawing) change(placed(drag.current.origin, drag.current.origin));
    else begin();
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const state = drag.current;
    if (!state || e.pointerId !== state.pointerId) return;
    const point = position(e),
      initial = state.field,
      segment = initial.line!;
    const dx = point.x - state.origin.x,
      dy = point.y - state.origin.y;
    switch (state.part) {
      case "draw":
        change(placed(state.origin, point));
        break;
      case "start":
        change(point);
        break;
      case "end":
        change({ line: { ...segment, endX: point.x, endY: point.y } });
        break;
      case "move": {
        const x = clamp(
          dx,
          -Math.min(initial.x, segment.endX),
          1 - Math.max(initial.x, segment.endX),
        );
        const y = clamp(
          dy,
          -Math.min(initial.y, segment.endY),
          1 - Math.max(initial.y, segment.endY),
        );
        change({
          x: initial.x + x,
          y: initial.y + y,
          line: { ...segment, endX: segment.endX + x, endY: segment.endY + y },
        });
        break;
      }
      case "width":
        change({
          scale: clamp(
            Math.abs(
              (point.x * width - mid.x) * normal.x +
                (point.y * height - mid.y) * normal.y,
            ) / unit,
            1 / unit,
            3,
          ),
        });
        break;
    }
  }
  const finish = (abort: boolean) => {
    if (!drag.current) return;
    drag.current = null;
    if (abort) cancel();
    else end();
  };
  const handle = (part: Part, point: Point) => (
    <g key={part}>
      <circle
        data-part={part}
        cx={point.x}
        cy={point.y}
        r={12 / displayScale}
        fill="transparent"
        cursor="grab"
      />
      <circle
        data-part={part}
        cx={point.x}
        cy={point.y}
        r={6 / displayScale}
        className="line-node"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
  return (
    <svg
      className="line-controller"
      ref={overlay}
      style={{ cursor: drawing ? "crosshair" : "default" }}
      tabIndex={-1}
      aria-label={t(line ? "Line controller" : "Point controller")}
      viewBox={`0 0 ${width} ${height}`}
      // Placement can move the compact toolbar under the finger before the
      // browser generates its compatibility click. Pointer events own this gesture.
      onTouchEnd={(e) => e.preventDefault()}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => {
        const state = drag.current;
        if (!state || e.pointerId !== state.pointerId) return;
        if (place) {
          const point = position(e);
          drag.current = null;
          if (
            line &&
            Math.hypot(
              (point.x - state.origin.x) * width,
              (point.y - state.origin.y) * height,
            ) *
              displayScale <
              2
          )
            cancel();
          else place(placed(state.origin, point));
        } else finish(false);
      }}
      onPointerCancel={() => finish(true)}
      onLostPointerCapture={() => finish(true)}
      onKeyDown={(e) => {
        if (place && e.key === "Enter" && !drag.current) {
          e.preventDefault();
          place(field);
        }
        if (e.key === "Escape" && drag.current) {
          e.preventDefault();
          finish(true);
        }
      }}
    >
      {(!drawing || drag.current) && (
        <>
          {line ? (
            <g
              transform={`translate(${a.x} ${a.y}) rotate(${angle})`}
              pointerEvents="none"
            >
              {oneSided && (
                <clipPath id={sideClipId}>
                  <rect
                    x={-extension - radius}
                    y={sideSign < 0 ? -radius : 0}
                    width={length + 2 * (extension + radius)}
                    height={radius}
                  />
                </clipPath>
              )}
              <line
                x1={-extension}
                x2={length + extension}
                stroke="var(--overlay-paper)"
                opacity=".09"
                strokeWidth={2 * radius}
                strokeLinecap="round"
                clipPath={oneSided ? `url(#${sideClipId})` : undefined}
              />
              {extension > 0 && (
                <line
                  x1={-extension}
                  x2={length + extension}
                  className="line-radius"
                  opacity=".65"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </g>
          ) : (
            <circle
              cx={a.x}
              cy={a.y}
              r={radius}
              className="line-radius point-range"
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          )}
          <line
            className="line-track"
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
          <line
            className="line-radius"
            x1={mid.x}
            y1={mid.y}
            x2={widthPoint.x}
            y2={widthPoint.y}
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
          {line && (
            <line
              data-part="move"
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={16 / displayScale}
            />
          )}
          {handle("start", a)}
          {line && handle("end", b)}
          {handle("width", widthPoint)}
        </>
      )}
    </svg>
  );
}

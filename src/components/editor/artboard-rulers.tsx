// Ticks are in document pixels, so labels stay useful as the view zooms or pans.
export function ArtboardRulers({
  width,
  height,
  scale,
}: {
  width: number;
  height: number;
  scale: number;
}) {
  const order = 10 ** Math.floor(Math.log10(65 / scale));
  const major =
    ([1, 2, 5, 10].find((n) => n * order * scale >= 65) ?? 10) * order;
  const ticks = (length: number) =>
    Array.from({ length: Math.floor(length / (major / 5)) + 1 }, (_, i) => {
      const pos = (i * major) / 5;
      return (
        <i
          key={i}
          className={i % 5 === 0 ? "major" : ""}
          style={
            { "--position": (pos / length) * 100 + "%" } as React.CSSProperties
          }
        >
          {i % 5 === 0 && pos < length && <span>{Math.round(pos)}</span>}
        </i>
      );
    });
  return (
    <div className="artboard-rulers" aria-hidden="true">
      <div className="ruler-x">{ticks(width)}</div>
      <div className="ruler-y">{ticks(height)}</div>
    </div>
  );
}

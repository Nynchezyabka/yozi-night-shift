import type { CSSProperties, ReactElement } from 'react';

interface PixelSpriteProps {
  rows: readonly string[];
  palette: Record<string, string>;
  /** Rendered size in CSS pixels for the longest side (width keeps aspect ratio). */
  pixelSize?: number;
  label: string;
  className?: string;
}

/** Renders a character grid as crisp SVG rectangles. Decorative sprites use label as aria-label. */
export function PixelSprite({ rows, palette, pixelSize = 6, label, className }: PixelSpriteProps) {
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  const style: CSSProperties = {
    width: width * pixelSize,
    height: height * pixelSize,
  };

  const cells: ReactElement[] = [];
  rows.forEach((row, y) => {
    row.split('').forEach((char, x) => {
      const fill = palette[char];
      if (!fill) return;
      cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />);
    });
  });

  return (
    <svg
      className={className}
      style={style}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      {cells}
    </svg>
  );
}

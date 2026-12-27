// Painted pixel art (PNG) in public/art. Files are generated in the cover style and keyed to transparency.
// Paths go through BASE_URL so the game works from a sub-path too.

export const ART = {
  rozittaIdle: 'rozitta-idle.png',
  rozittaHappy: 'rozitta-happy.png',
  yoziTishaIdle: 'yozi-tisha-idle.png',
  shipTree: 'ship-tree.png',
} as const;

export function artUrl(file: string): string {
  return `${import.meta.env.BASE_URL}art/${file}`;
}

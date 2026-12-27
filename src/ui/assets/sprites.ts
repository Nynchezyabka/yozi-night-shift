// Fallback pixel grids for creatures that have no painted art yet.
// Rozitta and the starting yozi are painted PNGs (see art.ts); grids remain for future yozi.
// Each character is one pixel; '.' is transparent.

/** Yozi: small round crew creature. T = body (palette-tinted), b = eye, w = eye shine. */
export const YOZI_ROWS: readonly string[] = [
  '....kkkk....',
  '..kkTTTTkk..',
  '.kTTTTTTTTk.',
  '.kTbbTTbbTk.',
  '.kTbwTTbwTk.',
  '.kTTTTTTTTk.',
  '.kTTTkkTTTk.',
  'kkTTTTTTTTkk',
  'kTTTTTTTTTTk',
  '.kkk....kkk.',
];

export const YOZI_PALETTE = (body: string): Record<string, string> => ({
  k: '#1b1024',
  T: body,
  b: '#1b1024',
  w: '#ffffff',
});

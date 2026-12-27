// Original pixel-art grids. Each character is one pixel; '.' is transparent.
// Rozitta follows the reference design (frog archivist, big pixel-picture eyes, witch-hat silhouette)
// re-dressed as a robo-frog officer: navy cap with gold band, warm orange plated body, steel rivets, mint chest lights.
// Drawn by hand for this project; no pixels are copied from the reference repository.

export const ROZITTA_ROWS: readonly string[] = [
  '......kgk.......',
  '.....knnnnk.....',
  '....knnnnnnk....',
  '.k' + 'g'.repeat(12) + 'k.',
  '.k' + 'p'.repeat(12) + 'k.',
  '.' + 'k'.repeat(6) + 'pp' + 'k'.repeat(6) + '.',
  '.kk' + 'www' + 'k' + 'pp' + 'k' + 'www' + 'kk.',
  '.kk' + 'www' + 'k' + 'pp' + 'k' + 'www' + 'kk.',
  '.kk' + 'www' + 'k' + 'pp' + 'k' + 'www' + 'kk.',
  '.' + 'k'.repeat(6) + 'pp' + 'k'.repeat(6) + '.',
  '.k' + 'ppp' + 'k'.repeat(6) + 'ppp' + 'k.',
  '.k' + 'd' + 'p'.repeat(10) + 'd' + 'k.',
  '..k' + 'pp' + 'm'.repeat(6) + 'pp' + 'k..',
  '..k' + 'r' + 'd'.repeat(8) + 'r' + 'k..',
  '.k' + 'p' + 'k' + 'p'.repeat(8) + 'k' + 'p' + 'k.',
  '..' + 'kkkk' + '....' + 'kkkk' + '..',
];

/** Eye interiors (3x3) per mood. Written into rows 6-8 at columns 3-5 and 10-12. */
// Game-only pixel icons (no third-party logos): idle = a warm sparkle, happy = a bright burst.
export const ROZITTA_EYE_PICTURES = {
  idle: ['wcw', 'cgc', 'wcw'],
  happy: ['gcg', 'cgc', 'gcg'],
} as const;

export type RozittaMood = keyof typeof ROZITTA_EYE_PICTURES;

export const ROZITTA_PALETTE: Record<string, string> = {
  k: '#2a1438', // outline
  p: '#f0874a', // warm orange robo-body (tone moved from pink to the reference's warmer frog)
  d: '#c9652f', // shaded plating and seam
  r: '#9fb3d9', // steel rivets
  m: '#7fe8d0', // mint chest lights
  n: '#2b3a6b', // navy officer cap
  g: '#f5c451', // gold band and antenna
  w: '#e8fff8', // eye screen
  c: '#2f9e97', // pixel picture on the screen
};

/** Returns Rozitta's grid with the eye pictures for the given mood painted in. */
export function rozittaGrid(mood: RozittaMood): string[] {
  const picture = ROZITTA_EYE_PICTURES[mood];
  return ROZITTA_ROWS.map((row, y) => {
    const patternRow = y - 6;
    if (patternRow < 0 || patternRow > 2) return row;
    const chars = row.split('');
    const left = picture[patternRow] ?? '';
    const right = picture[patternRow] ?? '';
    for (let i = 0; i < 3; i += 1) {
      chars[3 + i] = left[i] ?? chars[3 + i] ?? '.';
      chars[10 + i] = right[i] ?? chars[10 + i] ?? '.';
    }
    return chars.join('');
  });
}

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

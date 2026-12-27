import { describe, expect, it } from 'vitest';
import { YOZI_PALETTE, YOZI_ROWS } from '../assets/sprites';
import { ART, artUrl } from '../assets/art';

function widths(rows: readonly string[]) {
  return new Set(rows.map((row) => row.length));
}

describe('pixel grids (fallback for creatures without painted art)', () => {
  it('yozi grid is rectangular and uses only palette characters', () => {
    expect(widths(YOZI_ROWS).size).toBe(1);
    const allowed = new Set([...Object.keys(YOZI_PALETTE('#000000')), '.']);
    for (const row of YOZI_ROWS) {
      for (const char of row) expect(allowed.has(char)).toBe(true);
    }
  });
});

describe('painted art paths', () => {
  it('every registered file is a bare PNG name under art/', () => {
    for (const file of Object.values(ART)) {
      expect(file).toMatch(/^[a-z0-9-]+\.png$/);
      expect(artUrl(file)).toContain(`art/${file}`);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { ROZITTA_PALETTE, ROZITTA_ROWS, YOZI_ROWS, rozittaGrid } from '../assets/sprites';

function widths(rows: readonly string[]) {
  return new Set(rows.map((row) => row.length));
}

describe('pixel sprites', () => {
  it('Rozitta grid is rectangular and uses only palette characters', () => {
    expect(widths(ROZITTA_ROWS).size).toBe(1);
    const allowed = new Set([...Object.keys(ROZITTA_PALETTE), '.']);
    for (const row of ROZITTA_ROWS) {
      for (const char of row) expect(allowed.has(char)).toBe(true);
    }
  });

  it('mood changes only the eye area, keeping the grid shape', () => {
    const idle = rozittaGrid('idle');
    const happy = rozittaGrid('happy');
    expect(widths(happy).size).toBe(1);
    expect(happy).toHaveLength(ROZITTA_ROWS.length);
    expect(happy.join('')).not.toBe(idle.join(''));
    // Rows outside the eye band are identical.
    expect(happy[0]).toBe(idle[0]);
    expect(happy[15]).toBe(idle[15]);
  });

  it('yozi grid is rectangular', () => {
    expect(widths(YOZI_ROWS).size).toBe(1);
  });
});

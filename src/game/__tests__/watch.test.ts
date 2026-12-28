import { describe, expect, it } from 'vitest';
import { applyPlayAction } from '../play';
import { createNewPlayerState } from '../state';
import { parseState } from '../persistence';
import { leadRole, refreshPatterns, roleView, windowKeys, dayKeyOf } from '../watch';
import { SCHEMA_VERSION, type PlayerState } from '../types';

// Local noon on December day N, so calendar days do not depend on the machine's time zone.
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

function fresh(): PlayerState {
  return createNewPlayerState({ now: at(19), playerId: 'player-watch' });
}

let counter = 0;
const nextId = () => `w-${(counter += 1)}`;

function press(state: PlayerState, itemId: string, day: number, hour = 12): PlayerState {
  return applyPlayAction(state, { type: 'galley/use', itemId, id: nextId(), now: at(day, hour) }).state;
}

function freshAir(state: PlayerState, day: number): PlayerState {
  return applyPlayAction(state, {
    type: 'rhythm/add',
    id: nextId(),
    draft: { type: 'fresh_air', occurredAt: at(day) },
    now: at(day),
  }).state;
}

function expedition(state: PlayerState, day: number): PlayerState {
  return applyPlayAction(state, { type: 'expedition/land', locationId: 'loc-missing', now: at(day) }).state;
}

describe('5-day watch (03)', () => {
  it('uses a window of five calendar days ending today', () => {
    expect(windowKeys(at(24))).toEqual(['2026-12-24', '2026-12-23', '2026-12-22', '2026-12-21', '2026-12-20']);
    expect(dayKeyOf(at(24, 0))).toBe('2026-12-24');
  });

  it('one event, even repeated, does not open a pattern', () => {
    let state = fresh();
    for (let i = 0; i < 5; i += 1) state = press(state, 'warm_drink', 20, 8 + i);
    expect(state.unlockedRoles).toEqual([]);
    expect(leadRole(state, at(20))).toBeNull();
  });

  it('a pattern steady over three different days opens the role and leads the window', () => {
    let state = fresh();
    state = press(state, 'warm_drink', 20);
    state = press(state, 'warm_drink', 21);
    state = press(state, 'warm_drink', 22);
    expect(state.unlockedRoles).toContain('cook_gardener');
    expect(leadRole(state, at(22))).toBe('cook_gardener');
    expect(roleView(state, at(22)).find((r) => r.key === 'cook_gardener')?.status).toBe('lead');
  });

  it('a quiet window never removes an opened role', () => {
    let state = fresh();
    state = press(state, 'warm_drink', 20);
    state = press(state, 'warm_drink', 21);
    state = press(state, 'warm_drink', 22);
    const later = refreshPatterns(state, at(30));
    expect(later.unlockedRoles).toContain('cook_gardener');
    expect(leadRole(later, at(30))).toBeNull();
    expect(roleView(later, at(30)).find((r) => r.key === 'cook_gardener')?.status).toBe('open');
  });

  it('a skipped day is neutral: the pattern still counts the days that were active', () => {
    let state = fresh();
    state = press(state, 'warm_drink', 20);
    state = press(state, 'warm_drink', 22);
    state = press(state, 'warm_drink', 24);
    expect(state.unlockedRoles).toContain('cook_gardener');
  });

  it('a single expedition day does not open the scout', () => {
    let state = expedition(fresh(), 21);
    expect(state.unlockedRoles).not.toContain('branch_scout');
  });

  it('fresh-air diary records feed the scout on their own days', () => {
    let state = fresh();
    state = freshAir(state, 20);
    state = freshAir(state, 21);
    state = freshAir(state, 22);
    expect(state.unlockedRoles).toContain('branch_scout');
  });

  it('busy days (three kinds of game action) open the gremlin', () => {
    let state = fresh();
    for (const day of [20, 21, 22]) {
      state = press(state, 'warm_drink', day, 9);
      state = press(state, 'quick_snack', day, 10);
      state = applyPlayAction(state, { type: 'recirculation/refill', now: at(day, 11) }).state;
    }
    expect(state.unlockedRoles).toContain('alarm_gremlin');
  });

  it('all three directions can be open at once and none excludes another', () => {
    let state = fresh();
    for (const day of [20, 21, 22]) {
      state = press(state, 'warm_drink', day, 9);
      state = press(state, 'quick_snack', day, 10);
      state = applyPlayAction(state, { type: 'recirculation/refill', now: at(day, 11) }).state;
      state = freshAir(state, day);
    }
    expect(new Set(state.unlockedRoles)).toEqual(new Set(['cook_gardener', 'branch_scout', 'alarm_gremlin']));
    expect(roleView(state, at(22)).every((r) => r.status !== 'quiet')).toBe(true);
  });

  it('game evidence older than keepDays is dropped from the save', () => {
    let state = press(fresh(), 'warm_drink', 1);
    expect(Object.keys(state.gameDays)).toContain('2026-12-01');
    state = refreshPatterns(state, at(24));
    expect(Object.keys(state.gameDays)).not.toContain('2026-12-01');
  });

  it('a v3 save migrates to v4: fixed role removed, pattern fields added', () => {
    const v3 = { ...fresh(), schemaVersion: 3 } as unknown as Record<string, unknown>;
    delete v3.gameDays;
    delete v3.unlockedRoles;
    v3.crew = [{ id: 'y1', name: 'Тиша', speciesKey: 'yozi-base', roleKey: 'science', personalityKey: 'curious', appearance: { paletteKey: 'mint' }, accessories: [], unlockedAt: at(19), journalEntryIds: [] }];
    const migrated = parseState(JSON.stringify(v3));
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.gameDays).toEqual({});
    expect(migrated.unlockedRoles).toEqual([]);
    expect(migrated.crew[0]).not.toHaveProperty('roleKey');
  });
});

import { describe, expect, it } from 'vitest';
import { createNewPlayerState, reduce, sanitizeDisplayName, currentShiftId } from '../state';
import { GAME_CONFIG, SYSTEMS, isSystemAvailable } from '../content/config';
import { SCHEMA_VERSION } from '../types';

const NOW = '2026-12-26T20:00:00.000Z';
const LATER = '2026-12-26T20:05:00.000Z';

function fresh() {
  return createNewPlayerState({ now: NOW, playerId: 'player-test-1' });
}

describe('createNewPlayerState', () => {
  it('starts on the name step with one starting yozi and no progress', () => {
    const state = fresh();
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(state.progress.onboardingStep).toBe('name');
    expect(state.progress.shiftsCompleted).toBe(0);
    expect(state.crew).toHaveLength(1);
    expect(state.crew[0]?.id).toBe('yozi-starter-01');
    expect(state.currentShiftId).toBe('shift-0001');
    expect(state.completedActions).toEqual([]);
  });

  it('contains no survival meters, streaks or punishment fields', () => {
    const serialized = JSON.stringify(fresh()).toLowerCase();
    for (const forbidden of ['hunger', 'thirst', 'fatigue', 'streak', 'calorie', 'weight', 'death', 'decay']) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});

describe('sanitizeDisplayName', () => {
  it('trims, removes control characters and enforces the length limit', () => {
    expect(sanitizeDisplayName('  Лиса  ')).toBe('Лиса');
    expect(sanitizeDisplayName('A\u0007B')).toBe('AB');
    expect(sanitizeDisplayName('x'.repeat(100))).toHaveLength(GAME_CONFIG.maxDisplayNameLength);
  });

  it('treats empty or whitespace-only input as skipped', () => {
    expect(sanitizeDisplayName('   ')).toBeNull();
    expect(sanitizeDisplayName('')).toBeNull();
    expect(sanitizeDisplayName(null)).toBeNull();
  });
});

describe('reduce', () => {
  it('does not mutate the previous state', () => {
    const state = fresh();
    const snapshot = JSON.stringify(state);
    reduce(state, { type: 'onboarding/setName', name: 'Лиса', now: LATER });
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('walks name → meet → done, updating the name', () => {
    let state = fresh();
    state = reduce(state, { type: 'onboarding/setName', name: ' Лиса ', now: LATER });
    expect(state.displayName).toBe('Лиса');
    expect(state.progress.onboardingStep).toBe('meet');
    state = reduce(state, { type: 'onboarding/finish', now: LATER });
    expect(state.progress.onboardingStep).toBe('done');
  });

  it('ignores out-of-order onboarding actions and returns the same reference', () => {
    const state = fresh();
    expect(reduce(state, { type: 'onboarding/finish', now: LATER })).toBe(state);
  });

  it('updates lastSeenAt on a visit without touching progress', () => {
    const state = fresh();
    const next = reduce(state, { type: 'session/visit', now: LATER });
    expect(next.lastSeenAt).toBe(LATER);
    expect(next.progress).toEqual(state.progress);
  });
});

describe('content config', () => {
  it('opens stage-2 systems now and keeps later systems locked', () => {
    const replicator = SYSTEMS.find((s) => s.id === 'replicator');
    const holodeck = SYSTEMS.find((s) => s.id === 'holodeck');
    const excursion = SYSTEMS.find((s) => s.id === 'excursion');
    expect(replicator && isSystemAvailable(replicator)).toBe(true);
    expect(holodeck && isSystemAvailable(holodeck)).toBe(true);
    expect(excursion && isSystemAvailable(excursion)).toBe(false);
  });

  it('starts with zero research progress', () => {
    expect(fresh().progress.researchPoints).toBe(0);
  });

  it('formats shift ids with stable zero padding', () => {
    expect(currentShiftId(0)).toBe('shift-0001');
    expect(currentShiftId(11)).toBe('shift-0012');
  });
});

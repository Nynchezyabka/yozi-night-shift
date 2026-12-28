import { describe, expect, it } from 'vitest';
import { applyCareAction } from '../actions';
import { RADIOGRAMS } from '../content/radiograms';
import { applyRhythmAction, normalizeDraft, RHYTHM_NOTE_MAX_LENGTH, validateDraft, type RhythmDraft } from '../rhythm';
import { createNewPlayerState } from '../state';
import { applyPlayAction } from '../play';
import { parseState, saveState, STORAGE_KEY, type KeyValueStorage } from '../persistence';
import { SCHEMA_VERSION, type PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const SLEEP_START = '2026-12-26T22:00:00.000Z';
const SLEEP_END = '2026-12-27T06:30:00.000Z';
const LATER = '2026-12-27T07:00:00.000Z';

function startState(): PlayerState {
  return createNewPlayerState({ now: NOW, playerId: 'player-test' });
}

const sleepDraft: RhythmDraft = { type: 'sleep', occurredAt: SLEEP_END, startAt: SLEEP_START, endAt: SLEEP_END };
const mealDraft: RhythmDraft = { type: 'meal', occurredAt: NOW, category: 'dish', note: '  суп  ' };

describe('diary: add', () => {
  it('stores several meals in one day as separate records', () => {
    let state = startState();
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 'm1', draft: mealDraft, now: NOW }).state;
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 'm2', draft: { ...mealDraft, category: 'snack' }, now: NOW }).state;
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 'm3', draft: { type: 'meal', occurredAt: NOW }, now: NOW }).state;
    expect(state.rhythmEvents.map((event) => event.id)).toEqual(['m1', 'm2', 'm3']);
    expect(state.rhythmEvents[0]?.note).toBe('суп');
    expect(state.rhythmEvents[1]?.category).toBe('snack');
  });

  it('a closed sleep queues one radiogram, meals and walks do not', () => {
    let state = startState();
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 'm1', draft: mealDraft, now: NOW }).state;
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 'f1', draft: { type: 'fresh_air', occurredAt: NOW }, now: NOW }).state;
    expect(state.radiogramQueue).toEqual([]);
    state = applyRhythmAction(state, { type: 'rhythm/add', id: 's1', draft: sleepDraft, now: NOW }).state;
    expect(state.radiogramQueue).toEqual(['s1']);
  });

  it('a double submit with the same id is stored once', () => {
    const add = { type: 'rhythm/add' as const, id: 's1', draft: sleepDraft, now: NOW };
    const once = applyRhythmAction(startState(), add).state;
    const twice = applyRhythmAction(once, add);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([]);
    expect(once.radiogramQueue).toEqual(['s1']);
  });

  it('a sleep record does not reward or change research and never changes the shift', () => {
    const state = startState();
    const result = applyRhythmAction(state, { type: 'rhythm/add', id: 's1', draft: sleepDraft, now: NOW });
    expect(result.state.progress).toEqual(state.progress);
    expect(result.state.currentShiftId).toBe(state.currentShiftId);
    expect(result.state.completedActions).toEqual(state.completedActions);
  });

  it('a Камбуз press is a diary record, but ending a shift is not', () => {
    let state = startState();
    state = applyCareAction(state, { type: 'galley/use', itemId: 'warm_drink', id: 'g1', now: NOW }).state;
    expect(state.rhythmEvents.map((event) => event.type)).toEqual(['meal']);
    state = applyCareAction(state, { type: 'watch/endShift', shiftId: state.currentShiftId, now: NOW }).state;
    expect(state.rhythmEvents).toHaveLength(1);
    expect(state.radiogramQueue).toEqual([]);
  });
});

describe('sleep by taps (D-098)', () => {
  it('«Иду спать» opens a sleep with no radiogram yet; a second tap does nothing', () => {
    const start = applyRhythmAction(startState(), { type: 'sleep/start', id: 'night-1', now: NOW });
    const state = start.state;
    expect(state.rhythmEvents[0]).toMatchObject({ type: 'sleep', startAt: NOW });
    expect(state.rhythmEvents[0]?.endAt).toBeUndefined();
    expect(state.radiogramQueue).toEqual([]);
    const again = applyRhythmAction(state, { type: 'sleep/start', id: 'night-2', now: LATER });
    expect(again.state).toBe(state);
  });

  it('«Доброе утро» closes the open sleep and queues exactly one radiogram', () => {
    let state = applyRhythmAction(startState(), { type: 'sleep/start', id: 'night-1', now: NOW }).state;
    const wake = applyRhythmAction(state, { type: 'sleep/end', now: SLEEP_END });
    expect(wake.state.rhythmEvents[0]?.endAt).toBe(SLEEP_END);
    expect(wake.state.radiogramQueue).toEqual(['night-1']);
    expect(wake.visuals.some((visual) => visual.kind === 'reaction')).toBe(true);
  });

  it('a second «Доброе утро» without a new sleep is recorded as its own wake-up', () => {
    let state = applyRhythmAction(startState(), { type: 'sleep/start', id: 'night-1', now: NOW }).state;
    state = applyRhythmAction(state, { type: 'sleep/end', now: SLEEP_END }).state;
    const again = applyRhythmAction(state, { type: 'sleep/end', now: LATER });
    expect(again.state.radiogramQueue).toHaveLength(2);
    expect(again.state.rhythmEvents.filter((event) => event.type === 'sleep')).toHaveLength(2);
  });

  it('a morning without an evening tap is still recorded, without blame', () => {
    const result = applyRhythmAction(startState(), { type: 'sleep/end', now: SLEEP_END });
    expect(result.state.rhythmEvents).toHaveLength(1);
    expect(result.state.rhythmEvents[0]).toMatchObject({ type: 'sleep', endAt: SLEEP_END });
    expect(result.state.radiogramQueue).toHaveLength(1);
  });

  it('an open sleep added by hand does not queue a radiogram before the morning', () => {
    const state = applyRhythmAction(startState(), {
      type: 'rhythm/add',
      id: 'manual-open',
      draft: { type: 'sleep', occurredAt: NOW, startAt: NOW },
      now: NOW,
    }).state;
    expect(state.radiogramQueue).toEqual([]);
  });
});

describe('diary: validation', () => {
  it('rejects an invalid time', () => {
    const state = startState();
    const result = applyRhythmAction(state, { type: 'rhythm/add', id: 'x', draft: { type: 'meal', occurredAt: 'not-a-date' }, now: NOW });
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'rhythmInvalidTime' }]);
  });

  it('rejects a sleep range that ends before it starts', () => {
    expect(validateDraft({ ...sleepDraft, startAt: SLEEP_END, endAt: SLEEP_START })).toBe('rhythmInvalidRange');
  });

  it('rejects an overlong note and accepts a normal one', () => {
    expect(validateDraft({ type: 'meal', occurredAt: NOW, note: 'а'.repeat(RHYTHM_NOTE_MAX_LENGTH + 1) })).toBe('rhythmNoteTooLong');
    expect(validateDraft({ type: 'meal', occurredAt: NOW, note: 'а'.repeat(RHYTHM_NOTE_MAX_LENGTH) })).toBeNull();
  });

  it('keeps only fields that belong to the type', () => {
    expect(normalizeDraft({ type: 'meal', occurredAt: NOW, startAt: SLEEP_START, endAt: SLEEP_END })).toEqual({ type: 'meal', occurredAt: NOW });
    expect(normalizeDraft({ type: 'fresh_air', occurredAt: NOW, category: 'dish' })).toEqual({ type: 'fresh_air', occurredAt: NOW });
  });
});

describe('diary: update and delete', () => {
  it('edits a record in place and keeps its creation time', () => {
    let state = applyRhythmAction(startState(), { type: 'rhythm/add', id: 'm1', draft: mealDraft, now: NOW }).state;
    const later = '2026-12-26T22:00:00.000Z';
    const updated = applyRhythmAction(state, { type: 'rhythm/update', id: 'm1', draft: { ...mealDraft, category: 'drink' }, now: later }).state;
    const record = updated.rhythmEvents[0]!;
    expect(record.category).toBe('drink');
    expect(record.createdAt).toBe(NOW);
    expect(record.updatedAt).toBe(later);
    expect(updated.rhythmEvents).toHaveLength(1);
  });

  it('does not allow changing the type of a record', () => {
    const state = applyRhythmAction(startState(), { type: 'rhythm/add', id: 'm1', draft: mealDraft, now: NOW }).state;
    const result = applyRhythmAction(state, { type: 'rhythm/update', id: 'm1', draft: { type: 'fresh_air', occurredAt: NOW }, now: NOW });
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'rhythmTypeLocked' }]);
    expect(result.state.rhythmEvents[0]?.type).toBe('meal');
  });

  it('deleting a sleep record also removes its unread radiogram', () => {
    let state = applyRhythmAction(startState(), { type: 'rhythm/add', id: 's1', draft: sleepDraft, now: NOW }).state;
    state = applyRhythmAction(state, { type: 'rhythm/delete', id: 's1', now: NOW }).state;
    expect(state.rhythmEvents).toEqual([]);
    expect(state.radiogramQueue).toEqual([]);
  });

  it('a missing record gives a notice and changes nothing', () => {
    const state = startState();
    const result = applyRhythmAction(state, { type: 'rhythm/delete', id: 'ghost', now: NOW });
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'rhythmNotFound' }]);
  });
});

describe('morning radiogram', () => {
  it('reading gives the text, journals it once and rewards once per sleep record', () => {
    let state = applyRhythmAction(startState(), { type: 'rhythm/add', id: 's1', draft: sleepDraft, now: NOW }).state;
    const before = state.progress.researchPoints;
    const read = applyRhythmAction(state, { type: 'radiogram/read', now: NOW });
    expect(read.state.radiogramQueue).toEqual([]);
    expect(read.state.journalEntries.filter((entry) => entry.type === 'RADIOGRAM')).toHaveLength(1);
    expect(read.state.progress.researchPoints).toBeGreaterThan(before);
    expect(read.visuals.some((visual) => visual.kind === 'radiogram')).toBe(true);
    expect(read.events).toContain('RADIOGRAM_READ');
  });

  it('reading with an empty queue changes nothing', () => {
    const state = startState();
    const result = applyRhythmAction(state, { type: 'radiogram/read', now: NOW });
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'radiogramNotFound' }]);
  });

  it('the radiogram text is a signal description, never a sleep score', () => {
    const forbidden = /оценк|рейтинг|балл|норм|качеств|плох|хорош|процент/i;
    for (const text of RADIOGRAMS) expect(text).not.toMatch(forbidden);
  });
});

describe('play router and persistence', () => {
  it('routes rhythm and sleep actions through applyPlayAction', () => {
    const result = applyPlayAction(startState(), { type: 'rhythm/add', id: 'm1', draft: mealDraft, now: NOW });
    expect(result.state.rhythmEvents).toHaveLength(1);
    const asleep = applyPlayAction(startState(), { type: 'sleep/start', id: 'n1', now: NOW });
    expect(asleep.state.rhythmEvents[0]?.type).toBe('sleep');
  });

  it('a v2 save migrates to v3 with empty rhythm and radiogram lists', () => {
    const legacy = { ...startState(), schemaVersion: 2 } as unknown as Record<string, unknown>;
    delete legacy.rhythmEvents;
    delete legacy.radiogramQueue;
    const migrated = parseState(JSON.stringify(legacy));
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.rhythmEvents).toEqual([]);
    expect(migrated.radiogramQueue).toEqual([]);
  });

  it('diary records survive a save and load round-trip', () => {
    const state = applyRhythmAction(startState(), { type: 'rhythm/add', id: 's1', draft: sleepDraft, now: NOW }).state;
    const memory = new Map<string, string>();
    const storage: KeyValueStorage = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => void memory.set(key, value),
    };
    expect(saveState(storage, state)).toEqual({ ok: true });
    const loaded = parseState(memory.get(STORAGE_KEY) ?? '');
    expect(loaded.rhythmEvents).toEqual(state.rhythmEvents);
    expect(loaded.radiogramQueue).toEqual(['s1']);
  });
});

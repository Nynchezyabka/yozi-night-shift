import { describe, expect, it } from 'vitest';
import { applyCareAction, type CareContent } from '../actions';
import { REWARDS } from '../content/config';
import { GALLEY_ITEMS } from '../content/galley';
import { createNewPlayerState, reduce } from '../state';
import type { PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const LATER = '2026-12-26T23:30:00.000Z';

function startState(): PlayerState {
  const base = createNewPlayerState({ now: NOW, playerId: 'player-test' });
  return { ...base, progress: { ...base.progress, onboardingStep: 'done' } };
}

const FIRST_ITEM = GALLEY_ITEMS[0]!.id;
const SECOND_ITEM = GALLEY_ITEMS[1]!.id;

function galley(state: PlayerState, itemId: string = FIRST_ITEM, id = `rec-${state.rhythmEvents.length + 1}`, now = NOW) {
  return applyCareAction(state, { type: 'galley/use', itemId, id, now });
}
function refill(state: PlayerState, now = NOW) {
  return applyCareAction(state, { type: 'recirculation/refill', now });
}
function endShift(state: PlayerState, shiftId = state.currentShiftId, now = NOW) {
  return applyCareAction(state, { type: 'watch/endShift', shiftId, now });
}

describe('Камбуз Дерева: each press is a diary record (ред. 4)', () => {
  it('a press writes a meal record with the current time and a reaction', () => {
    const result = galley(startState());
    expect(result.state.rhythmEvents).toHaveLength(1);
    const record = result.state.rhythmEvents[0]!;
    expect(record.type).toBe('meal');
    expect(record.occurredAt).toBe(NOW);
    expect(record.category).toBe(GALLEY_ITEMS[0]!.category);
    expect(result.visuals.some((visual) => visual.kind === 'reaction')).toBe(true);
    expect(result.events).toContain('RHYTHM_EVENT_ADDED');
  });

  it('several presses in a day are several records (no shift lock)', () => {
    let state = startState();
    state = galley(state, FIRST_ITEM, 'a').state;
    state = galley(state, SECOND_ITEM, 'b').state;
    state = galley(state, FIRST_ITEM, 'c', LATER).state;
    expect(state.rhythmEvents.map((event) => event.id)).toEqual(['a', 'b', 'c']);
    expect(state.rhythmEvents[1]?.category).toBe(GALLEY_ITEMS[1]!.category);
  });

  it('the same id twice (double tap) writes once', () => {
    const once = galley(startState(), FIRST_ITEM, 'same').state;
    const twice = galley(once, FIRST_ITEM, 'same');
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([]);
  });

  it('gives no research points: food does not reward progress (D-097)', () => {
    let state = startState();
    for (let i = 0; i < 5; i += 1) state = galley(state, FIRST_ITEM, `x${i}`).state;
    expect(state.progress.researchPoints).toBe(0);
    expect(state.completedActions).toEqual([]);
  });

  it('an unknown item gives a notice and changes nothing', () => {
    const state = startState();
    const result = galley(state, 'item-does-not-exist', 'z');
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'unknownItem' }]);
  });
});

describe('recirculation reward', () => {
  it('is one reward per shift', () => {
    let state = startState();
    for (let i = 0; i < 5; i += 1) state = refill(state).state;
    expect(state.progress.researchPoints).toBe(REWARDS.recirculationRefill.researchPoints);
    expect(state.completedActions).toHaveLength(1);
  });
});

describe('ending the shift', () => {
  it('advances the shift, grants the star card and research, and journals the shift', () => {
    let state = startState();
    state = refill(state).state;
    const result = endShift(state);
    const next = result.state;

    expect(next.progress.shiftsCompleted).toBe(1);
    expect(next.currentShiftId).toBe('shift-0002');
    expect(next.inventory).toContain('star-card-0001');
    expect(next.journalEntries.some((entry) => entry.id === 'journal-shift-0001')).toBe(true);
    expect(next.progress.researchPoints).toBe(REWARDS.recirculationRefill.researchPoints + REWARDS.shiftEnd.researchPoints);
    expect(result.visuals).toContainEqual({ kind: 'shiftEnded', shiftNumber: 1, starCardId: 'star-card-0001' });
  });

  it('ending a shift does not create diary records', () => {
    const result = endShift(startState());
    expect(result.state.rhythmEvents).toEqual([]);
    expect(result.state.radiogramQueue).toEqual([]);
  });

  it('a duplicate tap on "end shift" does not end the next shift', () => {
    const once = endShift(startState()).state;
    const twice = endShift(once, 'shift-0001').state;
    expect(twice).toBe(once);
    expect(twice.progress.shiftsCompleted).toBe(1);
    expect(twice.currentShiftId).toBe('shift-0002');
  });

  it('ignores a stale shift id from another tab', () => {
    const state = startState();
    expect(endShift(state, 'shift-0009').state).toBe(state);
  });
});

describe('no penalties and no decreasing values', () => {
  it('a long gap changes no progress', () => {
    let state = startState();
    state = refill(state).state;
    state = endShift(state).state;
    const afterGap = reduce(state, { type: 'session/visit', now: LATER });
    expect(afterGap.progress).toEqual(state.progress);
    expect(afterGap.inventory).toEqual(state.inventory);
    expect(afterGap.journalEntries).toEqual(state.journalEntries);
  });

  it('research never decreases across mixed actions', () => {
    let state = startState();
    let previous = 0;
    const steps = [
      (s: PlayerState) => galley(s).state,
      (s: PlayerState) => refill(s).state,
      (s: PlayerState) => endShift(s).state,
      (s: PlayerState) => galley(s, SECOND_ITEM, 'late', LATER).state,
      (s: PlayerState) => endShift(s, s.currentShiftId, LATER).state,
    ];
    for (const step of steps) {
      state = step(state);
      expect(state.progress.researchPoints).toBeGreaterThanOrEqual(previous);
      previous = state.progress.researchPoints;
    }
    expect(state.inventory).toEqual(['star-card-0001', 'star-card-0002']);
  });
});

describe('content independence', () => {
  it('the engine works with injected rewards', () => {
    const custom: CareContent = {
      rewards: { ...REWARDS, recirculationRefill: { researchPoints: 5 } },
    };
    const result = applyCareAction(startState(), { type: 'recirculation/refill', now: NOW }, custom);
    expect(result.state.progress.researchPoints).toBe(5);
  });
});

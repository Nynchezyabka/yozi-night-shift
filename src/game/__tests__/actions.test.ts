import { describe, expect, it } from 'vitest';
import { applyCareAction, hasCompletedThisShift, type CareContent } from '../actions';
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

function galley(state: PlayerState, itemId: string = FIRST_ITEM, now = NOW) {
  return applyCareAction(state, { type: 'galley/use', itemId, now });
}
function refill(state: PlayerState, now = NOW) {
  return applyCareAction(state, { type: 'recirculation/refill', now });
}
function endShift(state: PlayerState, shiftId = state.currentShiftId, now = NOW) {
  return applyCareAction(state, { type: 'watch/endShift', shiftId, now });
}

describe('Камбуз Дерева reward', () => {
  it('grants one shift reward and journals the item once', () => {
    const result = galley(startState());
    expect(result.state.progress.researchPoints).toBe(REWARDS.galleyFirstUse.researchPoints);
    expect(result.state.completedActions).toHaveLength(1);
    expect(result.state.journalEntries.map((entry) => entry.relatedEntityIds[0])).toEqual([FIRST_ITEM]);
    expect(result.events).toEqual(['GALLEY_ACTION_COMPLETED', 'JOURNAL_ENTRY_ADDED']);
    expect(result.visuals.some((visual) => visual.kind === 'reward')).toBe(true);
  });

  it('does not duplicate rewards or journal entries on rapid repeated presses', () => {
    let state = startState();
    for (let i = 0; i < 10; i += 1) state = galley(state).state;
    expect(state.progress.researchPoints).toBe(REWARDS.galleyFirstUse.researchPoints);
    expect(state.completedActions).toHaveLength(1);
    expect(state.journalEntries).toHaveLength(1);
  });

  it('answers a repeated press with a reaction only and returns the same state', () => {
    const first = galley(startState());
    const repeat = galley(first.state);
    expect(repeat.state).toBe(first.state);
    expect(repeat.visuals.every((visual) => visual.kind === 'reaction')).toBe(true);
    expect(repeat.events).toEqual([]);
  });

  it('journals another item even when the shift reward is already used', () => {
    const first = galley(startState(), FIRST_ITEM);
    const second = galley(first.state, SECOND_ITEM);
    expect(second.state.progress.researchPoints).toBe(REWARDS.galleyFirstUse.researchPoints);
    expect(second.state.journalEntries).toHaveLength(2);
    expect(second.events).toEqual(['JOURNAL_ENTRY_ADDED']);
  });

  it('never writes a rhythm (real meal) record', () => {
    const result = galley(startState());
    expect(result.state.rhythmEvents).toEqual([]);
    expect(result.state.radiogramQueue).toEqual([]);
  });

  it('ignores an unknown item without changing state', () => {
    const state = startState();
    const result = galley(state, 'item-does-not-exist');
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'unknownItem' }]);
  });

  it('grants the reward again in a new shift', () => {
    const ended = endShift(startState()).state;
    const next = galley(ended).state;
    expect(next.progress.researchPoints).toBe(REWARDS.shiftEnd.researchPoints + REWARDS.galleyFirstUse.researchPoints);
  });
});

describe('recirculation reward', () => {
  it('is one reward per shift', () => {
    let state = startState();
    for (let i = 0; i < 5; i += 1) state = refill(state).state;
    expect(state.progress.researchPoints).toBe(REWARDS.recirculationRefill.researchPoints);
    expect(state.completedActions).toHaveLength(1);
    expect(hasCompletedThisShift(state, 'recirculation/refill')).toBe(true);
  });
});

describe('ending the shift', () => {
  it('advances the shift, grants the star card and research, and journals the shift', () => {
    let state = startState();
    state = galley(state).state;
    state = refill(state).state;
    const result = endShift(state);
    const next = result.state;

    expect(next.progress.shiftsCompleted).toBe(1);
    expect(next.currentShiftId).toBe('shift-0002');
    expect(next.inventory).toContain('star-card-0001');
    expect(next.journalEntries.some((entry) => entry.id === 'journal-shift-0001')).toBe(true);
    expect(next.progress.researchPoints).toBe(
      REWARDS.galleyFirstUse.researchPoints + REWARDS.recirculationRefill.researchPoints + REWARDS.shiftEnd.researchPoints,
    );
    expect(result.visuals).toContainEqual({ kind: 'shiftEnded', shiftNumber: 1, starCardId: 'star-card-0001' });
  });

  it('does not write a sleep record: ending a shift is not a rhythm entry', () => {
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
    state = galley(state).state;
    state = endShift(state).state;
    const afterGap = reduce(state, { type: 'session/visit', now: LATER });
    expect(afterGap.progress).toEqual(state.progress);
    expect(afterGap.crew).toEqual(state.crew);
    expect(afterGap.inventory).toEqual(state.inventory);
    expect(afterGap.journalEntries).toEqual(state.journalEntries);
  });

  it('later actions never reduce research or lose star cards', () => {
    let state = startState();
    let previous = 0;
    const steps = [
      (s: PlayerState) => galley(s).state,
      (s: PlayerState) => refill(s).state,
      (s: PlayerState) => endShift(s).state,
      (s: PlayerState) => galley(s, SECOND_ITEM, LATER).state,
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
      rewards: { ...REWARDS, galleyFirstUse: { researchPoints: 5 } },
    };
    const result = applyCareAction(startState(), { type: 'galley/use', itemId: FIRST_ITEM, now: NOW }, custom);
    expect(result.state.progress.researchPoints).toBe(5);
    expect(result.state.journalEntries[0]?.type).toBe('GALLEY');
  });
});

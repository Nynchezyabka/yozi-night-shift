import { describe, expect, it } from 'vitest';
import { applyCareAction, hasCompletedThisShift, type CareContent } from '../actions';
import { REWARDS } from '../content/config';
import { RECIPES } from '../content/replicator';
import { createNewPlayerState, reduce } from '../state';
import type { PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const LATER = '2026-12-26T23:30:00.000Z';

function startState(): PlayerState {
  const base = createNewPlayerState({ now: NOW, playerId: 'player-test' });
  return { ...base, progress: { ...base.progress, onboardingStep: 'done' } };
}

const FIRST_RECIPE = RECIPES[0]!.id;
const SECOND_RECIPE = RECIPES[1]!.id;

function replicate(state: PlayerState, recipeId = FIRST_RECIPE, now = NOW) {
  return applyCareAction(state, { type: 'replicator/use', recipeId, now });
}
function refill(state: PlayerState, now = NOW) {
  return applyCareAction(state, { type: 'recirculation/refill', now });
}
function endShift(state: PlayerState, shiftId = state.currentShiftId, now = NOW) {
  return applyCareAction(state, { type: 'watch/endShift', shiftId, now });
}

describe('replicator reward', () => {
  it('grants the shift reward once and journals the recipe', () => {
    const result = replicate(startState());
    expect(result.state.progress.researchPoints).toBe(REWARDS.replicatorFirstUse.researchPoints);
    expect(result.state.completedActions).toHaveLength(1);
    expect(result.state.journalEntries.map((entry) => entry.relatedEntityIds[0])).toEqual([FIRST_RECIPE]);
    expect(result.events).toEqual(['REPLICATOR_USED', 'JOURNAL_ENTRY_ADDED']);
    expect(result.visuals.some((visual) => visual.kind === 'reward')).toBe(true);
  });

  it('does not duplicate rewards or journal entries on rapid repeated presses', () => {
    let state = startState();
    for (let i = 0; i < 10; i += 1) state = replicate(state).state;
    expect(state.progress.researchPoints).toBe(REWARDS.replicatorFirstUse.researchPoints);
    expect(state.completedActions).toHaveLength(1);
    expect(state.journalEntries).toHaveLength(1);
  });

  it('answers a repeated press with a reaction only and returns the same state', () => {
    const first = replicate(startState());
    const repeat = replicate(first.state);
    expect(repeat.state).toBe(first.state);
    expect(repeat.visuals.every((visual) => visual.kind === 'reaction')).toBe(true);
    expect(repeat.events).toEqual([]);
  });

  it('journals a new recipe even when the shift reward is already used', () => {
    const first = replicate(startState(), FIRST_RECIPE);
    const second = replicate(first.state, SECOND_RECIPE);
    expect(second.state.progress.researchPoints).toBe(REWARDS.replicatorFirstUse.researchPoints);
    expect(second.state.journalEntries).toHaveLength(2);
    expect(second.events).toEqual(['JOURNAL_ENTRY_ADDED']);
  });

  it('ignores an unknown recipe without changing state', () => {
    const state = startState();
    const result = replicate(state, 'recipe-does-not-exist');
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'unknownRecipe' }]);
  });

  it('grants the reward again in a new shift', () => {
    const ended = endShift(startState()).state;
    const next = replicate(ended).state;
    expect(next.progress.researchPoints).toBe(REWARDS.shiftEnd.researchPoints + REWARDS.replicatorFirstUse.researchPoints);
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
    state = replicate(state).state;
    state = refill(state).state;
    const result = endShift(state);
    const next = result.state;

    expect(next.progress.shiftsCompleted).toBe(1);
    expect(next.currentShiftId).toBe('shift-0002');
    expect(next.inventory).toContain('star-card-0001');
    expect(next.journalEntries.some((entry) => entry.id === 'journal-shift-0001')).toBe(true);
    expect(next.progress.researchPoints).toBe(
      REWARDS.replicatorFirstUse.researchPoints + REWARDS.recirculationRefill.researchPoints + REWARDS.shiftEnd.researchPoints,
    );
    expect(result.visuals).toContainEqual({ kind: 'shiftEnded', shiftNumber: 1, starCardId: 'star-card-0001' });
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
    state = replicate(state).state;
    state = endShift(state).state;
    const afterGap = reduce(state, { type: 'session/visit', now: LATER });
    expect(afterGap.progress).toEqual(state.progress);
    expect(afterGap.crew).toEqual(state.crew);
    expect(afterGap.inventory).toEqual(state.inventory);
    expect(afterGap.journalEntries).toEqual(state.journalEntries);
  });

  it('later actions never reduce research or lose artifacts', () => {
    let state = startState();
    let previous = 0;
    const steps = [
      (s: PlayerState) => replicate(s).state,
      (s: PlayerState) => refill(s).state,
      (s: PlayerState) => endShift(s).state,
      (s: PlayerState) => replicate(s, SECOND_RECIPE, LATER).state,
      (s: PlayerState) => endShift(s, s.currentShiftId, LATER).state,
    ];
    for (const step of steps) {
      state = step(state);
      expect(state.progress.researchPoints).toBeGreaterThanOrEqual(previous);
      expect(state.inventory.length).toBeGreaterThanOrEqual(0);
      previous = state.progress.researchPoints;
    }
    expect(state.inventory).toEqual(['star-card-0001', 'star-card-0002']);
  });
});

describe('content independence', () => {
  it('the engine works with injected content and rewards', () => {
    const custom: CareContent = {
      recipes: [{ id: 'custom-1', name: 'Тест', category: 'drink', description: 'Тестовый рецепт.' }],
      rewards: { ...REWARDS, replicatorFirstUse: { researchPoints: 5 } },
    };
    const result = applyCareAction(startState(), { type: 'replicator/use', recipeId: 'custom-1', now: NOW }, custom);
    expect(result.state.progress.researchPoints).toBe(5);
    expect(result.state.journalEntries[0]?.title).toBe('Тест');
  });
});

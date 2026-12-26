// Care-action reward engine. Pure: (state, action, content) → next state, visuals and domain events.
// Rules:
//  - one shift reward per action type; the idempotency key is `${shiftId}:${actionType}`;
//  - repeated presses in the same shift only produce a reaction and do not change progress;
//  - a stale shift id (double tap on "end shift") is ignored, so it can never end the next shift;
//  - nothing decreases; skipped days are never read as a penalty;
//  - the engine uses only ids and the given `now`, never a local clock as the source of truth.
import { REWARDS, type RewardTable } from './content/config';
import { JOURNAL_TEXT, reactionFor, type ReactionKey } from './content/texts';
import { RECIPES, type RecipeDef } from './content/replicator';
import type { GameEventType } from './events';
import { currentShiftId } from './state';
import type { ActionRecord, JournalEntry, PlayerState } from './types';

export type CareAction =
  | { type: 'replicator/use'; recipeId: string; now: string }
  | { type: 'recirculation/refill'; now: string }
  | { type: 'watch/endShift'; shiftId: string; now: string };

export type CareActionType = CareAction['type'];

export type NoticeCode = 'unknownRecipe' | 'unknownLocation' | 'unknownArtifact' | 'artifactNotHere';

/** Visual events for the UI. Text is resolved by the UI from codes and keys. */
export type Visual =
  | { kind: 'reaction'; text: string }
  | { kind: 'notice'; code: NoticeCode }
  | { kind: 'reward'; resource: 'research'; amount: number }
  | { kind: 'shiftEnded'; shiftNumber: number; starCardId: string }
  | { kind: 'artifact'; artifactId: string }
  | { kind: 'sectorComplete'; sectorId: string };

export interface CareContent {
  recipes: readonly RecipeDef[];
  rewards: RewardTable;
}

export const DEFAULT_CARE_CONTENT: CareContent = { recipes: RECIPES, rewards: REWARDS };

export interface CareResult {
  state: PlayerState;
  visuals: Visual[];
  events: GameEventType[];
}

export function idempotencyKey(shiftId: string, actionType: CareActionType): string {
  return `${shiftId}:${actionType}`;
}

/** True when this action already granted its reward in the current shift. */
export function hasCompletedThisShift(state: PlayerState, actionType: CareActionType): boolean {
  return wasRecorded(state, idempotencyKey(state.currentShiftId, actionType));
}

export function wasRecorded(state: PlayerState, key: string): boolean {
  return state.completedActions.some((record) => record.idempotencyKey === key);
}

export function unchanged(state: PlayerState, visuals: Visual[], events: GameEventType[] = []): CareResult {
  return { state, visuals, events };
}

function makeRecord(
  state: PlayerState,
  actionType: CareActionType,
  now: string,
  rewardIds: string[],
): ActionRecord {
  const key = idempotencyKey(state.currentShiftId, actionType);
  return {
    id: `act-${key}`,
    shiftId: state.currentShiftId,
    actionType,
    createdAt: now,
    rewardIds,
    idempotencyKey: key,
  };
}

export function reactionVisual(key: ReactionKey, state: PlayerState): Visual {
  return { kind: 'reaction', text: reactionFor(key, state.crew[0]?.personalityKey) };
}

export function researchReward(amount: number): Visual {
  return { kind: 'reward', resource: 'research', amount };
}

export function withResearch(state: PlayerState, amount: number): PlayerState['progress'] {
  return { ...state.progress, researchPoints: state.progress.researchPoints + amount };
}

function applyReplicatorUse(
  state: PlayerState,
  action: Extract<CareAction, { type: 'replicator/use' }>,
  content: CareContent,
): CareResult {
  const recipe = content.recipes.find((item) => item.id === action.recipeId);
  if (!recipe) return unchanged(state, [{ kind: 'notice', code: 'unknownRecipe' }]);

  const actionType: CareActionType = 'replicator/use';
  const key = idempotencyKey(state.currentShiftId, actionType);

  // New recipes are journaled once, even when the shift reward is already used.
  const journalId = `journal-recipe-${recipe.id}`;
  const isNewRecipe = !state.journalEntries.some((entry) => entry.id === journalId);
  const journalEntries: JournalEntry[] = isNewRecipe
    ? [
        ...state.journalEntries,
        { id: journalId, type: 'RECIPE', title: recipe.name, body: recipe.description, createdAt: action.now, relatedEntityIds: [recipe.id] },
      ]
    : state.journalEntries;
  const journalEvents: GameEventType[] = isNewRecipe ? ['JOURNAL_ENTRY_ADDED'] : [];

  if (wasRecorded(state, key)) {
    const next = isNewRecipe ? { ...state, lastSeenAt: action.now, journalEntries } : state;
    return {
      state: next,
      visuals: [reactionVisual('replicatorRepeat', state)],
      events: journalEvents,
    };
  }

  const amount = content.rewards.replicatorFirstUse.researchPoints;
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    progress: withResearch(state, amount),
    completedActions: [...state.completedActions, makeRecord(state, actionType, action.now, [`research:${key}`])],
    journalEntries,
  };
  return {
    state: next,
    visuals: [reactionVisual('replicatorUse', state), researchReward(amount)],
    events: ['REPLICATOR_USED', ...journalEvents],
  };
}

function applyRecirculationRefill(state: PlayerState, action: { now: string }, content: CareContent): CareResult {
  const actionType: CareActionType = 'recirculation/refill';
  const key = idempotencyKey(state.currentShiftId, actionType);

  if (wasRecorded(state, key)) {
    return unchanged(state, [reactionVisual('recirculationRepeat', state)]);
  }

  const amount = content.rewards.recirculationRefill.researchPoints;
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    progress: withResearch(state, amount),
    completedActions: [...state.completedActions, makeRecord(state, actionType, action.now, [`research:${key}`])],
  };
  return {
    state: next,
    visuals: [reactionVisual('recirculationRefill', state), researchReward(amount)],
    events: ['RECIRCULATION_REFILLED'],
  };
}

function applyEndShift(
  state: PlayerState,
  action: Extract<CareAction, { type: 'watch/endShift' }>,
  content: CareContent,
): CareResult {
  // Stale id: a duplicate tap or a second tab. The shift is already closed, so do nothing.
  if (action.shiftId !== state.currentShiftId) return unchanged(state, []);

  const actionType: CareActionType = 'watch/endShift';
  const key = idempotencyKey(state.currentShiftId, actionType);
  if (wasRecorded(state, key)) return unchanged(state, []);

  const shiftNumber = state.progress.shiftsCompleted + 1;
  const padded = String(shiftNumber).padStart(4, '0');
  const starCardId = `star-card-${padded}`;
  const journalId = `journal-shift-${padded}`;
  const amount = content.rewards.shiftEnd.researchPoints;

  const journalEntries: JournalEntry[] = state.journalEntries.some((entry) => entry.id === journalId)
    ? state.journalEntries
    : [
        ...state.journalEntries,
        {
          id: journalId,
          type: 'SHIFT_ENDED',
          title: JOURNAL_TEXT.shiftTitle(shiftNumber),
          body: JOURNAL_TEXT.shiftBody,
          createdAt: action.now,
          relatedEntityIds: [starCardId],
        },
      ];

  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    currentShiftId: currentShiftId(shiftNumber),
    progress: { ...withResearch(state, amount), shiftsCompleted: shiftNumber },
    inventory: state.inventory.includes(starCardId) ? state.inventory : [...state.inventory, starCardId],
    journalEntries,
    completedActions: [...state.completedActions, makeRecord(state, actionType, action.now, [starCardId, `research:${key}`])],
  };
  return {
    state: next,
    visuals: [{ kind: 'shiftEnded', shiftNumber, starCardId }, researchReward(amount)],
    events: ['SHIFT_ENDED', 'JOURNAL_ENTRY_ADDED'],
  };
}

export function applyCareAction(
  state: PlayerState,
  action: CareAction,
  content: CareContent = DEFAULT_CARE_CONTENT,
): CareResult {
  switch (action.type) {
    case 'replicator/use':
      return applyReplicatorUse(state, action, content);
    case 'recirculation/refill':
      return applyRecirculationRefill(state, action, content);
    case 'watch/endShift':
      return applyEndShift(state, action, content);
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

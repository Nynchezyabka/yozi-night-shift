// Single entry point for player actions. Routes by action type; each engine owns its own rules.
import { applyCareAction, DEFAULT_CARE_CONTENT, reactionVisual, type CareAction, type CareContent, type CareResult } from './actions';
import {
  applyExplorationAction,
  DEFAULT_EXPLORATION_CONTENT,
  type ExplorationAction,
  type ExplorationContent,
} from './exploration';
import { applyPurchase, type PurchaseAction } from './purchase';
import { applyRhythmAction, type RhythmAction } from './rhythm';
import type { PlayerState } from './types';
import { recordGameEvidence, refreshPatterns } from './watch';

export type PlayAction = CareAction | ExplorationAction | RhythmAction | PurchaseAction;

export interface PlayContent {
  care: CareContent;
  exploration: ExplorationContent;
}

export const DEFAULT_PLAY_CONTENT: PlayContent = {
  care: DEFAULT_CARE_CONTENT,
  exploration: DEFAULT_EXPLORATION_CONTENT,
};

export function applyPlayAction(
  state: PlayerState,
  action: PlayAction,
  content: PlayContent = DEFAULT_PLAY_CONTENT,
): CareResult {
  const result = routeAction(state, action, content);
  // A performed action counts as evidence for the 5-day watch (03), even when its reward was already
  // taken this shift. Rejected actions (notices) and presses during «Пауза дневника» do not count.
  const rejected = result.visuals.some((visual) => visual.kind === 'notice');
  const pausedPress = action.type === 'galley/use' && state.diaryPaused;
  if (rejected || pausedPress) return result;
  return { ...result, state: watchAfter(result.state, action) };
}

/** Game evidence per action kind. Pure diary records (rhythm) feed the watch directly from rhythmEvents. */
function watchAfter(state: PlayerState, action: PlayAction): PlayerState {
  let next = state;
  switch (action.type) {
    case 'galley/use':
      next = recordGameEvidence(next, action.now, { kind: `galley:${action.itemId}`, warmStop: action.itemId === 'warm_drink' });
      break;
    case 'recirculation/refill':
      next = recordGameEvidence(next, action.now, { kind: 'recirculation' });
      break;
    case 'watch/endShift':
      next = recordGameEvidence(next, action.now, { kind: 'shiftEnd' });
      break;
    case 'expedition/land':
    case 'expedition/find':
      next = recordGameEvidence(next, action.now, { kind: 'expedition', expedition: true });
      break;
    case 'radiogram/read':
      next = recordGameEvidence(next, action.now, { kind: 'radiogram' });
      break;
    default:
      break;
  }
  return refreshPatterns(next, action.now);
}

function routeAction(
  state: PlayerState,
  action: PlayAction,
  content: PlayContent,
): CareResult {
  // «Пауза дневника» (D-099): the buttons still react, but nothing new is written.
  if (state.diaryPaused && (action.type === 'sleep/start' || action.type === 'sleep/end' || action.type === 'rhythm/add')) {
    if (action.type === 'rhythm/add') return { state, visuals: [{ kind: 'notice', code: 'diaryPaused' }], events: [] };
    const key = action.type === 'sleep/start' ? 'sleepStart' : 'sleepEnd';
    return { state, visuals: [reactionVisual(key, state)], events: [] };
  }
  switch (action.type) {
    case 'expedition/land':
    case 'expedition/find':
      return applyExplorationAction(state, action, content.exploration);
    case 'galley/use':
    case 'recirculation/refill':
    case 'watch/endShift':
      return applyCareAction(state, action, content.care);
    case 'purchase/buy':
      return applyPurchase(state, action, content.exploration);
    case 'sleep/start':
    case 'sleep/end':
    case 'rhythm/add':
    case 'rhythm/update':
    case 'rhythm/delete':
    case 'radiogram/read':
    case 'diary/setPaused':
      return applyRhythmAction(state, action, content.care);
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

// Single entry point for player actions. Routes by action type; each engine owns its own rules.
import { applyCareAction, DEFAULT_CARE_CONTENT, reactionVisual, type CareAction, type CareContent, type CareResult } from './actions';
import {
  applyExplorationAction,
  DEFAULT_EXPLORATION_CONTENT,
  type ExplorationAction,
  type ExplorationContent,
} from './exploration';
import { applyRhythmAction, type RhythmAction } from './rhythm';
import type { PlayerState } from './types';

export type PlayAction = CareAction | ExplorationAction | RhythmAction;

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

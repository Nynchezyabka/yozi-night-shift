// Pure game-state logic: creation, reducer, validation helpers.
// No React, no storage. Every function returns a new object and never mutates input.
import { GAME_CONFIG } from './content/config';
import { STARTING_YOZI, type YoziTemplate } from './content/yozi';
import { SCHEMA_VERSION, type PlayerState, type YoziState } from './types';
import { refreshPatterns } from './watch';

export type GameAction =
  | { type: 'onboarding/setName'; name: string | null; now: string }
  | { type: 'onboarding/finish'; now: string }
  | { type: 'session/visit'; now: string };

export interface NewPlayerInput {
  now: string;
  playerId: string;
  startingYozi?: YoziTemplate;
  yoziId?: string;
}

/** Trims, strips control characters and enforces the length limit. Empty → null (skipped). */
export function sanitizeDisplayName(raw: string | null): string | null {
  if (raw === null) return null;
  const cleaned = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, GAME_CONFIG.maxDisplayNameLength)
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function currentShiftId(shiftsCompleted: number): string {
  return `shift-${String(shiftsCompleted + 1).padStart(4, '0')}`;
}

export function createNewPlayerState(input: NewPlayerInput): PlayerState {
  const template = input.startingYozi ?? STARTING_YOZI;
  const starter: YoziState = {
    id: input.yoziId ?? 'yozi-starter-01',
    name: template.defaultName,
    speciesKey: template.speciesKey,
    personalityKey: template.personalityKey,
    appearance: { paletteKey: template.paletteKey },
    accessories: [],
    unlockedAt: input.now,
    journalEntryIds: [],
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    playerId: input.playerId,
    displayName: null,
    createdAt: input.now,
    lastSeenAt: input.now,
    currentShiftId: currentShiftId(0),
    progress: { onboardingStep: 'name', shiftsCompleted: 0, researchPoints: 0 },
    unlockedSectors: [],
    unlockedShipFeatures: [],
    crew: [starter],
    inventory: [],
    journalEntries: [],
    rhythmEvents: [],
    radiogramQueue: [],
    gameDays: {},
    unlockedRoles: [],
    diaryPaused: false,
    completedActions: [],
    settings: { reducedMotion: 'system' },
  };
}

/** Pure reducer. Returns the same reference when nothing changed. */
export function reduce(state: PlayerState, action: GameAction): PlayerState {
  switch (action.type) {
    case 'onboarding/setName': {
      if (state.progress.onboardingStep !== 'name') return state;
      return {
        ...state,
        displayName: sanitizeDisplayName(action.name),
        lastSeenAt: action.now,
        progress: { ...state.progress, onboardingStep: 'meet' },
      };
    }
    case 'onboarding/finish': {
      if (state.progress.onboardingStep !== 'meet') return state;
      return { ...state, lastSeenAt: action.now, progress: { ...state.progress, onboardingStep: 'done' } };
    }
    case 'session/visit': {
      // Daily recalculation on every visit: the window moves even without actions.
      return refreshPatterns({ ...state, lastSeenAt: action.now }, action.now);
    }
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

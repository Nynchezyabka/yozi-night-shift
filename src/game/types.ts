// Core domain types. Pure data: no React, no DOM, no storage access.
// Shape follows 07_Техническая_спецификация.md (PlayerState / Yozi / JournalEntry / ActionRecord).

export const SCHEMA_VERSION = 3;

export type SystemId = 'galley' | 'recirculation' | 'watch' | 'excursion' | 'holodeck';

export type ScreenId =
  | 'bridge'
  | 'crew'
  | 'galley'
  | 'recirculation'
  | 'watch'
  | 'holodeck'
  | 'map'
  | 'journal'
  ;

/** Soft specialisations from GDD "Роли йози". Never derived from player habits. */
export type YoziRoleKey = 'science' | 'engineering' | 'pilot';

export type OnboardingStep = 'name' | 'meet' | 'done';

export interface YoziState {
  /** Stable entity ID. Never changes after creation. */
  id: string;
  name: string;
  speciesKey: string;
  roleKey: YoziRoleKey;
  personalityKey: string;
  appearance: { paletteKey: string };
  accessories: string[];
  unlockedAt: string;
  journalEntryIds: string[];
}

export interface JournalEntry {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  relatedEntityIds: string[];
}

/** Idempotency record. A reward is granted only once per idempotencyKey. */
export interface ActionRecord {
  id: string;
  shiftId: string;
  actionType: string;
  createdAt: string;
  rewardIds: string[];
  idempotencyKey: string;
}

/** Voluntary entries of the 'бортовой журнал ритма'. Never derived from game actions. */
export type RhythmEventType = 'sleep' | 'meal' | 'fresh_air';

/** Optional, neutral categories for a meal note. No nutrition content. */
export type MealCategory = 'snack' | 'dish' | 'drink';

export interface RhythmEvent {
  id: string;
  type: RhythmEventType;
  /** When the event is attached to the calendar. Required for every type. */
  occurredAt: string;
  /** Sleep only, optional. Both must be known for the record to show a range. */
  startAt?: string;
  endAt?: string;
  category?: MealCategory;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerSettings {
  reducedMotion: 'system' | 'on' | 'off';
}

export interface PlayerProgress {
  onboardingStep: OnboardingStep;
  shiftsCompleted: number;
  /** Single non-spending research indicator (03 «Экономика»). Only ever grows. */
  researchPoints: number;
}

export interface PlayerState {
  schemaVersion: number;
  playerId: string;
  displayName: string | null;
  createdAt: string;
  lastSeenAt: string;
  currentShiftId: string;
  progress: PlayerProgress;
  unlockedSectors: string[];
  unlockedShipFeatures: string[];
  crew: YoziState[];
  inventory: string[];
  journalEntries: JournalEntry[];
  rhythmEvents: RhythmEvent[];
  /** Sleep event ids whose morning radiogram is waiting to be read, oldest first. */
  radiogramQueue: string[];
  /** «Пауза дневника» (D-099): new diary records are not saved while true. */
  diaryPaused: boolean;
  completedActions: ActionRecord[];
  settings: PlayerSettings;
}

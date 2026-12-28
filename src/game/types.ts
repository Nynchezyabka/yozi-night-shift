// Core domain types. Pure data: no React, no DOM, no storage access.
// Shape follows 07_Техническая_спецификация.md (PlayerState / Yozi / JournalEntry / ActionRecord).

export const SCHEMA_VERSION = 4;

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

/** Soft roles from 03 «Роли йози». Opened by 5-day patterns; not exclusive; never fixed classes. */
export type YoziRoleKey = 'cook_gardener' | 'branch_scout' | 'alarm_gremlin';

export type OnboardingStep = 'name' | 'meet' | 'done';

export interface YoziState {
  /** Stable entity ID. Never changes after creation. */
  id: string;
  name: string;
  speciesKey: string;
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

/** Voluntary entries of the 'бортовой дневник'. Never derived from game actions. */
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

/** Game evidence for one local calendar day. Booleans and kinds only: no counters are shown or scored. */
export interface DayEvidence {
  warmStop: boolean;
  expedition: boolean;
  /** Distinct game action kinds that happened on this day, e.g. "galley:warm_drink". */
  kinds: string[];
}

export interface PlayerSettings {
  reducedMotion: 'system' | 'on' | 'off';
}

export interface PlayerProgress {
  onboardingStep: OnboardingStep;
  shiftsCompleted: number;
  /** Research points (03 «Экономика»). Earned from play; spent only on the purchase after a sector (D-022). */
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
  /** Local day key (YYYY-MM-DD) → game evidence for the 5-day watch. */
  gameDays: Record<string, DayEvidence>;
  /** Roles that were ever opened. Never removed: a quiet window does not close them. */
  unlockedRoles: YoziRoleKey[];
  /** «Пауза дневника» (D-099): new diary records are not saved while true. */
  diaryPaused: boolean;
  completedActions: ActionRecord[];
  settings: PlayerSettings;
}

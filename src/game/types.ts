// Core domain types. Pure data: no React, no DOM, no storage access.
// Shape follows 07_Техническая_спецификация.md (PlayerState / Yozi / JournalEntry / ActionRecord).

export const SCHEMA_VERSION = 2;

export type SystemId = 'replicator' | 'recirculation' | 'watch' | 'excursion' | 'holodeck';

export type ScreenId =
  | 'bridge'
  | 'crew'
  | 'replicator'
  | 'recirculation'
  | 'watch'
  | 'holodeck'
  | 'map'
  | 'journal';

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
  completedActions: ActionRecord[];
  settings: PlayerSettings;
}

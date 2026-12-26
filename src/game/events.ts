// Event names from 07_Техническая_спецификация.md. Declared now so later stages share one vocabulary.
// Stage 1 emits none of them yet; they are types only.
export const GAME_EVENT_TYPES = [
  'REPLICATOR_USED',
  'RECIRCULATION_REFILLED',
  'SHIFT_ENDED',
  'EXPEDITION_STARTED',
  'LOCATION_DISCOVERED',
  'ARTIFACT_DISCOVERED',
  'SHIP_FEATURE_UNLOCKED',
  'YOZI_UNLOCKED',
  'COSMETIC_UNLOCKED',
  'JOURNAL_ENTRY_ADDED',
  'ENGINEERING_REQUEST_SAVED',
] as const;

export type GameEventType = (typeof GAME_EVENT_TYPES)[number];

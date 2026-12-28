// Local save: versioned JSON in a key-value store (localStorage in the browser).
// Corrupt or future-version saves are never overwritten silently: they are copied to a backup key first.
import { SCHEMA_VERSION, type PlayerState } from './types';

export const STORAGE_KEY = 'yozi-night-shift/save';
export const BACKUP_KEY_PREFIX = 'yozi-night-shift/backup/';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type LoadResult =
  | { status: 'empty'; state: PlayerState }
  | { status: 'ok'; state: PlayerState }
  | { status: 'recovered'; state: PlayerState; reason: string; backupKey: string | null };

export type SaveResult = { ok: true } | { ok: false; error: string };

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Migrations keyed by the version they upgrade FROM. Each must return the next schemaVersion. */
const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2: research progress appears; existing saves start at zero, nothing else changes.
  1: (raw) => {
    const progress = isRecord(raw.progress) ? raw.progress : {};
    return { ...raw, schemaVersion: 2, progress: { ...progress, researchPoints: 0 } };
  },
  // v2 → v3: the bridge journal of rhythm and the morning radiogram queue start empty.
  // Old «Репликатор» records stay as they are; they are only history now.
  2: (raw) => ({ ...raw, schemaVersion: 3, rhythmEvents: [], radiogramQueue: [] }),
  // v3 → v4: roles are no longer fixed on the yozi; they come from 5-day patterns (03).
  3: (raw) => ({
    ...raw,
    schemaVersion: 4,
    crew: Array.isArray(raw.crew) ? raw.crew.map(withoutFixedRole) : raw.crew,
    gameDays: {},
    unlockedRoles: [],
  }),
};

function withoutFixedRole(yozi: unknown): unknown {
  if (!isRecord(yozi)) return yozi;
  return Object.fromEntries(Object.entries(yozi).filter(([key]) => key !== 'roleKey'));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Structural check of the fields the game relies on. Throws with a readable reason. */
export function assertValidState(value: unknown): asserts value is PlayerState {
  if (!isRecord(value)) throw new Error('save is not an object');
  if (typeof value.schemaVersion !== 'number') throw new Error('schemaVersion missing');
  if (typeof value.playerId !== 'string' || value.playerId.length === 0) throw new Error('playerId missing');
  if (!Array.isArray(value.crew)) throw new Error('crew missing');
  if (!isRecord(value.progress)) throw new Error('progress missing');
  if (!Array.isArray(value.journalEntries)) throw new Error('journalEntries missing');
  if (!Array.isArray(value.completedActions)) throw new Error('completedActions missing');
  if (!Array.isArray(value.rhythmEvents)) throw new Error('rhythmEvents missing');
  if (!Array.isArray(value.radiogramQueue)) throw new Error('radiogramQueue missing');
  if (!isRecord(value.gameDays)) throw new Error('gameDays missing');
  if (!Array.isArray(value.unlockedRoles)) throw new Error('unlockedRoles missing');
}

/** Parses raw JSON text, runs migrations up to SCHEMA_VERSION and validates. */
export function parseState(raw: string): PlayerState {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) throw new Error('save is not an object');

  const version = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0;
  if (version > SCHEMA_VERSION) {
    throw new Error(`save schema v${version} is newer than supported v${SCHEMA_VERSION}`);
  }

  let migrated: Record<string, unknown> = parsed;
  for (let v = version; v < SCHEMA_VERSION; v += 1) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`no migration from v${v}`);
    migrated = step(migrated);
  }

  assertValidState(migrated);
  // Saves before «Пауза дневника» have no flag; they start with the diary running.
  return { ...migrated, diaryPaused: migrated.diaryPaused === true };
}

export function saveState(storage: KeyValueStorage, state: PlayerState): SaveResult {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown storage error';
    return { ok: false, error: message };
  }
}

export function loadState(
  storage: KeyValueStorage,
  createFresh: () => PlayerState,
  now: () => string,
): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'storage unavailable';
    return { status: 'recovered', state: createFresh(), reason: message, backupKey: null };
  }

  if (raw === null) return { status: 'empty', state: createFresh() };

  try {
    return { status: 'ok', state: parseState(raw) };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unreadable save';
    const backupKey = `${BACKUP_KEY_PREFIX}${now()}`;
    try {
      storage.setItem(backupKey, raw);
    } catch {
      return { status: 'recovered', state: createFresh(), reason, backupKey: null };
    }
    return { status: 'recovered', state: createFresh(), reason, backupKey };
  }
}

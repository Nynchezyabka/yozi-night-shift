import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY_PREFIX,
  STORAGE_KEY,
  loadState,
  parseState,
  saveState,
  type KeyValueStorage,
} from '../persistence';
import { createNewPlayerState } from '../state';
import { SCHEMA_VERSION } from '../types';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new Error('quota exceeded');
    this.data.set(key, value);
  }
}

const NOW = '2026-12-26T20:00:00.000Z';
const fresh = () => createNewPlayerState({ now: NOW, playerId: 'p-1' });
const createFresh = fresh;
const now = () => NOW;

describe('save and load', () => {
  it('round-trips the state through storage', () => {
    const storage = new MemoryStorage();
    const state = { ...fresh(), displayName: 'Лиса' };
    expect(saveState(storage, state)).toEqual({ ok: true });

    const loaded = loadState(storage, createFresh, now);
    expect(loaded.status).toBe('ok');
    expect(loaded.state).toEqual(state);
  });

  it('reports empty storage and returns a fresh state', () => {
    const result = loadState(new MemoryStorage(), createFresh, now);
    expect(result.status).toBe('empty');
    expect(result.state.progress.onboardingStep).toBe('name');
  });

  it('returns an error instead of throwing when a write fails', () => {
    const storage = new MemoryStorage();
    storage.failWrites = true;
    const result = saveState(storage, fresh());
    expect(result).toEqual({ ok: false, error: 'quota exceeded' });
  });
});

describe('corrupt or incompatible saves', () => {
  it('backs up unreadable JSON instead of overwriting it', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{not json');
    const result = loadState(storage, createFresh, now);

    expect(result.status).toBe('recovered');
    if (result.status !== 'recovered') return;
    expect(result.backupKey).toBe(`${BACKUP_KEY_PREFIX}${NOW}`);
    expect(storage.getItem(`${BACKUP_KEY_PREFIX}${NOW}`)).toBe('{not json');
  });

  it('refuses saves from a newer schema version', () => {
    const storage = new MemoryStorage();
    const future = { ...fresh(), schemaVersion: SCHEMA_VERSION + 1 };
    storage.setItem(STORAGE_KEY, JSON.stringify(future));
    const result = loadState(storage, createFresh, now);

    expect(result.status).toBe('recovered');
    if (result.status === 'recovered') expect(result.reason).toMatch(/newer/);
  });

  it('rejects structurally invalid saves', () => {
    expect(() => parseState(JSON.stringify({ schemaVersion: SCHEMA_VERSION }))).toThrow(/playerId/);
    expect(() => parseState('[]')).toThrow(/not an object/);
  });

  it('reports unavailable storage without crashing', () => {
    const broken: KeyValueStorage = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    const result = loadState(broken, createFresh, now);
    expect(result.status).toBe('recovered');
    if (result.status === 'recovered') expect(result.backupKey).toBeNull();
  });
});

describe('schema migration v1 → v2', () => {
  it('upgrades an old save and keeps all existing data', () => {
    const current = createNewPlayerState({ now: NOW, playerId: 'p-old' });
    const legacy = {
      ...current,
      schemaVersion: 1,
      displayName: 'Лиса',
      progress: { onboardingStep: 'done', shiftsCompleted: 3 },
    };

    const state = parseState(JSON.stringify(legacy));
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(state.progress.researchPoints).toBe(0);
    expect(state.progress.shiftsCompleted).toBe(3);
    expect(state.displayName).toBe('Лиса');
    expect(state.crew).toEqual(current.crew);
  });
});

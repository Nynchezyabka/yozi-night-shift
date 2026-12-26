import { describe, expect, it } from 'vitest';
import { createGameStore } from '../store';
import { STORAGE_KEY, type KeyValueStorage } from '../persistence';
import { createNewPlayerState } from '../state';

const NOW = '2026-12-26T20:00:00.000Z';

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

describe('createGameStore', () => {
  it('autosaves after a meaningful change and notifies subscribers', () => {
    const storage = memory();
    const store = createGameStore(createNewPlayerState({ now: NOW, playerId: 'p' }), storage);
    let calls = 0;
    const unsubscribe = store.subscribe(() => {
      calls += 1;
    });

    store.dispatch({ type: 'onboarding/setName', name: 'Лиса', now: NOW });

    expect(calls).toBe(1);
    expect(storage.data.get(STORAGE_KEY)).toContain('"displayName":"Лиса"');
    expect(store.getSaveStatus()).toEqual({ kind: 'saved' });
    unsubscribe();
  });

  it('does not save or notify when the action changes nothing', () => {
    const storage = memory();
    const store = createGameStore(createNewPlayerState({ now: NOW, playerId: 'p' }), storage);
    let calls = 0;
    store.subscribe(() => {
      calls += 1;
    });

    store.dispatch({ type: 'onboarding/finish', now: NOW });

    expect(calls).toBe(0);
    expect(storage.data.size).toBe(0);
  });

  it('keeps the in-memory state and exposes an error when saving fails', () => {
    const failing: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota exceeded');
      },
    };
    const store = createGameStore(createNewPlayerState({ now: NOW, playerId: 'p' }), failing);

    store.dispatch({ type: 'onboarding/setName', name: 'Лиса', now: NOW });

    expect(store.getState().displayName).toBe('Лиса');
    expect(store.getSaveStatus()).toEqual({ kind: 'error', message: 'quota exceeded' });
  });
});

describe('createGameStore.perform', () => {
  it('returns visuals, saves a real change and stays silent on a repeat', () => {
    const storage = memory();
    const store = createGameStore(createNewPlayerState({ now: NOW, playerId: 'p' }), storage);
    store.dispatch({ type: 'onboarding/setName', name: null, now: NOW });
    store.dispatch({ type: 'onboarding/finish', now: NOW });

    let notifications = 0;
    store.subscribe(() => {
      notifications += 1;
    });

    const first = store.perform({ type: 'recirculation/refill', now: NOW });
    expect(first.some((visual) => visual.kind === 'reward')).toBe(true);
    expect(notifications).toBe(1);
    expect(storage.data.get(STORAGE_KEY)).toContain('"researchPoints":1');

    const repeat = store.perform({ type: 'recirculation/refill', now: NOW });
    expect(repeat.every((visual) => visual.kind === 'reaction')).toBe(true);
    expect(notifications).toBe(1);
    expect(store.getState().progress.researchPoints).toBe(1);
  });
});

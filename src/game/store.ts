// Tiny framework-agnostic store. UI subscribes via useSyncExternalStore.
// Every real change is saved immediately (autosave after each meaningful action).
import type { Visual } from './actions';
import { applyPlayAction, type PlayAction } from './play';
import { reduce, type GameAction } from './state';
import { saveState, type KeyValueStorage } from './persistence';
import type { PlayerState } from './types';

export type SaveStatus = { kind: 'idle' } | { kind: 'saved' } | { kind: 'error'; message: string };

export interface GameStore {
  getState(): PlayerState;
  getSaveStatus(): SaveStatus;
  /** Onboarding and session actions. */
  dispatch(action: GameAction): void;
  /** Care and exploration actions. Returns visual events; no change means no save and no notification. */
  perform(action: PlayAction): Visual[];
  subscribe(listener: () => void): () => void;
}

export function createGameStore(initial: PlayerState, storage: KeyValueStorage): GameStore {
  let state = initial;
  let saveStatus: SaveStatus = { kind: 'idle' };
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());

  function commit(next: PlayerState) {
    if (next === state) return;
    state = next;
    const result = saveState(storage, state);
    saveStatus = result.ok ? { kind: 'saved' } : { kind: 'error', message: result.error };
    emit();
  }

  return {
    getState: () => state,
    getSaveStatus: () => saveStatus,
    dispatch(action) {
      commit(reduce(state, action));
    },
    perform(action) {
      const result = applyPlayAction(state, action);
      commit(result.state);
      return result.visuals;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

import { describe, expect, it } from 'vitest';
import { applyPlayAction } from '../play';
import { createNewPlayerState } from '../state';
import { parseState } from '../persistence';
import type { PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const LATER = '2026-12-26T21:05:00.000Z';

function fresh(): PlayerState {
  return createNewPlayerState({ now: NOW, playerId: 'player-pause' });
}

describe('diary pause (D-099)', () => {
  it('starts with the diary running', () => {
    expect(fresh().diaryPaused).toBe(false);
  });

  it('toggles on and off without writing a record', () => {
    let state = fresh();
    state = applyPlayAction(state, { type: 'diary/setPaused', paused: true, now: NOW }).state;
    expect(state.diaryPaused).toBe(true);
    state = applyPlayAction(state, { type: 'diary/setPaused', paused: false, now: LATER }).state;
    expect(state.diaryPaused).toBe(false);
    expect(state.rhythmEvents).toHaveLength(0);
  });

  it('galley button still reacts but writes nothing while paused', () => {
    let state = applyPlayAction(fresh(), { type: 'diary/setPaused', paused: true, now: NOW }).state;
    const result = applyPlayAction(state, { type: 'galley/use', itemId: 'warm_drink', id: 'g1', now: LATER });
    expect(result.state.rhythmEvents).toHaveLength(0);
    expect(result.visuals.some((v) => v.kind === 'reaction')).toBe(true);
    expect(result.events).toEqual([]);
  });

  it('sleep buttons do not start or close a record while paused', () => {
    let state = applyPlayAction(fresh(), { type: 'diary/setPaused', paused: true, now: NOW }).state;
    state = applyPlayAction(state, { type: 'sleep/start', id: 's1', now: LATER }).state;
    expect(state.rhythmEvents).toHaveLength(0);
    state = applyPlayAction(state, { type: 'sleep/end', now: LATER }).state;
    expect(state.rhythmEvents).toHaveLength(0);
    expect(state.radiogramQueue).toHaveLength(0);
  });

  it('backfill form returns a notice instead of saving', () => {
    const state = applyPlayAction(fresh(), { type: 'diary/setPaused', paused: true, now: NOW }).state;
    const result = applyPlayAction(state, {
      type: 'rhythm/add',
      id: 'r1',
      draft: { type: 'fresh_air', occurredAt: LATER },
      now: LATER,
    });
    expect(result.state.rhythmEvents).toHaveLength(0);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'diaryPaused' }]);
  });

  it('old saves without the flag load with the diary running', () => {
    const raw = JSON.stringify({ ...fresh(), diaryPaused: undefined });
    expect(parseState(raw).diaryPaused).toBe(false);
  });
});

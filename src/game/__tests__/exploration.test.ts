import { describe, expect, it } from 'vitest';
import { applyCareAction } from '../actions';
import {
  applyExplorationAction,
  DEFAULT_EXPLORATION_CONTENT,
  isArtifactFound,
  isLocationVisited,
  sectorViews,
  type ExplorationAction,
} from '../exploration';
import { applyPlayAction } from '../play';
import { REWARDS } from '../content/config';
import { ARTIFACTS, LOCATIONS, SECTORS } from '../content/exploration';
import { createNewPlayerState } from '../state';
import type { PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const LATER = '2026-12-26T23:30:00.000Z';
const DRIFT = 'loc-drift-garden';
const BEACON = 'loc-silent-beacon';
const SPIRAL = 'loc-frost-spiral';

function startState(): PlayerState {
  const base = createNewPlayerState({ now: NOW, playerId: 'player-explore' });
  return { ...base, progress: { ...base.progress, onboardingStep: 'done' } };
}

function run(state: PlayerState, action: ExplorationAction) {
  return applyExplorationAction(state, action);
}
const land = (state: PlayerState, locationId: string, now = NOW) =>
  run(state, { type: 'expedition/land', locationId, now });
const find = (state: PlayerState, locationId: string, artifactId: string, now = NOW) =>
  run(state, { type: 'expedition/find', locationId, artifactId, now });

describe('exploration content', () => {
  it('has unique stable ids and valid references', () => {
    const ids = [...SECTORS, ...LOCATIONS, ...ARTIFACTS].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const artifact of ARTIFACTS) {
      expect(LOCATIONS.some((l) => l.id === artifact.locationId && l.sectorId === artifact.sectorId)).toBe(true);
    }
    for (const sector of SECTORS) {
      for (const locationId of sector.locationIds) {
        expect(LOCATIONS.some((l) => l.id === locationId)).toBe(true);
      }
    }
  });

  it('meets the MVP scope: at least 3 points and 8 artifacts in the first sector', () => {
    const first = SECTORS[0]!;
    expect(first.locationIds.length).toBeGreaterThanOrEqual(3);
    const artifacts = ARTIFACTS.filter((a) => a.sectorId === first.id);
    expect(artifacts.length).toBeGreaterThanOrEqual(8);
    for (const locationId of first.locationIds) {
      expect(artifacts.filter((a) => a.locationId === locationId).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('landing on a point', () => {
  it('journals the point once and emits discovery events', () => {
    const first = land(startState(), DRIFT);
    expect(isLocationVisited(first.state, DRIFT)).toBe(true);
    expect(first.events).toEqual(['EXPEDITION_STARTED', 'LOCATION_DISCOVERED', 'JOURNAL_ENTRY_ADDED']);
  });

  it('a repeated landing changes nothing and never duplicates the journal', () => {
    const first = land(startState(), DRIFT);
    const again = land(first.state, DRIFT, LATER);
    expect(again.state).toBe(first.state);
    expect(again.state.journalEntries).toHaveLength(1);
    expect(again.events).toEqual(['EXPEDITION_STARTED']);
  });

  it('an unknown point is a notice, not a crash', () => {
    const state = startState();
    const result = land(state, 'loc-nowhere');
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'unknownLocation' }]);
  });
});

describe('finding artifacts', () => {
  it('adds the artifact to the collection, pays once and journals it', () => {
    const state = land(startState(), DRIFT).state;
    const result = find(state, DRIFT, 'art-glow-leaf');
    expect(isArtifactFound(result.state, 'art-glow-leaf')).toBe(true);
    expect(result.state.progress.researchPoints).toBe(REWARDS.artifactFound.researchPoints);
    expect(result.state.journalEntries.some((e) => e.id === 'journal-artifact-art-glow-leaf')).toBe(true);
    expect(result.visuals).toContainEqual({ kind: 'artifact', artifactId: 'art-glow-leaf' });
  });

  it('repeated finds of the same artifact pay nothing and change nothing', () => {
    const state = land(startState(), DRIFT).state;
    const first = find(state, DRIFT, 'art-glow-leaf');
    let current = first.state;
    for (let i = 0; i < 8; i += 1) current = find(current, DRIFT, 'art-glow-leaf', LATER).state;
    expect(current).toBe(first.state);
    expect(current.progress.researchPoints).toBe(REWARDS.artifactFound.researchPoints);
    expect(current.inventory.filter((id) => id === 'artifact-art-glow-leaf')).toHaveLength(1);
  });

  it('rejects an artifact that belongs to another point', () => {
    const state = land(startState(), DRIFT).state;
    const result = find(state, DRIFT, 'art-lamp-jellyfish');
    expect(result.state).toBe(state);
    expect(result.visuals).toEqual([{ kind: 'notice', code: 'artifactNotHere' }]);
  });

  it('a find without a prior landing still records the visit', () => {
    const result = find(startState(), SPIRAL, 'art-frost-flower');
    expect(isLocationVisited(result.state, SPIRAL)).toBe(true);
    expect(result.state.journalEntries.filter((e) => e.id === 'journal-location-loc-frost-spiral')).toHaveLength(1);
  });

  it('an unknown artifact is a notice', () => {
    const state = startState();
    expect(find(state, DRIFT, 'art-missing').visuals).toEqual([{ kind: 'notice', code: 'unknownArtifact' }]);
  });
});

describe('completing a sector', () => {
  function completeFirstSector(): PlayerState {
    let state = startState();
    for (const artifact of ARTIFACTS.filter((a) => a.sectorId === SECTORS[0]!.id)) {
      state = land(state, artifact.locationId).state;
      state = find(state, artifact.locationId, artifact.id).state;
    }
    return state;
  }

  it('grants the key once and the sector bonus once', () => {
    const done = completeFirstSector();
    const firstSectorArtifacts = ARTIFACTS.filter((item) => item.sectorId === SECTORS[0]!.id).length;
    const total = firstSectorArtifacts * REWARDS.artifactFound.researchPoints + REWARDS.sectorComplete.researchPoints;
    expect(done.progress.researchPoints).toBe(total);
    expect(done.inventory.filter((id) => id === SECTORS[0]!.keyId)).toHaveLength(1);
    expect(done.journalEntries.filter((e) => e.id === 'journal-sector-sector-soft-bark')).toHaveLength(1);
  });

  it('later finds in a complete sector add nothing', () => {
    const done = completeFirstSector();
    const again = find(done, BEACON, 'art-lamp-jellyfish', LATER);
    expect(again.state).toBe(done);
  });

  it('the second sector stays closed until the first key is held', () => {
    expect(sectorViews(startState())[1]!.open).toBe(false);
    const partial = land(startState(), DRIFT).state;
    expect(sectorViews(partial)[1]!.open).toBe(false);
    const views = sectorViews(completeFirstSector());
    expect(views[0]!.complete).toBe(true);
    expect(views[1]!.open).toBe(true);
    expect(views[1]!.keyHeld).toBe(false);
  });
});

describe('derived point status', () => {
  it('moves from new to visited to partial to complete', () => {
    let state = startState();
    const status = () => sectorViews(state)[0]!.locations.find((l) => l.def.id === DRIFT)!.status;
    expect(status()).toBe('new');
    state = land(state, DRIFT).state;
    expect(status()).toBe('visited');
    state = find(state, DRIFT, 'art-glow-leaf').state;
    expect(status()).toBe('partial');
    state = find(state, DRIFT, 'art-dew-clock').state;
    state = find(state, DRIFT, 'art-root-compass').state;
    expect(status()).toBe('complete');
  });
});

describe('no loss and no penalties', () => {
  it('found artifacts and the key survive later care actions and long gaps', () => {
    let state = startState();
    state = land(state, DRIFT).state;
    state = find(state, DRIFT, 'art-glow-leaf').state;
    state = applyCareAction(state, { type: 'watch/endShift', shiftId: state.currentShiftId, now: LATER }).state;
    state = applyCareAction(state, { type: 'recirculation/refill', now: LATER }).state;
    expect(isArtifactFound(state, 'art-glow-leaf')).toBe(true);
    expect(state.journalEntries.some((e) => e.id === 'journal-artifact-art-glow-leaf')).toBe(true);
  });

  it('exploration research never exceeds the sum of its rewards', () => {
    let state = startState();
    for (let round = 0; round < 3; round += 1) {
      for (const artifact of ARTIFACTS) {
        state = land(state, artifact.locationId).state;
        state = find(state, artifact.locationId, artifact.id).state;
      }
    }
    const sectorsWithArtifacts = SECTORS.filter((sector) => ARTIFACTS.some((item) => item.sectorId === sector.id)).length;
    expect(state.progress.researchPoints).toBe(
      ARTIFACTS.length * REWARDS.artifactFound.researchPoints + sectorsWithArtifacts * REWARDS.sectorComplete.researchPoints,
    );
  });
});

describe('routing', () => {
  it('play actions reach the right engine', () => {
    const viaPlay = applyPlayAction(startState(), { type: 'expedition/land', locationId: DRIFT, now: NOW });
    expect(viaPlay.events).toContain('LOCATION_DISCOVERED');
    const care = applyPlayAction(startState(), { type: 'recirculation/refill', now: NOW });
    expect(care.events).toContain('RECIRCULATION_REFILLED');
  });

  it('uses the default content when none is passed', () => {
    expect(applyExplorationAction(startState(), { type: 'expedition/land', locationId: DRIFT, now: NOW }).events.length).toBeGreaterThan(0);
    expect(DEFAULT_EXPLORATION_CONTENT.artifacts).toBe(ARTIFACTS);
  });
});

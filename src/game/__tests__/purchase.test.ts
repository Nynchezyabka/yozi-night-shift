import { describe, expect, it } from 'vitest';
import { BEACON_RADIOGRAM, BEACON_SECTOR_ID } from '../content/radiograms';
import { PURCHASE_COST } from '../content/config';
import { sectorViews } from '../exploration';
import { applyPlayAction } from '../play';
import { boughtLabels, isPurchased, pendingPurchases, PURCHASE_OPTIONS } from '../purchase';
import { createNewPlayerState } from '../state';
import type { PlayerState } from '../types';

const NOW = '2026-12-26T21:00:00.000Z';
const LATER = '2026-12-26T23:30:00.000Z';
const KEY = 'key-soft-bark';
const SECTOR = 'sector-soft-bark';

function base(): PlayerState {
  const state = createNewPlayerState({ now: NOW, playerId: 'player-purchase' });
  return { ...state, progress: { ...state.progress, onboardingStep: 'done' } };
}

function withKey(state: PlayerState, points: number): PlayerState {
  return {
    ...state,
    inventory: [...state.inventory, KEY],
    progress: { ...state.progress, researchPoints: points },
  };
}

function buy(state: PlayerState, optionId: string, sectorId = SECTOR) {
  return applyPlayAction(state, { type: 'purchase/buy', sectorId, optionId, now: LATER });
}

describe('purchase after a sector (D-022)', () => {
  it('offers no purchase before the sector key is held', () => {
    expect(pendingPurchases(base())).toEqual([]);
  });

  it('offers one purchase once the key is held', () => {
    expect(pendingPurchases(withKey(base(), 10))).toEqual([SECTOR]);
  });

  it('spends the cost and adds the chosen item', () => {
    const result = buy(withKey(base(), 10), 'reading-nook');
    expect(result.state.progress.researchPoints).toBe(10 - PURCHASE_COST);
    expect(result.state.unlockedShipFeatures).toContain('ship-reading-nook');
    expect(isPurchased(result.state, SECTOR)).toBe(true);
    expect(pendingPurchases(result.state)).toEqual([]);
  });

  it('adds Тиша accessory for the decor direction', () => {
    const result = buy(withKey(base(), 10), 'firefly-lantern');
    expect(result.state.crew[0]?.accessories).toContain('tisha-firefly-lantern');
  });

  it('allows only one purchase per sector', () => {
    const first = buy(withKey(base(), 20), 'north-branch');
    const second = buy(first.state, 'reading-nook');
    expect(second.visuals.some((visual) => visual.kind === 'notice' && visual.code === 'purchaseDone')).toBe(true);
    expect(second.state.unlockedShipFeatures).toEqual(['branch-north']);
    expect(second.state.progress.researchPoints).toBe(first.state.progress.researchPoints);
  });

  it('refuses without enough points and changes nothing', () => {
    const state = withKey(base(), PURCHASE_COST - 1);
    const result = buy(state, 'reading-nook');
    expect(result.visuals.some((visual) => visual.kind === 'notice' && visual.code === 'purchaseNoPoints')).toBe(true);
    expect(result.state).toEqual(state);
  });

  it('refuses a sector whose key is not held', () => {
    const state = { ...base(), progress: { ...base().progress, researchPoints: 10 } };
    const result = buy(state, 'reading-nook');
    expect(result.visuals.some((visual) => visual.kind === 'notice' && visual.code === 'purchaseNotReady')).toBe(true);
    expect(result.state.unlockedShipFeatures).toEqual([]);
  });

  it('shows bought items on the bridge list', () => {
    const result = buy(withKey(base(), 10), 'north-branch');
    const label = PURCHASE_OPTIONS.find((option) => option.id === 'north-branch')?.label;
    expect(boughtLabels(result.state)).toEqual([label]);
  });
});

describe('beacon route from the morning radiogram (D-023)', () => {
  function withRadiogram(state: PlayerState): PlayerState {
    return { ...state, radiogramQueue: ['sleep-first'] };
  }

  it('the first radiogram carries the beacon coordinates and opens the route once', () => {
    const state = withRadiogram(base());
    const result = applyPlayAction(state, { type: 'radiogram/read', now: LATER });
    const text = result.visuals.find((visual) => visual.kind === 'radiogram');
    expect(text).toEqual({ kind: 'radiogram', text: BEACON_RADIOGRAM });
    expect(result.state.unlockedSectors).toContain(BEACON_SECTOR_ID);
    const beacon = sectorViews(result.state).find((view) => view.def.id === BEACON_SECTOR_ID);
    expect(beacon?.open).toBe(true);
  });

  it('the beacon route is closed before its signal', () => {
    const beacon = sectorViews(base()).find((view) => view.def.id === BEACON_SECTOR_ID);
    expect(beacon?.open).toBe(false);
  });

  it('later radiograms do not repeat the beacon', () => {
    const first = applyPlayAction(withRadiogram(base()), { type: 'radiogram/read', now: LATER });
    const second = applyPlayAction(
      { ...first.state, radiogramQueue: ['sleep-second'] },
      { type: 'radiogram/read', now: LATER },
    );
    const text = second.visuals.find((visual) => visual.kind === 'radiogram');
    expect(text?.kind === 'radiogram' && text.text).not.toBe(BEACON_RADIOGRAM);
    expect(second.state.unlockedSectors.filter((id) => id === BEACON_SECTOR_ID)).toHaveLength(1);
  });
});

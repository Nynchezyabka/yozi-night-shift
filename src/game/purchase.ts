// Purchase after a sector (D-022): one choice from three directions, paid with research points.
// Pure functions. One purchase per sector, recorded once through idempotencyKey.
import { reactionVisual, unchanged, type CareResult } from './actions';
import { PURCHASE_COST } from './content/config';
import { DEFAULT_EXPLORATION_CONTENT, type ExplorationContent } from './exploration';
import type { GameEventType } from './events';
import type { ActionRecord, PlayerState } from './types';

export type PurchaseDirection = 'ship' | 'tisha' | 'branch';

export interface PurchaseOption {
  id: string;
  direction: PurchaseDirection;
  label: string;
  hint: string;
  /** Ship feature id, added to unlockedShipFeatures. */
  feature?: string;
  /** Accessory id, added to the first crew member (Тиша). */
  accessory?: string;
}

export const PURCHASE_OPTIONS: readonly PurchaseOption[] = [
  {
    id: 'reading-nook',
    direction: 'ship',
    label: 'Отсек: читальная ниша',
    hint: 'Тихая ниша у камбуза для чтения архивов.',
    feature: 'ship-reading-nook',
  },
  {
    id: 'firefly-lantern',
    direction: 'tisha',
    label: 'Декор Тиши: фонарь-светлячок',
    hint: 'Маленький фонарь, который Тиша носит с собой.',
    accessory: 'tisha-firefly-lantern',
  },
  {
    id: 'north-branch',
    direction: 'branch',
    label: 'Ветвь: северная ветвь',
    hint: 'Новая ветвь-антенна. Она ловит дальние сигналы.',
    feature: 'branch-north',
  },
];

export type PurchaseAction = { type: 'purchase/buy'; sectorId: string; optionId: string; now: string };

export const purchaseKey = (sectorId: string) => `purchase:${sectorId}`;

export function isPurchased(state: PlayerState, sectorId: string): boolean {
  return state.completedActions.some((record) => record.idempotencyKey === purchaseKey(sectorId));
}

/** Sectors whose key is held and whose purchase has not been made yet. */
export function pendingPurchases(
  state: PlayerState,
  content: ExplorationContent = DEFAULT_EXPLORATION_CONTENT,
): string[] {
  return content.sectors
    .filter((sector) => state.inventory.includes(sector.keyId) && !isPurchased(state, sector.id))
    .map((sector) => sector.id);
}

/** Labels of the purchases already made, for the bridge. */
export function boughtLabels(state: PlayerState): string[] {
  const tisha = state.crew[0];
  return PURCHASE_OPTIONS.filter(
    (option) =>
      (option.feature !== undefined && state.unlockedShipFeatures.includes(option.feature)) ||
      (option.accessory !== undefined && tisha?.accessories.includes(option.accessory) === true),
  ).map((option) => option.label);
}

type PurchaseNotice = 'unknownItem' | 'purchaseNotReady' | 'purchaseDone' | 'purchaseNoPoints';

export function applyPurchase(
  state: PlayerState,
  action: PurchaseAction,
  content: ExplorationContent = DEFAULT_EXPLORATION_CONTENT,
): CareResult {
  const reject = (code: PurchaseNotice): CareResult => unchanged(state, [{ kind: 'notice', code }]);

  const option = PURCHASE_OPTIONS.find((item) => item.id === action.optionId);
  const sector = content.sectors.find((item) => item.id === action.sectorId);
  if (!option || !sector) return reject('unknownItem');
  if (!state.inventory.includes(sector.keyId)) return reject('purchaseNotReady');
  if (isPurchased(state, sector.id)) return reject('purchaseDone');
  if (state.progress.researchPoints < PURCHASE_COST) return reject('purchaseNoPoints');

  const tisha = state.crew[0];
  const crew =
    option.accessory && tisha && !tisha.accessories.includes(option.accessory)
      ? [{ ...tisha, accessories: [...tisha.accessories, option.accessory] }, ...state.crew.slice(1)]
      : state.crew;
  const unlockedShipFeatures =
    option.feature && !state.unlockedShipFeatures.includes(option.feature)
      ? [...state.unlockedShipFeatures, option.feature]
      : state.unlockedShipFeatures;

  const record: ActionRecord = {
    id: `act-${purchaseKey(sector.id)}`,
    shiftId: state.currentShiftId,
    actionType: 'purchase/buy',
    createdAt: action.now,
    rewardIds: [],
    idempotencyKey: purchaseKey(sector.id),
  };
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    progress: { ...state.progress, researchPoints: state.progress.researchPoints - PURCHASE_COST },
    crew,
    unlockedShipFeatures,
    completedActions: [...state.completedActions, record],
  };
  const events: GameEventType[] = [option.feature ? 'SHIP_FEATURE_UNLOCKED' : 'COSMETIC_UNLOCKED'];
  return { state: next, visuals: [reactionVisual('purchaseDone', state)], events };
}

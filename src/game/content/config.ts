// Externalised balance and presentation config. Components read from here;
// they never hard-code labels, unlock thresholds or balance numbers.
import type { ScreenId, SystemId } from '../types';

export interface SystemDef {
  id: SystemId;
  label: string;
  hint: string;
  /** Development stage in which the system becomes playable (08 «Этапы»). */
  availableInStage: number;
  /** Shown on disabled buttons so the reason is always visible. */
  lockedReason: string;
  /** Screen opened from the bridge; null while the system has no screen yet. */
  screen: ScreenId | null;
}

export const GAME_CONFIG = {
  shipName: 'Корабль-Дерево',
  shipSubtitle: 'Ночная смена',
  /** Stage 4 is current: exploration is open. Stage 3 (5-day watches, roles) is built on top (03). */
  currentStage: 4,
  maxDisplayNameLength: 24,
  lockedLabel: 'Откроется позже',
} as const;

/**
 * Balance. Research progress is one non-spending indicator (03 «Экономика»).
 * Each action is rewarded at most once per shift; repeats only give a reaction.
 */
export const REWARDS = {
  recirculationRefill: { researchPoints: 1 },
  shiftEnd: { researchPoints: 2 },
  radiogramRead: { researchPoints: 1 },
  artifactFound: { researchPoints: 1 },
  sectorComplete: { researchPoints: 2 },
} as const;

export type RewardTable = { readonly [K in keyof typeof REWARDS]: { readonly researchPoints: number } };

/** Presentation timings. Reduced motion shortens CSS animations separately. */
export const SYNTH_ANIMATION_MS = 700;

/**
 * 5-day watches (03 «Йози и вахты»). These are balance parameters, not final requirements.
 * A pattern needs several different days inside the window; one event never opens one.
 */
export const WATCH_WINDOW_DAYS = 5;
export const WATCH_CONFIG = {
  windowDays: WATCH_WINDOW_DAYS,
  /** Active days inside the window before a pattern counts. */
  minActiveDays: 3,
  /** Distinct game action kinds on one day that count as a busy watch (Гремлин авралов). */
  gremlinMinKinds: 3,
  /** Daily game evidence older than this is dropped from the save. */
  keepDays: 14,
} as const;

/** Optional holodeck pause durations in minutes. */
export const HOLODECK_DURATIONS_MIN = [5, 10, 15] as const;

export const SYSTEMS: readonly SystemDef[] = [
  {
    id: 'galley',
    label: 'Камбуз Дерева',
    hint: 'Тёплое, перекус, плотная тарелка или вода',
    availableInStage: 2,
    lockedReason: 'Станет доступен позже.',
    screen: 'galley',
  },
  {
    id: 'recirculation',
    label: 'Рециркуляция',
    hint: 'Пополнить бак',
    availableInStage: 2,
    lockedReason: 'Станет доступна позже.',
    screen: 'recirculation',
  },
  {
    id: 'watch',
    label: 'Смена',
    hint: 'Завершить смену',
    availableInStage: 2,
    lockedReason: 'Станет доступна позже.',
    screen: 'watch',
  },
  {
    id: 'excursion',
    label: 'Экскурсия',
    hint: 'Карта и сектора',
    availableInStage: 4,
    lockedReason: 'Экспедиции появятся на этапе исследования.',
    screen: 'map',
  },
  {
    id: 'holodeck',
    label: 'Голопалуба',
    hint: 'Необязательный перерыв',
    availableInStage: 2,
    lockedReason: 'Станет доступна позже.',
    screen: 'holodeck',
  },
];

export function isSystemAvailable(system: SystemDef): boolean {
  return system.availableInStage <= GAME_CONFIG.currentStage;
}

/** Cost of the one purchase after each sector, in research points (D-022; spending rule still to be confirmed by owner). */
export const PURCHASE_COST = 4;

/**
 * Sound (D-107). masterVolume is 0–1; 0 turns sound off. 0.3 is a technical default:
 * the owner has not yet confirmed the volume (D-107 open).
 */
export const SOUND = { masterVolume: 0.3 } as const;

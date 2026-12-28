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
  /** Stage 3 (5-day watches, roles) is not built yet; stage 4 content is already in place. */
  currentStage: 4,
  maxDisplayNameLength: 24,
  lockedLabel: 'Откроется позже',
} as const;

/**
 * Balance. Research progress is one non-spending indicator (03 «Экономика»).
 * Each action is rewarded at most once per shift; repeats only give a reaction.
 */
export const REWARDS = {
  galleyFirstUse: { researchPoints: 1 },
  recirculationRefill: { researchPoints: 1 },
  shiftEnd: { researchPoints: 2 },
  radiogramRead: { researchPoints: 1 },
  artifactFound: { researchPoints: 1 },
  sectorComplete: { researchPoints: 2 },
} as const;

export type RewardTable = { readonly [K in keyof typeof REWARDS]: { readonly researchPoints: number } };

/** Presentation timings. Reduced motion shortens CSS animations separately. */
export const SYNTH_ANIMATION_MS = 700;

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
    label: 'Вахта',
    hint: 'Сдать вахту и закончить смену',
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

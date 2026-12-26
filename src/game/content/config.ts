// Externalised balance and presentation config. Components read from here;
// they never hard-code labels, unlock thresholds or copy.
import type { SystemId } from '../types';

export interface SystemDef {
  id: SystemId;
  label: string;
  hint: string;
  /** Development stage in which the system becomes playable. */
  availableInStage: number;
  /** Shown on disabled buttons so the reason is always visible. */
  lockedReason: string;
}

export const GAME_CONFIG = {
  shipName: 'Корабль-Дерево',
  shipSubtitle: 'Ночная смена',
  currentStage: 1,
  maxDisplayNameLength: 24,
  lockedLabel: 'Откроется позже',
} as const;

export const SYSTEMS: readonly SystemDef[] = [
  {
    id: 'replicator',
    label: 'Репликатор',
    hint: 'Перекусы для экипажа',
    availableInStage: 2,
    lockedReason: 'Станет доступен в следующем обновлении.',
  },
  {
    id: 'recirculation',
    label: 'Рециркуляция',
    hint: 'Вода и пополнение бака',
    availableInStage: 2,
    lockedReason: 'Станет доступна в следующем обновлении.',
  },
  {
    id: 'watch',
    label: 'Вахта',
    hint: 'Завершить смену',
    availableInStage: 2,
    lockedReason: 'Станет доступна в следующем обновлении.',
  },
  {
    id: 'excursion',
    label: 'Экскурсия',
    hint: 'Карта и сектора',
    availableInStage: 3,
    lockedReason: 'Экспедиции появятся на этапе исследования.',
  },
  {
    id: 'holodeck',
    label: 'Голопалуба',
    hint: 'Тихая пауза',
    availableInStage: 4,
    lockedReason: 'Необязательная пауза появится позже.',
  },
];

export function isSystemAvailable(system: SystemDef): boolean {
  return system.availableInStage <= GAME_CONFIG.currentStage;
}

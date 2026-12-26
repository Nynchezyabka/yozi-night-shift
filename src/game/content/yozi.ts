// Yozi content templates. Stable IDs; per-instance state lives in PlayerState.crew.
import type { YoziRoleKey } from '../types';

export interface YoziTemplate {
  speciesKey: string;
  roleKey: YoziRoleKey;
  personalityKey: string;
  paletteKey: string;
  /** Default display name; the player does not rename yozi in MVP. */
  defaultName: string;
}

export interface RoleDef {
  key: YoziRoleKey;
  label: string;
  description: string;
}

export interface PersonalityDef {
  key: string;
  label: string;
  description: string;
}

export const ROLES: Record<YoziRoleKey, RoleDef> = {
  science: {
    key: 'science',
    label: 'Наука',
    description: 'Журнал, анализ и подсказки к находкам.',
  },
  engineering: {
    key: 'engineering',
    label: 'Инженерия',
    description: 'Корабельные системы и улучшения.',
  },
  pilot: {
    key: 'pilot',
    label: 'Пилот',
    description: 'Маршруты и навигация.',
  },
};

export const PERSONALITIES: Record<string, PersonalityDef> = {
  curious: {
    key: 'curious',
    label: 'Любопытный',
    description: 'Любит разглядывать всё новое и задавать вопросы.',
  },
  calm: {
    key: 'calm',
    label: 'Спокойный',
    description: 'Говорит тихо и любит тёплый свет в отсеках.',
  },
};

/** Starting yozi. The name is a placeholder pending a narrative decision (see DECISIONS.md). */
export const STARTING_YOZI: YoziTemplate = {
  speciesKey: 'yozi-base',
  roleKey: 'science',
  personalityKey: 'curious',
  paletteKey: 'mint',
  defaultName: 'Тиша',
};

export const YOZI_PALETTES: Record<string, { body: string; accent: string }> = {
  mint: { body: '#5fd1c0', accent: '#f5c451' },
};

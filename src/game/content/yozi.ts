// Yozi content templates. Stable IDs; per-instance state lives in PlayerState.crew.
import type { YoziRoleKey } from '../types';

export interface YoziTemplate {
  speciesKey: string;
  personalityKey: string;
  paletteKey: string;
  /** Default display name; the player does not rename yozi in MVP. */
  defaultName: string;
}

export interface RoleDef {
  key: YoziRoleKey;
  label: string;
  /** Shown while the role is quiet: what Tisha notices, without any score. */
  hint: string;
  /** Shown while the role leads the current 5-day window. */
  leadLine: string;
  /** Tisha's phrase that becomes available once the role is opened. */
  phrase: string;
}

/** Roles are soft and not exclusive (03 «Роли йози», D-005). Order is the tie-break for the lead role. */
export const ROLE_ORDER: readonly YoziRoleKey[] = ['cook_gardener', 'branch_scout', 'alarm_gremlin'];

export const ROLES: Record<YoziRoleKey, RoleDef> = {
  cook_gardener: {
    key: 'cook_gardener',
    label: 'Кулинар / Садовник',
    hint: 'Тиша любит тёплые остановки на Камбузе и всё, что растёт.',
    leadLine: 'Тиша сегодня больше всего возится с чайником и грядками.',
    phrase: 'Чай в кружке — тоже маленький сад.',
  },
  branch_scout: {
    key: 'branch_scout',
    label: 'Скаут ветвей',
    hint: 'Тиша тянется к дальним ветвям, экспедициям и прогулкам.',
    leadLine: 'Тиша сегодня прислушивается к дальним ветвям.',
    phrase: 'Свежий воздух пахнет новой картой.',
  },
  alarm_gremlin: {
    key: 'alarm_gremlin',
    label: 'Гремлин авралов',
    hint: 'Тиша находит смешное и любопытное среди суеты.',
    leadLine: 'Тиша сегодня ловит мелкие детали среди суеты.',
    phrase: 'Хаос — это просто много интересных штук сразу.',
  },
};

export interface PersonalityDef {
  key: string;
  label: string;
  description: string;
}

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
  personalityKey: 'curious',
  paletteKey: 'mint',
  defaultName: 'Тиша',
};

export const YOZI_PALETTES: Record<string, { body: string; accent: string }> = {
  mint: { body: '#5fd1c0', accent: '#f5c451' },
};

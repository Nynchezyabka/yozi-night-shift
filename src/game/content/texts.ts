// Yozi reactions and journal text. Content only. Reactions never judge the player or their habits.
export type ReactionKey = 'replicatorUse' | 'replicatorRepeat' | 'recirculationRefill' | 'recirculationRepeat';

type PersonalityKey = 'curious' | 'calm';

const REACTIONS: Record<ReactionKey, Record<PersonalityKey, string>> = {
  replicatorUse: {
    curious: 'Ой, это пахнет как новая тайна!',
    calm: 'Тепло. Спасибо, это очень вовремя.',
  },
  replicatorRepeat: {
    curious: 'Ещё одна порция? Я не против, просто запомню.',
    calm: 'Ещё немного тепла. Уютно.',
  },
  recirculationRefill: {
    curious: 'Бак наполнен. Слышишь, как Дерево шумит в ответ?',
    calm: 'Бак наполнен. Дерево благодарно затихло.',
  },
  recirculationRepeat: {
    curious: 'Бак уже полон. Можно просто посидеть рядом.',
    calm: 'Бак уже полон. Всё на месте.',
  },
};

export const DEFAULT_REACTION = 'Спасибо. Дерево тихо шумит в ответ.';

export function reactionFor(key: ReactionKey, personalityKey: string | undefined): string {
  if (personalityKey === 'curious' || personalityKey === 'calm') return REACTIONS[key][personalityKey];
  return DEFAULT_REACTION;
}

export const JOURNAL_TEXT = {
  shiftTitle: (shiftNumber: number) => `Смена №${shiftNumber}`,
  shiftBody: 'Вахта передана. Архив на месте.',
} as const;

// Yozi reactions and journal text. Content only. Reactions never judge the player or their habits.
export type ReactionKey =
  | 'galleyUse'
  | 'galleyRepeat'
  | 'rhythmSaved'
  | 'sleepRecorded'
  | 'sleepStart'
  | 'sleepEnd'
  | 'recirculationRefill'
  | 'recirculationRepeat'
  | 'expeditionLand'
  | 'artifactFound'
  | 'artifactAlready'
  | 'sectorComplete'
  | 'purchaseDone';

type PersonalityKey = 'curious' | 'calm';

const REACTIONS: Record<ReactionKey, Record<PersonalityKey, string>> = {
  galleyUse: {
    curious: 'Ой, это пахнет как новая тайна! Очаг довольно потрескивает.',
    calm: 'Тепло. Спасибо, это очень вовремя.',
  },
  galleyRepeat: {
    curious: 'Ещё одна порция уюта? Я не против, просто запомню.',
    calm: 'Ещё немного тепла. Уютно.',
  },
  rhythmSaved: {
    curious: 'Записано в бортовой дневник. Тетрадь довольно шелестит.',
    calm: 'Записано. Дневник остаётся твоим.',
  },
  sleepStart: {
    curious: 'Корабль гасит огни. Радары перешли в тихий дрейф. Спокойной ночи.',
    calm: 'Тихой ночи. Свет приглушён, Дерево будет рядом.',
  },
  sleepEnd: {
    curious: 'Доброе утро! Ночные радары что-то поймали. Сейчас расшифрую.',
    calm: 'Доброе утро. Тихо, светло. Расшифровываю ночной сигнал.',
  },
  sleepRecorded: {
    curious: 'Радары остывают, статика стихла. Ветви ловят что-то далёкое, утром расскажу.',
    calm: 'Тихо. Корабль отдыхает, радары остывают. Утром будет радиограмма.',
  },
  recirculationRefill: {
    curious: 'Бак наполнен. Слышишь, как Дерево шумит в ответ?',
    calm: 'Бак наполнен. Дерево благодарно затихло.',
  },
  recirculationRepeat: {
    curious: 'Бак уже полон. Можно просто посидеть рядом.',
    calm: 'Бак уже полон. Всё на месте.',
  },
  expeditionLand: {
    curious: 'Ой, тут что-то мерцает! Давай посмотрим поближе.',
    calm: 'Тихое место. Хорошо, что мы здесь.',
  },
  artifactFound: {
    curious: 'Вот это находка! Записываю в каталог.',
    calm: 'Бережно положу в архив. Спасибо, что нашёл.',
  },
  artifactAlready: {
    curious: 'Это мы уже видели. Место всё ещё красивое.',
    calm: 'Уже в архиве. Ничего не пропало.',
  },
  purchaseDone: {
    curious: 'Вот теперь у Дерева появилось что-то своё. Какой уютный кусочек!',
    calm: 'Новое на корабле. Хорошо, что мы выбрали именно это.',
  },
  sectorComplete: {
    curious: 'Весь сектор изучен! Ключ у нас, Дерево довольно.',
    calm: 'Сектор изучен. Ключ лежит в архиве, рядом с остальным.',
  },
};

export const DEFAULT_REACTION = 'Спасибо. Дерево тихо шумит в ответ.';

export function reactionFor(key: ReactionKey, personalityKey: string | undefined): string {
  if (personalityKey === 'curious' || personalityKey === 'calm') return REACTIONS[key][personalityKey];
  return DEFAULT_REACTION;
}

export const JOURNAL_TEXT = {
  shiftTitle: (shiftNumber: number) => `Смена №${shiftNumber}`,
  shiftBody: 'Смена завершена. Архив на месте.',
  sectorTitle: (sectorName: string) => `Сектор изучен: ${sectorName}`,
  sectorBody: (keyName: string) => `Получен ключ: ${keyName}. Следующий сектор виден на карте.`,
} as const;

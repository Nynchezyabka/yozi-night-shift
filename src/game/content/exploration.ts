// Exploration content: one finished sector (3 points, 9 artifacts) and a closed next sector.
// Ids are stable. Text is content only; no ratings, no time pressure, no loss mechanics.
export type ArtifactCategory = 'flora' | 'relic' | 'record';
export type ArtifactRarity = 'common' | 'uncommon';

export interface ArtifactDef {
  id: string;
  name: string;
  category: ArtifactCategory;
  description: string;
  sectorId: string;
  locationId: string;
  rarity: ArtifactRarity;
  /** Label of the interactive object in the point's scene, e.g. «Осмотреть листву у входа». */
  sceneLabel: string;
  /** MVP: an artifact is found by choosing its scene option. */
  discoveryCondition: 'scene-option';
}

export interface LocationDef {
  id: string;
  sectorId: string;
  name: string;
  description: string;
  /** Position on the sector map, 0–100 on both axes. */
  map: { x: number; y: number };
}

export interface SectorDef {
  id: string;
  name: string;
  description: string;
  /** Story key granted when the sector is complete. Keys are not currency. */
  keyId: string;
  keyName: string;
  unlockCondition: string;
  locationIds: readonly string[];
}

export const SECTORS: readonly SectorDef[] = [
  {
    id: 'sector-soft-bark',
    name: 'Сектор Мягкой Коры',
    description: 'Тихая область у Дерева: сады, маяки и первые следы архивов.',
    keyId: 'key-soft-bark',
    keyName: 'Ключ Мягкой Коры',
    unlockCondition: 'Изучите все точки этого сектора.',
    locationIds: ['loc-drift-garden', 'loc-silent-beacon', 'loc-frost-spiral'],
  },
  {
    id: 'sector-whisper-ice',
    name: 'Сектор Шепчущих Льдов',
    description: 'Следующая область за Мягкой Корой.',
    keyId: 'key-whisper-ice',
    keyName: 'Ключ Шепчущих Льдов',
    unlockCondition: 'Нужен Ключ Мягкой Коры. Он появится после изучения первого сектора.',
    locationIds: [],
  },
  {
    id: 'sector-second-orbit',
    name: 'Маяк второй орбиты',
    description: 'Маршрут, который открывает сигнал из утренней радиограммы. Цепочку ключей не продолжает.',
    keyId: 'key-second-orbit',
    keyName: 'Ключ второй орбиты',
    unlockCondition: 'Сигнал маяка приходит в утренней радиограмме после первой записи сна.',
    locationIds: ['loc-orbit-beacon'],
  },
];

export const LOCATIONS: readonly LocationDef[] = [
  {
    id: 'loc-drift-garden',
    sectorId: 'sector-soft-bark',
    name: 'Дрейфующий сад',
    description: 'Сад, который медленно плывёт вокруг Дерева. Цветы держатся за воздух, а не за землю.',
    map: { x: 22, y: 34 },
  },
  {
    id: 'loc-silent-beacon',
    sectorId: 'sector-soft-bark',
    name: 'Маяк тишины',
    description: 'Старый маяк без огня. Говорят, он светит только для тех, кто молчит.',
    map: { x: 72, y: 24 },
  },
  {
    id: 'loc-frost-spiral',
    sectorId: 'sector-soft-bark',
    name: 'Спираль из инея',
    description: 'Белая спираль на краю сектора. Внутри всегда немного холоднее и очень тихо.',
    map: { x: 46, y: 72 },
  },
  {
    id: 'loc-orbit-beacon',
    sectorId: 'sector-second-orbit',
    name: 'Маяк второй орбиты',
    description: 'Сигнальный маяк на краю орбиты. Мигает три раза и ждёт ответа.',
    map: { x: 50, y: 40 },
  },
];

export const ARTIFACTS: readonly ArtifactDef[] = [
  {
    id: 'art-glow-leaf',
    name: 'Светящийся лист',
    category: 'flora',
    description: 'Лист отзывается на шаги. В архиве помечен как «тёплый».',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-drift-garden',
    rarity: 'common',
    sceneLabel: 'Осмотреть листву у входа',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-dew-clock',
    name: 'Часы из росы',
    category: 'relic',
    description: 'Капли внутри идут в такт дыханию Дерева.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-drift-garden',
    rarity: 'common',
    sceneLabel: 'Осмотреть капли на ветке',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-root-compass',
    name: 'Корневой компас',
    category: 'relic',
    description: 'Стрелка указывает на самое тёплое место в саду.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-drift-garden',
    rarity: 'uncommon',
    sceneLabel: 'Просканировать корень-компас',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-lamp-jellyfish',
    name: 'Лампа-медуза',
    category: 'relic',
    description: 'Светится, когда рядом кто-то разговаривает.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-silent-beacon',
    rarity: 'common',
    sceneLabel: 'Осмотреть фонарь на опоре',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-keeper-note',
    name: 'Записка смотрителя',
    category: 'record',
    description: 'Смотритель оставил короткое «Свет горит, я вернусь». Чернила ещё тёплые.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-silent-beacon',
    rarity: 'common',
    sceneLabel: 'Прочитать табличку у двери',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-sound-stone',
    name: 'Камень с эхом',
    category: 'relic',
    description: 'Если наклониться, внутри шуршит ветер.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-silent-beacon',
    rarity: 'uncommon',
    sceneLabel: 'Просканировать камень у пирса',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-frost-flower',
    name: 'Ледяной цветок',
    category: 'flora',
    description: 'Не тает в тепле, только лепестки меняют цвет.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-frost-spiral',
    rarity: 'common',
    sceneLabel: 'Осмотреть цветок в инее',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-memory-crystal',
    name: 'Кристалл памяти',
    category: 'record',
    description: 'В нём застыл звук давнего дождя.',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-frost-spiral',
    rarity: 'uncommon',
    sceneLabel: 'Записать звук из кристалла',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-star-atlas',
    name: 'Пыльный звёздный атлас',
    category: 'record',
    description: 'Половина карт помечена словом «здесь».',
    sectorId: 'sector-soft-bark',
    locationId: 'loc-frost-spiral',
    rarity: 'common',
    sceneLabel: 'Записать страницы атласа',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-orbit-chime',
    name: 'Колокольчик маяка',
    category: 'relic',
    description: 'Металлический колокольчик, который звенит, когда рядом проходит корабль.',
    sectorId: 'sector-second-orbit',
    locationId: 'loc-orbit-beacon',
    rarity: 'common',
    sceneLabel: 'Послушать сигнал маяка',
    discoveryCondition: 'scene-option',
  },
  {
    id: 'art-orbit-chart',
    name: 'Карта маяка',
    category: 'record',
    description: 'Карта, на которой отмечены станции, где Дерево уже бывало.',
    sectorId: 'sector-second-orbit',
    locationId: 'loc-orbit-beacon',
    rarity: 'uncommon',
    sceneLabel: 'Проверить панель маяка',
    discoveryCondition: 'scene-option',
  },
];

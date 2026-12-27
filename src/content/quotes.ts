// Rozitta's lines. Content only: no logic here. Tone rules: observational, grumpy-but-kind,
// never blaming, never mentioning missed days, debts or damage.

export const ROZITTA_LINES = {
  introWelcome:
    'Привет, ночной офицер. Я Розитта, архивариус этого Дерева. Ночью тут тихо, и записи сами себя не подпишут.',
  introAskName: 'Как к тебе обращаться? Можно пропустить, Дерево не обидится.',
  introMeetCrew: 'Знакомься. Это {name}. Пока стесняется, но уже тянется к тёплому свету.',
  bridgeGreeting: 'С возвращением. Архив на месте.',
  bridgeFirstVisit: 'Это мостик, наш главный экран: отсюда видно весь корабль. Начнём с малого: посмотри на экипаж.',
  crewEmpty: 'Экипаж пока пуст. Я всё ещё ищу первого йози.',
  systemLocked: 'Эта часть Дерева ещё спит. Скоро оживёт.',
  saveRecovered:
    'Архив не читался, поэтому я отложила его копию в сторону. Начнём новый, старое не потеряно.',
  storageUnavailable:
    'Браузер не разрешил сохранение. Игра работает, но архив не сохранится между визитами.',
  saveError: 'Не получилось записать архив. Проверь место в браузере и попробуй ещё раз.',
  replicatorIntro: 'Выбирай, что хочешь. Кухня Дерева готовит без спешки.',
  replicatorUnknown: 'Такого рецепта в архиве нет. Выбери что-нибудь из списка.',
  recirculationIntro: 'Бак на месте. Нажми, когда захочешь, Дерево поделится.',
  watchIntro: 'Смена подходит к концу. Передать вахту? Можно и подождать, Дерево подождёт.',
  watchConfirm: 'Передать вахту и закончить смену?',
  watchDone: 'Вахта передана. Архив на месте. Звёздная карта твоя, отдыхай.',
  holodeckIntro: 'Перерыв — не обязанность. Можно подышать минуту-другую, Дерево не против.',
  holodeckRunning: 'Тихо. Дерево шумит где-то далеко.',
  holodeckDone: 'Перерыв окончен. Если захочешь, можно ещё.',
  mapIntro: 'Карта сектора перед тобой. Выбери точку, я присмотрю за архивом.',
  unknownLocation: 'Такой точки на карте нет.',
  unknownArtifact: 'Такой находки в архиве нет.',
  artifactNotHere: 'Эта находка в другой точке. Выбери её на карте.',
  journalIntro: 'Вот архив. Всё, что нашли, остаётся здесь.',
} as const;

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

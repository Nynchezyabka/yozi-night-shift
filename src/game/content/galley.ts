// Камбуз Дерева: four quick crew actions (03 «Камбуз Дерева и очаг»). Content only.
// Descriptions are flavour: no nutrition, portions, weights or ratings.
export type GalleyItemId = 'warm_drink' | 'quick_snack' | 'hearty_meal' | 'fresh_water';

export interface GalleyItemDef {
  id: GalleyItemId;
  label: string;
  hint: string;
  description: string;
}

export const GALLEY_ITEMS: readonly GalleyItemDef[] = [
  {
    id: 'warm_drink',
    label: 'Что-то тёплое',
    hint: 'Заварить чай или приготовить бульон',
    description: 'Медный чайник на очаге, пар над кружкой.',
  },
  {
    id: 'quick_snack',
    label: 'Быстрый перекус',
    hint: 'Ягоды, сухарики или небольшой бутерброд',
    description: 'Что-нибудь лёгкое, чтобы руки были заняты, пока Дерево шумит.',
  },
  {
    id: 'hearty_meal',
    label: 'Плотная тарелка',
    hint: 'Сытное блюдо для экипажа',
    description: 'Томлёное на медленном огне, для долгой вахты.',
  },
  {
    id: 'fresh_water',
    label: 'Свежая вода',
    hint: 'Чистая вода из корабельного источника',
    description: 'Прохладная, прозрачная, из источника у корней.',
  },
];

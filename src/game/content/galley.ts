// Камбуз Дерева: four warm buttons. Each press is a real diary record (meal or drink) with the current time.
// Descriptions are flavour: no nutrition, portions, weights or ratings. No research points for food (ред. 4, D-097).
import type { MealCategory } from '../types';

export type GalleyItemId = 'warm_drink' | 'quick_snack' | 'hearty_meal' | 'fresh_water';

export interface GalleyItemDef {
  id: GalleyItemId;
  label: string;
  hint: string;
  description: string;
  category: MealCategory;
}

export const GALLEY_ITEMS: readonly GalleyItemDef[] = [
  {
    id: 'warm_drink',
    label: 'Что-то тёплое',
    hint: 'Чай, какао или бульон',
    description: 'Медный чайник на очаге, пар над кружкой.',
    category: 'drink',
  },
  {
    id: 'quick_snack',
    label: 'Перекус',
    hint: 'Бутерброд, фрукт или печенье',
    description: 'Что-нибудь лёгкое, чтобы руки были заняты, пока Дерево шумит.',
    category: 'snack',
  },
  {
    id: 'hearty_meal',
    label: 'Сытная еда',
    hint: 'Обед или горячее',
    description: 'Томлёное на медленном огне, для долгой вахты.',
    category: 'dish',
  },
  {
    id: 'fresh_water',
    label: 'Вода',
    hint: 'Стакан воды',
    description: 'Чистая вода из корабельного источника.',
    category: 'drink',
  },
];

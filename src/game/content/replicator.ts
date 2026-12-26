// Replicator content. Descriptions are flavour only: no calories, portions, weights or quality ratings (03).
export type RecipeCategory = 'snack' | 'dish' | 'drink';

export interface RecipeDef {
  id: string;
  name: string;
  category: RecipeCategory;
  description: string;
}

export const RECIPE_CATEGORIES: readonly { key: RecipeCategory; label: string }[] = [
  { key: 'snack', label: 'Перекус' },
  { key: 'dish', label: 'Блюдо' },
  { key: 'drink', label: 'Напиток' },
];

export const RECIPES: readonly RecipeDef[] = [
  {
    id: 'recipe-glow-berries',
    name: 'Светлячковые ягоды',
    category: 'snack',
    description: 'Маленькие ягоды, которые чуть светятся в темноте.',
  },
  {
    id: 'recipe-mint-flatbread',
    name: 'Лепёшка с мятой',
    category: 'snack',
    description: 'Тёплая, с хрустящим краем и зелёным ароматом.',
  },
  {
    id: 'recipe-night-mushroom-soup',
    name: 'Суп из ночного гриба',
    category: 'dish',
    description: 'Тёплый, с мягким грибным вкусом. Рецепт Розитты.',
  },
  {
    id: 'recipe-root-stew',
    name: 'Рагу из корней Дерева',
    category: 'dish',
    description: 'Томлёное на медленном огне, для долгой вахты.',
  },
  {
    id: 'recipe-hot-water-mint',
    name: 'Кипяток с мятой',
    category: 'drink',
    description: 'Горячая вода с листиком мяты.',
  },
  {
    id: 'recipe-bark-tea',
    name: 'Тихий чай из коры',
    category: 'drink',
    description: 'С древесной ноткой. Пьётся без спешки.',
  },
];

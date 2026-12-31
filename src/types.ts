export type TabId = 'receitas' | 'casa' | 'lista' | 'favoritos' | 'guia' | 'pedidos';

export type DrinkCategory = 'alcoolico' | 'sem-alcool';

export type Difficulty = 'Fácil' | 'Médio' | 'Elaborado';

export type IngredientCategory = 'destilados' | 'frutas' | 'mixers' | 'despensa';

export type GlassStyle =
  | 'rocks'
  | 'highball'
  | 'coupe'
  | 'wine'
  | 'copper'
  | 'margarita'
  | 'hurricane';

export interface IngredientItem {
  id: string;
  name: string;
  category: IngredientCategory;
  defaultUnit: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  amount: number;
  unit: string;
  note?: string;
  optional?: boolean;
}

export interface RecipeStep {
  title: string;
  instruction: string;
  tip?: string;
  timerSeconds?: number;
}

export interface DrinkRecipe {
  id: string;
  name: string;
  subtitle: string;
  category: DrinkCategory;
  style: string;
  glass: string;
  glassStyle: GlassStyle;
  accentHex: string;
  accentSoftLight: string;
  accentSoftDark: string;
  prepMinutes: number;
  difficulty: Difficulty;
  abvLabel: string;
  iceType: string;
  image?: string;
  description: string;
  tastingNotes: string[];
  partyTip: string;
  counterpartId?: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export interface ShoppingItem {
  id: string;
  ingredientId?: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unit: string;
  checked: boolean;
  sources: string[];
}

export interface OrderItem {
  drinkId: string;
  drinkName: string;
  quantity: number;
  brand?: string;
}

export type SoldOutMode = 'sinalizar' | 'esconder';

export interface AvailabilityState {
  soldOutDrinkIds: string[];
  soldOutIngredientIds: string[];
  soldOutMode: SoldOutMode;
  updatedAt: string;
}


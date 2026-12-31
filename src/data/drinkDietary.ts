import { AvailabilityState, DrinkRecipe, OrderItem } from '../types';
import { INGREDIENT_MAP } from './ingredients';

export type RestrictionTagId = 'lactose' | 'cafeina' | 'gluten' | 'ovo' | 'mel';

export interface RestrictionTagMeta {
  id: RestrictionTagId;
  shortLabel: string;
  warningLabel: string;
  filterLabel: string;
  ingredientIds: Set<string>;
}

export const RESTRICTION_TAGS: RestrictionTagMeta[] = [
  {
    id: 'lactose',
    shortLabel: 'Lactose',
    warningLabel: 'Contém lactose',
    filterLabel: 'Sem lactose',
    ingredientIds: new Set([
      'baileys',
      'leite',
      'iogurte',
      'leite-condensado',
      'creme-leite',
      'sorvete-creme',
    ]),
  },
  {
    id: 'cafeina',
    shortLabel: 'Cafeína',
    warningLabel: 'Contém cafeína',
    filterLabel: 'Sem cafeína',
    ingredientIds: new Set([
      'licor-cafe',
      'graos-cafe',
      'cafe-espresso',
      'cafe-coado',
      'cha-preto',
      'cha-verde',
      'cha-mate',
      'matcha',
      'refrigerante-cola',
      'refrigerante-guarana',
      'chocolate-po',
    ]),
  },
  {
    id: 'gluten',
    shortLabel: 'Glúten',
    warningLabel: 'Contém glúten',
    filterLabel: 'Sem glúten',
    ingredientIds: new Set(['cerveja-pilsen']),
  },
  {
    id: 'ovo',
    shortLabel: 'Ovo',
    warningLabel: 'Contém clara de ovo',
    filterLabel: 'Sem ovo',
    ingredientIds: new Set(['clara-ovo']),
  },
  {
    id: 'mel',
    shortLabel: 'Mel',
    warningLabel: 'Contém mel',
    filterLabel: 'Sem mel',
    ingredientIds: new Set(['mel']),
  },
];

export type DietaryFilterId = 'lactose' | 'cafeina' | 'gluten' | 'ovo' | 'vegano';

export const DIETARY_FILTER_OPTIONS: Array<{ id: DietaryFilterId; label: string }> = [
  { id: 'lactose', label: 'Sem lactose' },
  { id: 'cafeina', label: 'Sem cafeína' },
  { id: 'gluten', label: 'Sem glúten' },
  { id: 'ovo', label: 'Sem ovo' },
  { id: 'vegano', label: 'Vegano' },
];

export function getDrinkRestrictions(drink: DrinkRecipe): RestrictionTagMeta[] {
  const presentIds = new Set(drink.ingredients.map((i) => i.ingredientId));
  return RESTRICTION_TAGS.filter((tag) => {
    for (const ingId of tag.ingredientIds) {
      if (presentIds.has(ingId)) return true;
    }
    return false;
  });
}

export function getDrinkRestrictionIds(drink: DrinkRecipe): Set<RestrictionTagId> {
  return new Set(getDrinkRestrictions(drink).map((t) => t.id));
}

export function matchesDietaryFilters(
  drink: DrinkRecipe,
  activeFilters: Set<DietaryFilterId>
): boolean {
  if (activeFilters.size === 0) return true;
  const present = getDrinkRestrictionIds(drink);
  for (const filter of activeFilters) {
    if (filter === 'vegano') {
      if (present.has('lactose') || present.has('ovo') || present.has('mel')) {
        return false;
      }
    } else if (present.has(filter)) {
      return false;
    }
  }
  return true;
}

export function getDrinkSoldOutReason(
  drink: DrinkRecipe,
  availability: AvailabilityState
): { soldOut: boolean; reason: string | null; missingIngredients: string[] } {
  if (availability.soldOutDrinkIds.includes(drink.id)) {
    return {
      soldOut: true,
      reason: 'Marcada como esgotada',
      missingIngredients: [],
    };
  }
  if (availability.soldOutIngredientIds.length === 0) {
    return { soldOut: false, reason: null, missingIngredients: [] };
  }
  const missingSet = new Set(availability.soldOutIngredientIds);
  const missingIngredients = drink.ingredients
    .filter((ing) => !ing.optional && missingSet.has(ing.ingredientId))
    .map((ing) => INGREDIENT_MAP[ing.ingredientId]?.name || ing.ingredientId);

  if (missingIngredients.length > 0) {
    return {
      soldOut: true,
      reason:
        missingIngredients.length === 1
          ? `Sem ${missingIngredients[0].toLowerCase()}`
          : `Faltam: ${missingIngredients.map((n) => n.toLowerCase()).join(', ')}`,
      missingIngredients,
    };
  }
  return { soldOut: false, reason: null, missingIngredients: [] };
}

export function formatOrderItemLabel(item: OrderItem): string {
  const qtyPrefix = item.quantity > 1 ? `${item.quantity}× ` : '';
  const brandSuffix = item.brand ? ` (${item.brand})` : '';
  return `${qtyPrefix}${item.drinkName}${brandSuffix}`;
}

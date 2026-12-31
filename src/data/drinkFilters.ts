import { Difficulty, DrinkRecipe } from '../types';

export type FlavorFilter =
  | 'todos'
  | 'citrico'
  | 'refrescante'
  | 'frutado'
  | 'doce'
  | 'cremoso'
  | 'herbal'
  | 'amargo'
  | 'picante'
  | 'torrado';

export type StrengthFilter = 'todos' | 'zero' | 'leve' | 'medio' | 'forte';

export type OccasionFilter =
  | 'todas'
  | 'verao'
  | 'festa'
  | 'churrasco'
  | 'brunch'
  | 'inverno';

export type TimeFilter = 'todos' | '3min' | '5min';

export interface FilterOption<T extends string> {
  id: T;
  label: string;
}

export const FLAVOR_OPTIONS: FilterOption<FlavorFilter>[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'citrico', label: 'Cítrico' },
  { id: 'refrescante', label: 'Refrescante' },
  { id: 'frutado', label: 'Frutado' },
  { id: 'doce', label: 'Doce' },
  { id: 'cremoso', label: 'Cremoso' },
  { id: 'herbal', label: 'Herbal' },
  { id: 'amargo', label: 'Amargo' },
  { id: 'picante', label: 'Picante' },
  { id: 'torrado', label: 'Café e torrado' },
];

export const STRENGTH_OPTIONS: FilterOption<StrengthFilter>[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'zero', label: 'Zero (0%)' },
  { id: 'leve', label: 'Leve (até 12%)' },
  { id: 'medio', label: 'Médio (13–20%)' },
  { id: 'forte', label: 'Forte (21%+)' },
];

export const OCCASION_OPTIONS: FilterOption<OccasionFilter>[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'verao', label: 'Verão e piscina' },
  { id: 'festa', label: 'Festa e noite' },
  { id: 'churrasco', label: 'Churrasco' },
  { id: 'brunch', label: 'Brunch e tarde' },
  { id: 'inverno', label: 'Noite fria' },
];

export const DIFFICULTY_OPTIONS: Array<'todas' | Difficulty> = [
  'todas',
  'Fácil',
  'Médio',
  'Elaborado',
];

export const TIME_OPTIONS: FilterOption<TimeFilter>[] = [
  { id: 'todos', label: 'Qualquer tempo' },
  { id: '3min', label: 'Até 3 min' },
  { id: '5min', label: 'Até 5 min' },
];

export function parseAbv(abvLabel: string): number {
  const cleaned = abvLabel.replace(',', '.');
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  return match ? Number.parseFloat(match[1]) : 0;
}

export function matchesStrength(drink: DrinkRecipe, strength: StrengthFilter): boolean {
  if (strength === 'todos') return true;
  const abv = parseAbv(drink.abvLabel);
  if (strength === 'zero') return drink.category === 'sem-alcool' || abv === 0;
  if (strength === 'leve') return abv > 0 && abv <= 12;
  if (strength === 'medio') return abv > 12 && abv <= 20;
  if (strength === 'forte') return abv > 20;
  return true;
}

function getSearchBlob(drink: DrinkRecipe): string {
  return [
    drink.name,
    drink.subtitle,
    drink.style,
    drink.iceType,
    drink.description,
    ...drink.tastingNotes,
  ]
    .join(' ')
    .toLowerCase();
}

const FLAVOR_KEYWORDS: Record<Exclude<FlavorFilter, 'todos'>, string[]> = {
  citrico: ['cítrico', 'ácido', 'limão', 'tangerina', 'yuzu', 'limes', 'salino', 'margarita', 'sour', 'limonada'],
  refrescante: ['refrescante', 'fresco', 'leve', 'borbulhante', 'efervescente', 'gelado', 'tônica', 'spritz', 'água aromatizada'],
  frutado: ['frutado', 'tropical', 'suculento', 'manga', 'maracujá', 'morango', 'abacaxi', 'framboesa', 'pêssego', 'tiki', 'suco', 'frozen'],
  doce: ['doce', 'sobremesa', 'baunilha', 'caramelo', 'mel', 'xarope', 'sedoso', 'suave'],
  cremoso: ['cremoso', 'batida', 'milkshake', 'smoothie', 'sorvete', 'leite', 'coco', 'aveludado'],
  herbal: ['herbal', 'menta', 'hortelã', 'alecrim', 'manjericão', 'floral', 'aromático', 'botânica', 'matcha', 'chá'],
  amargo: ['amargo', 'seco', 'aperitivo', 'campari', 'negroni', 'vermute', 'digestivo', 'tônica'],
  picante: ['picante', 'especiado', 'gengibre', 'pimenta', 'canela', 'cravo', 'cardamomo', 'mule'],
  torrado: ['torrado', 'café', 'espresso', 'cacau', 'chocolate', 'amadeirado', 'defumado', 'intenso', 'bourbon', 'whisky'],
};

export function matchesFlavor(drink: DrinkRecipe, flavor: FlavorFilter): boolean {
  if (flavor === 'todos') return true;
  const blob = getSearchBlob(drink);
  const words = FLAVOR_KEYWORDS[flavor];
  return words.some((word) => blob.includes(word));
}

const OCCASION_KEYWORDS: Record<Exclude<OccasionFilter, 'todas'>, string[]> = {
  verao: ['refrescante', 'tropical', 'frozen', 'limonada', 'spritz', 'tônica', 'água aromatizada', 'tiki', 'suco', 'britado', 'borbulhante', 'fresco'],
  festa: ['festivo', 'visual', 'camadas', 'martini', 'highball', 'spritz', 'mule', 'espumante', 'clássico mexido', 'aperitivo', 'café alcoólico'],
  churrasco: ['caipirinha', 'caipiroska', 'cerveja', 'batida', 'jarra', 'limonada', 'refresco', 'salgado', 'cítrico macerado', 'vinho', 'regional'],
  brunch: ['chá gelado', 'kombucha', 'soda', 'café gelado', 'matcha', 'milkshake', 'smoothie', 'suco', 'espumante', 'floral', 'spritz zero', 'spritz sem álcool'],
  inverno: ['quente', 'amadeirado', 'defumado', 'torrado', 'cacau', 'sobremesa', 'digestivo', 'encorpado', 'especiado', 'intenso', 'café'],
};

export function matchesOccasion(drink: DrinkRecipe, occasion: OccasionFilter): boolean {
  if (occasion === 'todas') return true;
  const blob = getSearchBlob(drink);
  const abv = parseAbv(drink.abvLabel);
  if (occasion === 'inverno' && (drink.iceType.toLowerCase().includes('quente') || abv >= 24)) {
    return true;
  }
  if (occasion === 'brunch' && abv > 0 && abv <= 10) {
    return true;
  }
  return OCCASION_KEYWORDS[occasion].some((word) => blob.includes(word));
}

export function matchesTime(drink: DrinkRecipe, time: TimeFilter): boolean {
  if (time === 'todos') return true;
  if (time === '3min') return drink.prepMinutes <= 3;
  if (time === '5min') return drink.prepMinutes <= 5;
  return true;
}

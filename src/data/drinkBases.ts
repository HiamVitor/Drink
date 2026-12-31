import { DrinkCategory, DrinkRecipe, IngredientCategory } from '../types';

export type DrinkBaseId =
  | 'cachaca'
  | 'vodka'
  | 'gin'
  | 'whisky'
  | 'rum'
  | 'tequila'
  | 'aperitivo'
  | 'vinho-cerveja'
  | 'saque-licores'
  | 'mocktail'
  | 'soda-italiana'
  | 'limonada'
  | 'suco-natural'
  | 'cha-gelado'
  | 'cafe-matcha'
  | 'cremoso-shake';

export interface DrinkBaseInfo {
  id: DrinkBaseId;
  label: string;
  category: DrinkCategory;
  description: string;
  shoppingCategory: IngredientCategory;
  defaultUnit: string;
  /** Brands/flavors commonly found in Brazil */
  variants: Array<{ name: string; shoppingLabel: string; styleNote: string }>;
  /** Search aliases so typing a brand or flavor finds matching drinks */
  aliases: string[];
}

export const DRINK_BASES: DrinkBaseInfo[] = [
  {
    id: 'cachaca',
    label: 'Cachaça',
    category: 'alcoolico',
    description: 'Caipirinhas, batidas e clássicos brasileiros com cachaça branca ou envelhecida.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: '51', shoppingLabel: 'Cachaça 51', styleNote: 'Clássica para caipirinha' },
      { name: 'Velho Barreiro', shoppingLabel: 'Cachaça Velho Barreiro', styleNote: 'Popular e suave' },
      { name: 'Ypióca Prata', shoppingLabel: 'Cachaça Ypióca Prata', styleNote: 'Ótima para batidas' },
      { name: 'Seleta', shoppingLabel: 'Cachaça Seleta', styleNote: 'Envelhecida em umburana' },
      { name: 'Salinas', shoppingLabel: 'Cachaça Salinas', styleNote: 'Artesanal mineira' },
      { name: 'Germana', shoppingLabel: 'Cachaça Germana', styleNote: 'Notas amadeiradas' },
    ],
    aliases: ['51', 'velho barreiro', 'ypioca', 'seleta', 'salinas', 'germana', 'pinga', 'aguardente', 'cana'],
  },
  {
    id: 'vodka',
    label: 'Vodka',
    category: 'alcoolico',
    description: 'Drinks limpos, cítricos, caipiroskas, mules e cafés com vodka pura ou saborizada.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Smirnoff', shoppingLabel: 'Vodka Smirnoff', styleNote: 'Versátil para festas' },
      { name: 'Intencion', shoppingLabel: 'Vodka Intencion', styleNote: 'Custo-benefício popular' },
      { name: 'Vodka Citrus', shoppingLabel: 'Vodka Citrus', styleNote: 'Toque de limão e laranja' },
      { name: 'Absolut', shoppingLabel: 'Vodka Absolut', styleNote: 'Pura e macia' },
      { name: 'Orloff', shoppingLabel: 'Vodka Orloff', styleNote: 'Clássica para caipiroska' },
      { name: 'Skyy', shoppingLabel: 'Vodka Skyy', styleNote: 'Perfil neutro e leve' },
      { name: 'Askov', shoppingLabel: 'Vodka Askov', styleNote: 'Econômica para batidas' },
    ],
    aliases: ['smirnoff', 'intencion', 'intention', 'citrus', 'citros', 'absolut', 'orloff', 'skyy', 'askov', 'vodca'],
  },
  {
    id: 'gin',
    label: 'Gin',
    category: 'alcoolico',
    description: 'Gin tônicas aromáticos, sours cítricos e clássicos botânicos.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Tanqueray', shoppingLabel: 'Gin Tanqueray', styleNote: 'Clássico seco e cítrico' },
      { name: 'Beefeater', shoppingLabel: 'Gin Beefeater', styleNote: 'Equilibrado e versátil' },
      { name: 'Bombay Sapphire', shoppingLabel: 'Gin Bombay Sapphire', styleNote: 'Notas florais suaves' },
      { name: "Gordon's", shoppingLabel: "Gin Gordon's", styleNote: 'Ótimo para festas' },
      { name: 'Seagers', shoppingLabel: 'Gin Seagers', styleNote: 'Tradicional brasileiro' },
      { name: 'Gin Tropical', shoppingLabel: 'Gin saborizado Tropical', styleNote: 'Aroma frutado pronto' },
    ],
    aliases: ['tanqueray', 'beefeater', 'bombay', 'gordons', 'seagers', 'botanico', 'dry gin'],
  },
  {
    id: 'whisky',
    label: 'Whisky & Bourbon',
    category: 'alcoolico',
    description: 'Old Fashioned, sours, mules e highballs com whisky escocês ou bourbon americano.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Johnnie Walker Red', shoppingLabel: 'Whisky Johnnie Walker Red Label', styleNote: 'Ótimo para highball' },
      { name: 'Johnnie Walker Black', shoppingLabel: 'Whisky Johnnie Walker Black Label', styleNote: 'Levemente defumado' },
      { name: "Jack Daniel's", shoppingLabel: "Whisky Jack Daniel's", styleNote: 'Doce e amadeirado' },
      { name: "Ballantine's", shoppingLabel: "Whisky Ballantine's", styleNote: 'Suave e equilibrado' },
      { name: 'Old Parr', shoppingLabel: 'Whisky Old Parr', styleNote: 'Encorpado para gelo' },
      { name: 'Jim Beam', shoppingLabel: 'Bourbon Jim Beam', styleNote: 'Ideal para Old Fashioned' },
      { name: 'Jameson', shoppingLabel: 'Whisky Jameson', styleNote: 'Clássico para Irish Coffee' },
    ],
    aliases: ['whiskey', 'bourbon', 'scotch', 'johnnie', 'red label', 'black label', 'jack daniels', 'ballantines', 'old parr', 'jim beam', 'jameson'],
  },
  {
    id: 'rum',
    label: 'Rum',
    category: 'alcoolico',
    description: 'Mojitos, daiquiris, piña colada, cuba libre e receitas tropicais tiki.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Bacardí Carta Blanca', shoppingLabel: 'Rum Bacardí Carta Blanca', styleNote: 'Ideal para mojito' },
      { name: 'Bacardí Carta Oro', shoppingLabel: 'Rum Bacardí Carta Oro', styleNote: 'Toque de caramelo' },
      { name: 'Montilla Cristal', shoppingLabel: 'Rum Montilla Cristal', styleNote: 'Clássico custo-benefício' },
      { name: 'Havana Club', shoppingLabel: 'Rum Havana Club', styleNote: 'Autêntico cubano' },
      { name: 'Captain Morgan', shoppingLabel: 'Rum Captain Morgan Spiced', styleNote: 'Especiado com baunilha' },
    ],
    aliases: ['bacardi', 'montilla', 'havana', 'captain morgan', 'spiced', 'carta blanca', 'carta oro'],
  },
  {
    id: 'tequila',
    label: 'Tequila & Mezcal',
    category: 'alcoolico',
    description: 'Margaritas, palomas, tequila sunrise e versões defumadas com mezcal.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'José Cuervo Especial', shoppingLabel: 'Tequila José Cuervo Especial', styleNote: 'Ouro para drinks' },
      { name: 'José Cuervo Silver', shoppingLabel: 'Tequila José Cuervo Silver', styleNote: 'Prata para margarita' },
      { name: 'Don Julio Blanco', shoppingLabel: 'Tequila Don Julio Blanco', styleNote: 'Fina e aromática' },
      { name: 'Sauza', shoppingLabel: 'Tequila Sauza', styleNote: 'Fácil de encontrar' },
      { name: 'El Jimador', shoppingLabel: 'Tequila El Jimador', styleNote: '100% agave' },
    ],
    aliases: ['jose cuervo', 'cuervo', 'don julio', 'sauza', 'el jimador', 'agave', 'mezcal'],
  },
  {
    id: 'aperitivo',
    label: 'Aperitivos & Spritz',
    category: 'alcoolico',
    description: 'Negroni, Aperol Spritz, Garibaldi, Boulevardier e drinks amargos ou leves.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Campari', shoppingLabel: 'Campari', styleNote: 'Amargo rubi clássico' },
      { name: 'Aperol', shoppingLabel: 'Aperol', styleNote: 'Leve e alaranjado' },
      { name: 'Martini Rosso', shoppingLabel: 'Vermute Martini Rosso', styleNote: 'Tinto doce aromático' },
      { name: 'Cinzano', shoppingLabel: 'Vermute Cinzano Rosso', styleNote: 'Tradicional italiano' },
      { name: 'Fernet-Branca', shoppingLabel: 'Fernet-Branca', styleNote: 'Intenso com cola' },
    ],
    aliases: ['campari', 'aperol', 'martini', 'cinzano', 'vermute', 'fernet', 'bitter', 'spritz'],
  },
  {
    id: 'vinho-cerveja',
    label: 'Vinhos & Cervejas',
    category: 'alcoolico',
    description: 'Sangrias, clericot, mimosas, micheladas e drinks leves com espumante.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Espumante Brut', shoppingLabel: 'Espumante Brut (Salton/Chandon)', styleNote: 'Base para spritz e mimosa' },
      { name: 'Vinho Tinto Seco', shoppingLabel: 'Vinho Tinto Seco leve', styleNote: 'Sangria e tinto de verano' },
      { name: 'Vinho Branco Seco', shoppingLabel: 'Vinho Branco Seco', styleNote: 'Clericot e sangria branca' },
      { name: 'Vinho Rosé', shoppingLabel: 'Vinho Rosé', styleNote: 'Spritz frutado' },
      { name: 'Cerveja Lager', shoppingLabel: 'Cerveja Pilsen/Lager (Corona/Heineken)', styleNote: 'Michelada e cozumel' },
    ],
    aliases: ['espumante', 'prosecco', 'chandon', 'salton', 'corona', 'heineken', 'budweiser', 'vinho', 'cerveja', 'lager', 'pilsen'],
  },
  {
    id: 'saque-licores',
    label: 'Saquê & Licores',
    category: 'alcoolico',
    description: 'Caipisaquês suaves, drinks de sobremesa e clássicos com licores aromáticos.',
    shoppingCategory: 'destilados',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Saquê Azuma Kirin', shoppingLabel: 'Saquê Azuma Kirin', styleNote: 'Leve para caipisaquê' },
      { name: 'Licor 43', shoppingLabel: 'Licor 43', styleNote: 'Baunilha para carajillo' },
      { name: 'Cointreau', shoppingLabel: 'Licor Cointreau', styleNote: 'Laranja premium' },
      { name: 'Baileys', shoppingLabel: 'Licor Baileys', styleNote: 'Creme irlandês gelado' },
      { name: 'Kahlúa', shoppingLabel: 'Licor de café Kahlúa', styleNote: 'Base de espresso martini' },
      { name: 'Disaronno', shoppingLabel: 'Amaretto Disaronno', styleNote: 'Sabor de amêndoas' },
    ],
    aliases: ['azuma', 'saque', 'sake', 'cointreau', 'licor 43', 'baileys', 'kahlua', 'disaronno', 'amaretto', 'conhaque', 'brandy'],
  },

  // Bases Sem Álcool
  {
    id: 'mocktail',
    label: 'Mocktails & Tônicas',
    category: 'sem-alcool',
    description: 'Versões zero álcool de clássicos de bar com tônica, gengibre e botânicos.',
    shoppingCategory: 'mixers',
    defaultUnit: 'lata/garrafa',
    variants: [
      { name: 'Schweppes Tônica', shoppingLabel: 'Água Tônica Schweppes', styleNote: 'Seca e equilibrada' },
      { name: 'Antarctica Tônica', shoppingLabel: 'Água Tônica Antarctica', styleNote: 'Clássica e intensa' },
      { name: 'Fever-Tree', shoppingLabel: 'Água Tônica Fever-Tree', styleNote: 'Botânica artesanal' },
      { name: 'Água com gás Crystal', shoppingLabel: 'Água com gás', styleNote: 'Leve para spritz zero' },
      { name: 'Ginger Beer sem álcool', shoppingLabel: 'Ginger Beer sem álcool', styleNote: 'Base do mule zero' },
    ],
    aliases: ['schweppes', 'antarctica', 'fever-tree', 'tonica', 'ginger beer', 'zero alcool', 'mocktail', 'spritz zero'],
  },
  {
    id: 'soda-italiana',
    label: 'Sodas Italianas',
    category: 'sem-alcool',
    description: 'Bebidas coloridas e borbulhantes com xaropes de frutas e especiarias.',
    shoppingCategory: 'despensa',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Xarope Monin', shoppingLabel: 'Xarope Monin (morango/maçã verde)', styleNote: 'Referência profissional' },
      { name: 'Xarope 1883', shoppingLabel: 'Xarope Maison Routin 1883', styleNote: 'Sabor concentrado' },
      { name: 'Xarope Giffard', shoppingLabel: 'Xarope Giffard', styleNote: 'Ótimo para lavanda e pêssego' },
      { name: 'H2OH! Limão', shoppingLabel: 'H2OH! ou água com gás saborizada', styleNote: 'Base prática em casa' },
    ],
    aliases: ['monin', '1883', 'giffard', 'xarope', 'soda', 'italiana', 'h2oh'],
  },
  {
    id: 'limonada',
    label: 'Limonadas & Águas',
    category: 'sem-alcool',
    description: 'Limonadas artesanais, suíça cremosa e águas aromatizadas sem açúcar.',
    shoppingCategory: 'frutas',
    defaultUnit: 'un.',
    variants: [
      { name: 'Limão-tahiti', shoppingLabel: 'Limão-tahiti fresco', styleNote: 'Mais ácido e versátil' },
      { name: 'Limão-siciliano', shoppingLabel: 'Limão-siciliano fresco', styleNote: 'Aroma floral delicado' },
      { name: 'Água de coco', shoppingLabel: 'Água de coco (Kero Coco/Natural)', styleNote: 'Base hidratante' },
      { name: 'Hortelã & Pepino', shoppingLabel: 'Hortelã e pepino japonês', styleNote: 'Aroma de spa' },
    ],
    aliases: ['limonada', 'suica', 'kero coco', 'agua aromatizada', 'tahiti', 'siciliano'],
  },
  {
    id: 'suco-natural',
    label: 'Sucos Naturais',
    category: 'sem-alcool',
    description: 'Combinações tropicais brasileiras de frutas frescas e energéticos naturais.',
    shoppingCategory: 'mixers',
    defaultUnit: 'caixa/garrafa',
    variants: [
      { name: 'Natural One', shoppingLabel: 'Suco Natural One', styleNote: '100% fruta refrigerado' },
      { name: 'Do Bem', shoppingLabel: 'Suco Do Bem', styleNote: 'Integral prático' },
      { name: 'Del Valle', shoppingLabel: 'Suco Del Valle', styleNote: 'Variedade de sabores' },
      { name: 'Polpa congelada', shoppingLabel: 'Polpas de frutas congeladas', styleNote: 'Açaí, acerola e caju' },
    ],
    aliases: ['natural one', 'do bem', 'del valle', 'polpa', 'suco', 'acai', 'caju'],
  },
  {
    id: 'cha-gelado',
    label: 'Chás & Kombucha',
    category: 'sem-alcool',
    description: 'Chá mate, hibisco, chá verde, camomila e kombuchas borbulhantes.',
    shoppingCategory: 'mixers',
    defaultUnit: 'garrafa',
    variants: [
      { name: 'Matte Leão', shoppingLabel: 'Matte Leão (natural ou limão)', styleNote: 'Clássico das praias' },
      { name: 'Lipton Ice Tea', shoppingLabel: 'Lipton Ice Tea (pêssego/limão)', styleNote: 'Pronto e leve' },
      { name: 'Feel Good', shoppingLabel: 'Chá Feel Good', styleNote: 'Zero açúcar' },
      { name: 'Kombucha artesanal', shoppingLabel: 'Kombucha natural gelada', styleNote: 'Fermentada com gás' },
      { name: 'Hibisco em flor', shoppingLabel: 'Chá de hibisco a granel', styleNote: 'Cor rubi marcante' },
    ],
    aliases: ['matte leao', 'mate', 'lipton', 'feel good', 'kombucha', 'hibisco', 'cha'],
  },
  {
    id: 'cafe-matcha',
    label: 'Cafés & Matcha',
    category: 'sem-alcool',
    description: 'Iced lattes, cold brew, espresso tônica, matcha e chocolates especiais.',
    shoppingCategory: 'mixers',
    defaultUnit: 'pacote/lata',
    variants: [
      { name: 'Espresso em grão/cápsula', shoppingLabel: 'Café espresso (Nespresso/Orfeu)', styleNote: 'Crema encorpada' },
      { name: 'Cold Brew pronto', shoppingLabel: 'Cold Brew gelado', styleNote: 'Menos acidez' },
      { name: 'Matcha culinário', shoppingLabel: 'Matcha em pó', styleNote: 'Para latte e tônica' },
      { name: 'Leite de aveia', shoppingLabel: 'Leite de aveia barista', styleNote: 'Textura sedosa' },
    ],
    aliases: ['nespresso', 'orfeu', 'starbucks', 'espresso', 'cold brew', 'matcha', 'cafe', 'chocolate', 'mocha', 'latte'],
  },
  {
    id: 'cremoso-shake',
    label: 'Cremosos & Shakes',
    category: 'sem-alcool',
    description: 'Piña colada zero, smoothies, mango lassi, vitaminas e milkshakes gelados.',
    shoppingCategory: 'despensa',
    defaultUnit: 'pote/caixa',
    variants: [
      { name: 'Sorvete de creme', shoppingLabel: 'Sorvete de creme/baunilha', styleNote: 'Base para milkshakes' },
      { name: 'Iogurte natural', shoppingLabel: 'Iogurte natural integral', styleNote: 'Base de lassi e smoothie' },
      { name: 'Leite de coco', shoppingLabel: 'Leite de coco (Sococo)', styleNote: 'Cremosidade tropical' },
      { name: 'Leite condensado', shoppingLabel: 'Leite condensado', styleNote: 'Batidas e cremes' },
    ],
    aliases: ['milkshake', 'shake', 'smoothie', 'lassi', 'vitamina', 'sococo', 'sorvete', 'cremoso', 'pina colada'],
  },
];

export const DRINK_BASE_MAP: Record<DrinkBaseId, DrinkBaseInfo> = Object.fromEntries(
  DRINK_BASES.map((base) => [base.id, base])
) as Record<DrinkBaseId, DrinkBaseInfo>;

export function getDrinkBaseId(drink: DrinkRecipe): DrinkBaseId {
  const ingIds = new Set(drink.ingredients.map((i) => i.ingredientId));
  const style = drink.style.toLowerCase();
  const name = drink.name.toLowerCase();

  if (drink.category === 'alcoolico') {
    if (ingIds.has('cachaca') || ingIds.has('cachaca-envelhecida')) return 'cachaca';
    if (ingIds.has('vodka')) return 'vodka';
    if (ingIds.has('gin')) return 'gin';
    if (ingIds.has('whisky') || ingIds.has('bourbon')) return 'whisky';
    if (ingIds.has('rum-branco') || ingIds.has('rum-escuro')) return 'rum';
    if (ingIds.has('tequila') || ingIds.has('tequila-reposado') || ingIds.has('mezcal')) return 'tequila';
    if (ingIds.has('campari') || ingIds.has('aperol') || ingIds.has('fernet')) return 'aperitivo';
    if (
      ingIds.has('vinho-tinto') ||
      ingIds.has('vinho-branco') ||
      ingIds.has('vinho-rose') ||
      ingIds.has('espumante') ||
      ingIds.has('cerveja-pilsen')
    ) {
      return 'vinho-cerveja';
    }
    return 'saque-licores';
  }

  // Non-alcoholic classification
  if (
    style.includes('milkshake') ||
    style.includes('smoothie') ||
    style.includes('cremoso') ||
    name.includes('milkshake') ||
    name.includes('smoothie') ||
    name.includes('lassi') ||
    name.includes('vitamina') ||
    name.includes('creme de cupuaçu')
  ) {
    return 'cremoso-shake';
  }
  if (
    style.includes('café') ||
    style.includes('matcha') ||
    name.includes('café') ||
    name.includes('espresso') ||
    name.includes('cold brew') ||
    name.includes('latte') ||
    name.includes('mocha') ||
    name.includes('macchiato') ||
    name.includes('affogato') ||
    name.includes('chocolate') ||
    name.includes('matcha')
  ) {
    return 'cafe-matcha';
  }
  if (style.includes('soda italiana') || style.includes('soda artesanal')) {
    return 'soda-italiana';
  }
  if (style.includes('chá') || style.includes('kombucha') || name.includes('chá') || name.includes('hibisco')) {
    return 'cha-gelado';
  }
  if (style.includes('limonada') || style.includes('água aromatizada') || name.includes('limonada')) {
    return 'limonada';
  }
  if (style.includes('suco') || name.includes('suco') || name.includes('refresco')) {
    return 'suco-natural';
  }
  return 'mocktail';
}

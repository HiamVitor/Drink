export const PHOTO_KEYS = {
  hero: './src/assets/images/hero_cocktail_bar_1798573700345.jpg',
  caipirinha: './src/assets/images/drink_caipirinha_1798573701145.jpg',
  negroni: './src/assets/images/drink_negroni_1798573701421.jpg',
  espresso: './src/assets/images/drink_espresso_martini_1798573703097.jpg',
  mojito: './src/assets/images/drink_mojito_zero_1798573701842.jpg',
  hibisco: './src/assets/images/drink_hibisco_spritz_1798573702145.jpg',
  margarita: './src/assets/images/drink_margarita_citrus_1798575333700.jpg',
  oldfashioned: './src/assets/images/drink_old_fashioned_amber_1798575335280.jpg',
  mule: './src/assets/images/drink_moscow_mule_copper_1798575334504.jpg',
  tropical: './src/assets/images/drink_pina_colada_tropical_1798575334032.jpg',
  berry: './src/assets/images/drink_berry_lemonade_rose_1798575334832.jpg',
  tonic: './src/assets/images/drink_cucumber_tonic_green_1798575336982.jpg',
} as const;

export type PhotoKey = Exclude<keyof typeof PHOTO_KEYS, 'hero'>;

export const ALL_OFFLINE_IMAGES: string[] = Object.values(PHOTO_KEYS);

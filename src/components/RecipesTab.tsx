import { useEffect, useMemo, useState } from 'react';
import { Ban, Bookmark, ChevronDown, Clock, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  DRINK_BASE_MAP,
  DRINK_BASES,
  DrinkBaseId,
  getDrinkBaseId,
} from '../data/drinkBases';
import {
  DIFFICULTY_OPTIONS,
  FLAVOR_OPTIONS,
  FlavorFilter,
  matchesFlavor,
  matchesOccasion,
  matchesStrength,
  matchesTime,
  OCCASION_OPTIONS,
  OccasionFilter,
  STRENGTH_OPTIONS,
  StrengthFilter,
  TIME_OPTIONS,
  TimeFilter,
} from '../data/drinkFilters';
import { getDrinkSoldOutReason } from '../data/drinkDietary';
import {
  AvailabilityState,
  Difficulty,
  DrinkCategory,
  DrinkRecipe,
  IngredientCategory,
} from '../types';
import { DrinkVisual } from './DrinkVisual';
import { PWAInstallButton } from './PWAInstallButton';

interface RecipesTabProps {
  drinks: DrinkRecipe[];
  pantryIds: Set<string>;
  favoriteIds: Set<string>;
  availability?: AvailabilityState;
  isAdmin?: boolean;
  onToggleSoldOutDrink?: (drinkId: string) => void;
  onOpenDrink: (drink: DrinkRecipe) => void;
  onToggleFavorite: (drinkId: string) => void;
  onAddMissingToShopping: (drink: DrinkRecipe) => void;
  onAddBrandToShopping: (label: string, category: IngredientCategory, unit: string) => void;
  onGoToPantry: () => void;
  onNotify: (message: string) => void;
}

type CategoryFilter = 'todos' | DrinkCategory;
type SortMode = 'destaque' | 'rapido' | 'match';

export function RecipesTab({
  drinks,
  pantryIds,
  favoriteIds,
  availability,
  isAdmin = false,
  onToggleSoldOutDrink,
  onOpenDrink,
  onToggleFavorite,
  onAddMissingToShopping,
  onAddBrandToShopping,
  onGoToPantry,
  onNotify,
}: RecipesTabProps) {
  const [category, setCategory] = useState<CategoryFilter>('todos');
  const [selectedBase, setSelectedBase] = useState<'todas' | DrinkBaseId>('todas');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('destaque');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [flavor, setFlavor] = useState<FlavorFilter>('todos');
  const [strength, setStrength] = useState<StrengthFilter>('todos');
  const [occasion, setOccasion] = useState<OccasionFilter>('todas');
  const [difficulty, setDifficulty] = useState<'todas' | Difficulty>('todas');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('todos');
  const [visibleCount, setVisibleCount] = useState(24);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const activeAdvancedCount =
    (flavor !== 'todos' ? 1 : 0) +
    (strength !== 'todos' ? 1 : 0) +
    (occasion !== 'todas' ? 1 : 0) +
    (difficulty !== 'todas' ? 1 : 0) +
    (timeFilter !== 'todos' ? 1 : 0);

  const clearAdvancedFilters = () => {
    setFlavor('todos');
    setStrength('todos');
    setOccasion('todas');
    setDifficulty('todas');
    setTimeFilter('todos');
  };

  // Map each drink id to its base id once
  const drinkBaseIds = useMemo(() => {
    const map: Record<string, DrinkBaseId> = {};
    for (const d of drinks) {
      map[d.id] = getDrinkBaseId(d);
    }
    return map;
  }, [drinks]);

  const baseCounts = useMemo(() => {
    const counts: Partial<Record<DrinkBaseId, number>> = {};
    for (const d of drinks) {
      const b = drinkBaseIds[d.id];
      counts[b] = (counts[b] || 0) + 1;
    }
    return counts;
  }, [drinks, drinkBaseIds]);

  const visibleBases = useMemo(
    () =>
      DRINK_BASES.filter(
        (b) => (category === 'todos' || b.category === category) && (baseCounts[b.id] || 0) > 0
      ),
    [category, baseCounts]
  );

  // Reset base selection if it doesn't belong to the newly chosen alcohol/non-alcohol category
  useEffect(() => {
    if (selectedBase !== 'todas' && category !== 'todos') {
      if (DRINK_BASE_MAP[selectedBase].category !== category) {
        setSelectedBase('todas');
      }
    }
  }, [category, selectedBase]);

  useEffect(() => {
    setVisibleCount(24);
  }, [category, selectedBase, query, sortBy, flavor, strength, occasion, difficulty, timeFilter]);

  const matchMap = useMemo(() => {
    const map: Record<string, { owned: number; total: number; missing: number }> = {};
    for (const d of drinks) {
      const required = d.ingredients.filter((i) => !i.optional);
      const owned = required.filter((i) => pantryIds.has(i.ingredientId)).length;
      map[d.id] = { owned, total: required.length, missing: required.length - owned };
    }
    return map;
  }, [drinks, pantryIds]);

  const normalizedQuery = query.trim().toLowerCase();

  // Detect if search query directly matches a base or brand (e.g. "intencion", "smirnoff", "citrus")
  const queryMatchedBase = useMemo(() => {
    if (!normalizedQuery || selectedBase !== 'todas') return null;
    return (
      DRINK_BASES.find(
        (b) =>
          (category === 'todos' || b.category === category) &&
          (b.label.toLowerCase().includes(normalizedQuery) ||
            b.aliases.some((a) => a.includes(normalizedQuery) || normalizedQuery.includes(a)))
      ) || null
    );
  }, [normalizedQuery, selectedBase, category]);

  const activeBaseInfo =
    selectedBase !== 'todas' ? DRINK_BASE_MAP[selectedBase] : queryMatchedBase;

  const filteredDrinks = useMemo(() => {
    const list = drinks.filter((d) => {
      if (category !== 'todos' && d.category !== category) return false;
      const baseId = drinkBaseIds[d.id];
      if (selectedBase !== 'todas' && baseId !== selectedBase) return false;
      if (!matchesFlavor(d, flavor)) return false;
      if (!matchesStrength(d, strength)) return false;
      if (!matchesOccasion(d, occasion)) return false;
      if (difficulty !== 'todas' && d.difficulty !== difficulty) return false;
      if (!matchesTime(d, timeFilter)) return false;
      if (!normalizedQuery) return true;

      const base = DRINK_BASE_MAP[baseId];
      const matchesBaseOrBrand =
        base.label.toLowerCase().includes(normalizedQuery) ||
        base.aliases.some((a) => a.includes(normalizedQuery) || normalizedQuery.includes(a)) ||
        base.variants.some((v) => v.name.toLowerCase().includes(normalizedQuery));

      return (
        matchesBaseOrBrand ||
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.subtitle.toLowerCase().includes(normalizedQuery) ||
        d.style.toLowerCase().includes(normalizedQuery) ||
        d.tastingNotes.some((n) => n.toLowerCase().includes(normalizedQuery))
      );
    });

    if (sortBy === 'rapido') {
      return [...list].sort((a, b) => a.prepMinutes - b.prepMinutes);
    }
    if (sortBy === 'match') {
      return [...list].sort((a, b) => {
        const ma = matchMap[a.id];
        const mb = matchMap[b.id];
        if (ma.missing !== mb.missing) return ma.missing - mb.missing;
        return mb.owned - ma.owned;
      });
    }
    return list;
  }, [
    drinks,
    category,
    selectedBase,
    normalizedQuery,
    sortBy,
    matchMap,
    drinkBaseIds,
    flavor,
    strength,
    occasion,
    difficulty,
    timeFilter,
  ]);

  const alcoholicCount = useMemo(
    () => drinks.filter((d) => d.category === 'alcoolico').length,
    [drinks]
  );
  const nonAlcoholicCount = drinks.length - alcoholicCount;
  const readyCount = useMemo(
    () => drinks.filter((d) => matchMap[d.id]?.missing === 0).length,
    [drinks, matchMap]
  );

  return (
    <div className="space-y-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-2">
        <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-4">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wide text-[#625E57] dark:text-[#A5A198]">
              Guia prático de coquetelaria · Com e sem álcool
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#161513] dark:text-[#F4F1EA]">
              Drinks bem feitos para qualquer hora da noite.
            </h1>
            <p className="text-base leading-relaxed text-[#524F49] dark:text-[#B5B1A8] max-w-md">
              Receitas separadas por bebida base (como vodka, gin, cachaça e opções zero álcool), com sugestões de marcas, cronômetro por etapa e lista de compras offline.
            </p>
          </div>

          <div className="pt-8 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGoToPantry}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Filtrar pelo que tenho</span>
              </button>
              <PWAInstallButton onNotify={onNotify} />
            </div>

            <div className="flex items-center gap-6 pt-4 border-t border-[#E3E1DA] dark:border-[#24242E] text-sm">
              <div>
                <p className="font-mono text-lg font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
                  {drinks.length}
                </p>
                <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">receitas testadas</p>
              </div>
              <div>
                <p className="font-mono text-lg font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
                  {nonAlcoholicCount}
                </p>
                <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">opções sem álcool</p>
              </div>
              <div>
                <p className="font-mono text-lg font-medium tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                  {readyCount}
                </p>
                <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">prontos em casa</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px] rounded-xl overflow-hidden bg-[#19191E]">
            {!heroImageFailed ? (
              <img
                src="./src/assets/images/hero_cocktail_bar_1798573700345.jpg"
                alt="Negroni clássico e spritz de hibisco sem álcool lado a lado em um balcão de bar"
                referrerPolicy="no-referrer"
                onError={() => setHeroImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2C1819] via-[#17171B] to-[#121216] p-8 text-center">
                <p className="font-display text-2xl text-[#F4F1EA]">Drinks</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
              <div>
                <p className="text-xs text-white/80">Destaque da semana</p>
                <p className="font-display text-xl sm:text-2xl font-medium">
                  Negroni Clássico e Spritz de Hibisco
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const featured = drinks.find((d) => d.id === 'negroni');
                  if (featured) onOpenDrink(featured);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-md bg-white/95 text-[#161513] hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Abrir receita
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Toolbar */}
      <section id="catalogo-drinks" className="space-y-6 scroll-mt-24">
        <div className="space-y-4 pb-5 border-b border-[#E3E1DA] dark:border-[#24242E]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Interactive Segmented Control */}
            <div
              role="tablist"
              aria-label="Filtrar por teor alcoólico"
              className="inline-flex items-center p-1 rounded-lg bg-[#EAE8E2] dark:bg-[#17171D] self-start overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'todos', label: `Todos (${drinks.length})` },
                  { id: 'alcoolico', label: `Com álcool (${alcoholicCount})` },
                  { id: 'sem-alcool', label: `Sem álcool (${nonAlcoholicCount})` },
                ] as Array<{ id: CategoryFilter; label: string }>
              ).map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                        : 'text-[#625E57] dark:text-[#9E9A92] hover:text-[#161513] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Search (also searches brands like Smirnoff, Intencion, Citrus) */}
              <div className="relative flex-1 sm:w-72">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A766E] dark:text-[#8E8A82]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar drink, vodka, Smirnoff, Intencion..."
                  aria-label="Buscar receitas, bases ou marcas"
                  className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#14141A] text-[#161513] dark:text-[#F4F1EA] placeholder:text-[#8A867E] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A766E] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Ordenar receitas"
                className="py-2 pl-3 pr-8 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#14141A] text-[#161513] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40 cursor-pointer"
              >
                <option value="destaque">Ordem editorial</option>
                <option value="match">Mais prontos em casa</option>
                <option value="rapido">Mais rápidos primeiro</option>
              </select>

              {/* Collapsible Advanced Filters toggle */}
              <button
                type="button"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filtersOpen || activeAdvancedCount > 0
                    ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                    : 'bg-white dark:bg-[#14141A] border-[#DCD9D1] dark:border-[#2C2C36] text-[#161513] dark:text-[#F4F1EA] hover:border-[#9E9A92] dark:hover:border-[#555566]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Filtros{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Compact Collapsible Advanced Filters Panel */}
          {filtersOpen && (
            <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#161513] dark:text-[#F4F1EA]">
                  Filtros avançados · {filteredDrinks.length} resultado
                  {filteredDrinks.length === 1 ? '' : 's'}
                </p>
                {activeAdvancedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAdvancedFilters}
                    className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138] hover:underline cursor-pointer"
                  >
                    Limpar filtros avançados
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-[#ECEAE3] dark:border-[#24242E]">
                {/* Sabor */}
                <div className="space-y-2 md:col-span-2 lg:col-span-3">
                  <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">Sabor</p>
                  <div className="flex flex-wrap gap-1.5">
                    {FLAVOR_OPTIONS.map((opt) => {
                      const active = flavor === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setFlavor(active && opt.id !== 'todos' ? 'todos' : opt.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                              : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Teor alcoólico / Intensidade */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                    Teor alcoólico
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STRENGTH_OPTIONS.map((opt) => {
                      const active = strength === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStrength(active && opt.id !== 'todos' ? 'todos' : opt.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                              : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ocasião */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">Ocasião</p>
                  <div className="flex flex-wrap gap-1.5">
                    {OCCASION_OPTIONS.map((opt) => {
                      const active = occasion === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setOccasion(active && opt.id !== 'todas' ? 'todas' : opt.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                              : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dificuldade e tempo */}
                <div className="space-y-3">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                      Dificuldade
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {DIFFICULTY_OPTIONS.map((opt) => {
                        const active = difficulty === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setDifficulty(active && opt !== 'todas' ? 'todas' : opt)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                                : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                            }`}
                          >
                            {opt === 'todas' ? 'Todas' : opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">Tempo</p>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_OPTIONS.map((opt) => {
                        const active = timeFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setTimeFilter(active && opt.id !== 'todos' ? 'todos' : opt.id)
                            }
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                                : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Drink Base / Type selector strip */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
              Separar por bebida base
            </p>
            <div
              role="group"
              aria-label="Filtrar por tipo de bebida"
              className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap"
            >
              <button
                type="button"
                aria-pressed={selectedBase === 'todas'}
                onClick={() => setSelectedBase('todas')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedBase === 'todas'
                    ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                    : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92] dark:hover:border-[#555566]'
                }`}
              >
                Todas as bases
              </button>
              {visibleBases.map((base) => {
                const active = selectedBase === base.id;
                return (
                  <button
                    key={base.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBase(active ? 'todas' : base.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                        : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92] dark:hover:border-[#555566]'
                    }`}
                  >
                    {base.label}
                    <span
                      className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                        active
                          ? 'text-white/75 dark:text-[#0B0B0E]/70'
                          : 'text-[#848078] dark:text-[#7E7B74]'
                      }`}
                    >
                      {baseCounts[base.id] || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Brand & Variant Reference Strip when a base is selected or searched */}
        {activeBaseInfo && (
          <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
                  {activeBaseInfo.label}
                </h2>
                <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
                  {activeBaseInfo.description}
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#625E57] dark:text-[#9E9A92] shrink-0">
                {filteredDrinks.length} receita{filteredDrinks.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="pt-3 border-t border-[#ECEAE3] dark:border-[#24242E] space-y-2.5">
              <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                Marcas e variações comuns — clique para enviar à lista de compras
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeBaseInfo.variants.map((variant) => (
                  <button
                    key={variant.name}
                    type="button"
                    onClick={() =>
                      onAddBrandToShopping(
                        variant.shoppingLabel,
                        activeBaseInfo.shoppingCategory,
                        activeBaseInfo.defaultUnit
                      )
                    }
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-left rounded-lg border border-[#E3E1DA] dark:border-[#2B2B35] bg-[#FAF9F6] dark:bg-[#0F0F14] hover:border-[#9B111E] dark:hover:border-[#F2C138] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#161513] dark:text-[#F4F1EA] truncate">
                        {variant.name}
                      </p>
                      <p className="text-xs text-[#6B675F] dark:text-[#96928A] truncate">
                        {variant.styleNote}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9B111E] dark:text-[#F2C138] whitespace-nowrap shrink-0">
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Lista</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 3-Column Recipe Grid */}
        {filteredDrinks.length === 0 ? (
          <div className="py-16 text-center space-y-3 border border-dashed border-[#DCD9D1] dark:border-[#2C2C36] rounded-xl">
            <p className="font-display text-xl text-[#161513] dark:text-[#F4F1EA]">
              Nenhum drink encontrado
            </p>
            <p className="text-sm text-[#625E57] dark:text-[#9E9A92]">
              Tente outro termo de busca ou mude o filtro de base ou teor alcoólico.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('todos');
                setSelectedBase('todas');
                clearAdvancedFilters();
              }}
              className="mt-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
              {filteredDrinks.slice(0, visibleCount).map((drink) => {
                const isFav = favoriteIds.has(drink.id);
                const match = matchMap[drink.id];
                const hasPantry = pantryIds.size > 0;
                const baseLabel = DRINK_BASE_MAP[drinkBaseIds[drink.id]]?.label;
                const soldOutInfo = availability
                  ? getDrinkSoldOutReason(drink, availability)
                  : { soldOut: false, reason: null, missingIngredients: [] };
                const isManuallySoldOut = Boolean(
                  availability?.soldOutDrinkIds.includes(drink.id)
                );

                return (
                  <article
                    key={drink.id}
                    className={`group flex flex-col h-full bg-white dark:bg-[#141419] border rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${
                      soldOutInfo.soldOut
                        ? 'border-[#9B111E]/40 dark:border-[#F2C138]/40 opacity-85'
                        : 'border-[#E5E3DC] dark:border-[#25252F]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDrink(drink)}
                      className="relative block w-full text-left cursor-pointer focus-visible:outline-none"
                    >
                      <DrinkVisual
                        drink={drink}
                        className={`w-full aspect-[4/3] ${soldOutInfo.soldOut ? 'grayscale opacity-75' : ''}`}
                      />
                      {soldOutInfo.soldOut && (
                        <div className="absolute inset-x-3 bottom-3 px-2.5 py-1.5 rounded-md bg-[#161513]/90 text-white text-xs font-semibold text-center">
                          Esgotada{soldOutInfo.reason ? ` · ${soldOutInfo.reason}` : ''}
                        </div>
                      )}
                    </button>

                    <div className="flex flex-col flex-1 p-5 gap-3">
                      {/* Clean unboxed metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#625E57] dark:text-[#A5A198]">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className="font-medium text-[#161513] dark:text-[#F4F1EA]">
                            {baseLabel || (drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{drink.style}</span>
                        </div>
                        <span className="font-mono tabular-nums shrink-0">{drink.abvLabel}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenDrink(drink)}
                        className="text-left cursor-pointer group/title"
                      >
                        <h2 className="font-display text-xl font-semibold text-[#161513] dark:text-[#F4F1EA] group-hover/title:text-[#9B111E] dark:group-hover/title:text-[#F2C138] transition-colors">
                          {drink.name}
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-[#5C5952] dark:text-[#A8A49B] line-clamp-2">
                          {drink.subtitle}
                        </p>
                      </button>

                      {/* Pantry match text status (unboxed) */}
                      {hasPantry && (
                        <p
                          className={`text-xs font-medium tabular-nums ${
                            match.missing === 0
                              ? 'text-[#2D6A4F] dark:text-[#74C69D]'
                              : 'text-[#625E57] dark:text-[#A5A198]'
                          }`}
                        >
                          {match.missing === 0
                            ? `Você tem os ${match.total} ingredientes`
                            : match.missing === 1
                              ? `Falta 1 de ${match.total} ingredientes`
                              : `Faltam ${match.missing} de ${match.total} ingredientes`}
                        </p>
                      )}

                      {/* Bottom action row */}
                      <div className="mt-auto pt-3 border-t border-[#EEECE6] dark:border-[#24242E] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-xs text-[#625E57] dark:text-[#9E9A92]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {drink.prepMinutes} min
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{drink.difficulty}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          {isAdmin && onToggleSoldOutDrink && (
                            <button
                              type="button"
                              onClick={() => onToggleSoldOutDrink(drink.id)}
                              aria-pressed={isManuallySoldOut}
                              title={
                                isManuallySoldOut
                                  ? 'Reativar bebida no cardápio'
                                  : 'Marcar como esgotada'
                              }
                              aria-label={
                                isManuallySoldOut
                                  ? `Reativar ${drink.name}`
                                  : `Marcar ${drink.name} como esgotada`
                              }
                              className={`p-2 rounded-md transition-colors cursor-pointer ${
                                soldOutInfo.soldOut
                                  ? 'text-[#9B111E] dark:text-[#F28482] bg-[#9B111E]/10'
                                  : 'text-[#6E6A62] dark:text-[#9E9A92] hover:bg-[#EFECE6] dark:hover:bg-[#22222B]'
                              }`}
                            >
                              <Ban className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddMissingToShopping(drink)}
                            title="Adicionar ingredientes à lista de compras"
                            aria-label={`Adicionar ingredientes de ${drink.name} à lista de compras`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EFECE6] dark:hover:bg-[#22222B] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lista</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(drink.id)}
                            aria-pressed={isFav}
                            aria-label={isFav ? `Remover ${drink.name} dos favoritos` : `Salvar ${drink.name} nos favoritos`}
                            className={`p-2 rounded-md transition-colors cursor-pointer ${
                              isFav
                                ? 'text-[#9B111E] dark:text-[#F2C138]'
                                : 'text-[#6E6A62] dark:text-[#9E9A92] hover:bg-[#EFECE6] dark:hover:bg-[#22222B]'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {visibleCount < filteredDrinks.length && (
              <div className="pt-4 flex flex-col items-center gap-3">
                <p className="text-xs text-[#625E57] dark:text-[#9E9A92] tabular-nums">
                  Exibindo {Math.min(visibleCount, filteredDrinks.length)} de {filteredDrinks.length} drinks
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="px-6 py-2.5 text-sm font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Mostrar mais drinks (+{Math.min(24, filteredDrinks.length - visibleCount)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredDrinks.length)}
                    className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#D4D0C7] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#191920] transition-colors cursor-pointer"
                  >
                    Ver todos ({filteredDrinks.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

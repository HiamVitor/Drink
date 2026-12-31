import { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2, X } from 'lucide-react';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_MAP,
  INGREDIENT_ORDER,
  INGREDIENTS,
  PANTRY_PRESETS,
} from '../data/ingredients';
import { DrinkCategory, DrinkRecipe } from '../types';

interface PantryTabProps {
  drinks: DrinkRecipe[];
  pantryIds: Set<string>;
  onToggleIngredient: (id: string) => void;
  onApplyPreset: (ids: string[]) => void;
  onClearPantry: () => void;
  onOpenDrink: (drink: DrinkRecipe) => void;
  onAddMissingToShopping: (drink: DrinkRecipe) => void;
}

export function PantryTab({
  drinks,
  pantryIds,
  onToggleIngredient,
  onApplyPreset,
  onClearPantry,
  onOpenDrink,
  onAddMissingToShopping,
}: PantryTabProps) {
  const [search, setSearch] = useState('');
  const [drinkFilter, setDrinkFilter] = useState<'todos' | DrinkCategory>('todos');
  const [showAllMore, setShowAllMore] = useState(false);

  const ingredientUsageCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of drinks) {
      for (const ing of d.ingredients) {
        counts[ing.ingredientId] = (counts[ing.ingredientId] || 0) + 1;
      }
    }
    return counts;
  }, [drinks]);

  const rankedDrinks = useMemo(() => {
    const filtered = drinks.filter((d) => drinkFilter === 'todos' || d.category === drinkFilter);
    return filtered
      .map((drink) => {
        const required = drink.ingredients.filter((i) => !i.optional);
        const missing = required.filter((i) => !pantryIds.has(i.ingredientId));
        const owned = required.length - missing.length;
        return { drink, required, missing, owned };
      })
      .sort((a, b) => {
        if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length;
        return b.owned - a.owned;
      });
  }, [drinks, pantryIds, drinkFilter]);

  const readyNow = rankedDrinks.filter((r) => r.missing.length === 0);
  const missingOne = rankedDrinks.filter((r) => r.missing.length === 1);
  const missingMore = rankedDrinks.filter((r) => r.missing.length >= 2);

  const normalizedSearch = search.trim().toLowerCase();

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3E1DA] dark:border-[#24242E]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA]">
            O que você tem em casa
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] dark:text-[#A8A49B]">
            Marque seus ingredientes disponíveis para ver na hora quais drinks já dá para preparar — ou envie o que falta direto para a lista de compras.
          </p>
        </div>
        <div className="text-sm tabular-nums text-[#625E57] dark:text-[#A5A198] shrink-0">
          <span className="font-mono font-medium text-[#161513] dark:text-[#F4F1EA]">
            {pantryIds.size}
          </span>{' '}
          de {INGREDIENTS.length} selecionados
        </div>
      </div>

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Ingredient Picker */}
        <section className="lg:col-span-5 space-y-6 bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] rounded-xl p-5 sm:p-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
              Atalhos rápidos
            </p>
            <div className="flex flex-wrap gap-2">
              {PANTRY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.ingredients)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#F0EEE8] dark:hover:bg-[#1F1F28] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              {pantryIds.size > 0 && (
                <button
                  type="button"
                  onClick={onClearPantry}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md text-[#9B111E] dark:text-[#F2C138] hover:bg-[#F4E9E8] dark:hover:bg-[#241B12] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A766E] dark:text-[#8E8A82]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar ingrediente..."
              aria-label="Filtrar ingredientes disponíveis"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0E0E13] text-[#161513] dark:text-[#F4F1EA] placeholder:text-[#8A867E] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpar busca de ingrediente"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A766E] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-6 max-h-[600px] overflow-y-auto pr-1">
            {INGREDIENT_ORDER.map((categoryKey) => {
              const items = INGREDIENTS.filter(
                (item) =>
                  item.category === categoryKey &&
                  (!normalizedSearch || item.name.toLowerCase().includes(normalizedSearch))
              );
              if (items.length === 0) return null;

              const info = INGREDIENT_CATEGORIES[categoryKey];
              return (
                <div key={categoryKey} className="space-y-2.5">
                  <div className="pb-1.5 border-b border-[#EEECE6] dark:border-[#24242E]">
                    <h2 className="text-sm font-semibold text-[#161513] dark:text-[#F4F1EA]">
                      {info.label}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => {
                      const selected = pantryIds.has(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onToggleIngredient(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            selected
                              ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                              : 'bg-transparent border-[#DCD9D1] dark:border-[#2D2D38] text-[#35332E] dark:text-[#CCC8BF] hover:border-[#9A968D] dark:hover:border-[#555566]'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" aria-hidden="true" />}
                          <span>{item.name}</span>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              selected
                                ? 'text-white/70 dark:text-[#0B0B0E]/65'
                                : 'text-[#848078] dark:text-[#78756E]'
                            }`}
                          >
                            {ingredientUsageCount[item.id] || 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Ranked Matching Drinks */}
        <section className="lg:col-span-7 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
              Drinks compatíveis
            </h2>
            <div className="inline-flex items-center p-1 rounded-lg bg-[#EAE8E2] dark:bg-[#17171D]">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'alcoolico', label: 'Com álcool' },
                  { id: 'sem-alcool', label: 'Sem álcool' },
                ] as Array<{ id: 'todos' | DrinkCategory; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDrinkFilter(opt.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    drinkFilter === opt.id
                      ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-[#625E57] dark:text-[#9E9A92] hover:text-[#161513] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {pantryIds.size === 0 ? (
            <div className="py-14 px-6 text-center rounded-xl border border-dashed border-[#D8D4CB] dark:border-[#2C2C36] space-y-3">
              <p className="font-display text-xl text-[#161513] dark:text-[#F4F1EA]">
                Comece marcando o que você já tem
              </p>
              <p className="text-sm text-[#625E57] dark:text-[#A5A198] max-w-md mx-auto">
                Selecione ingredientes na coluna ao lado ou clique em um atalho como Bar básico ou Kit sem álcool para descobrir combinações imediatas.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Ready now */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2D6A4F] dark:text-[#74C69D] tabular-nums">
                  Prontos para preparar agora ({readyNow.length})
                </h3>
                {readyNow.length === 0 ? (
                  <p className="text-sm text-[#625E57] dark:text-[#9E9A92] py-2">
                    Nenhum drink completo ainda com a seleção atual — veja abaixo os que precisam de apenas 1 ingrediente.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E5E3DC] dark:divide-[#24242E] border-y border-[#E5E3DC] dark:border-[#24242E]">
                    {readyNow.map(({ drink, required }) => (
                      <div
                        key={drink.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#625E57] dark:text-[#9E9A92]">
                            <span>{drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{required.length} ingredientes completos</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{drink.prepMinutes} min</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenDrink(drink)}
                            className="font-display text-lg font-semibold text-[#161513] dark:text-[#F4F1EA] hover:text-[#9B111E] dark:hover:text-[#F2C138] text-left cursor-pointer"
                          >
                            {drink.name}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenDrink(drink)}
                          className="self-start sm:self-center px-4 py-2 text-xs font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] hover:opacity-90 whitespace-nowrap cursor-pointer"
                        >
                          Ver passo a passo
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Missing 1 */}
              {missingOne.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#161513] dark:text-[#F4F1EA] tabular-nums">
                    Falta apenas 1 ingrediente ({missingOne.length})
                  </h3>
                  <div className="divide-y divide-[#E5E3DC] dark:divide-[#24242E] border-y border-[#E5E3DC] dark:border-[#24242E]">
                    {missingOne.map(({ drink, missing }) => {
                      const missingName = INGREDIENT_MAP[missing[0].ingredientId]?.name || missing[0].ingredientId;
                      return (
                        <div
                          key={drink.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2 text-xs text-[#625E57] dark:text-[#9E9A92]">
                              <span>{drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool'}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#9B111E] dark:text-[#F2C138] font-medium">
                                Falta: {missingName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenDrink(drink)}
                              className="font-display text-lg font-semibold text-[#161513] dark:text-[#F4F1EA] hover:text-[#9B111E] dark:hover:text-[#F2C138] text-left cursor-pointer"
                            >
                              {drink.name}
                            </button>
                          </div>
                          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => onAddMissingToShopping(drink)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] whitespace-nowrap cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Adicionar falta</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDrink(drink)}
                              className="px-3 py-1.5 text-xs font-medium text-[#625E57] dark:text-[#A5A198] hover:text-[#161513] dark:hover:text-[#F4F1EA] whitespace-nowrap cursor-pointer"
                            >
                              Abrir
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Missing 2+ */}
              {missingMore.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#625E57] dark:text-[#9E9A92] tabular-nums">
                    Faltam 2 ou mais ingredientes ({missingMore.length})
                  </h3>
                  <div className="divide-y divide-[#E5E3DC] dark:divide-[#24242E] border-y border-[#E5E3DC] dark:border-[#24242E]">
                    {(showAllMore ? missingMore : missingMore.slice(0, 20)).map(({ drink, missing }) => (
                      <div
                        key={drink.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenDrink(drink)}
                            className="font-medium text-sm text-[#161513] dark:text-[#F4F1EA] hover:text-[#9B111E] dark:hover:text-[#F2C138] text-left cursor-pointer"
                          >
                            {drink.name}
                          </button>
                          <p className="text-xs text-[#625E57] dark:text-[#9E9A92] truncate">
                            Faltam:{' '}
                            {missing
                              .map((m) => INGREDIENT_MAP[m.ingredientId]?.name || m.ingredientId)
                              .join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddMissingToShopping(drink)}
                          className="self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-[#625E57] dark:text-[#A5A198] hover:text-[#161513] dark:hover:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] whitespace-nowrap cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Lista ({missing.length})</span>
                        </button>
                      </div>
                    ))}
                  </div>
                  {missingMore.length > 20 && (
                    <button
                      type="button"
                      onClick={() => setShowAllMore((v) => !v)}
                      className="text-xs font-semibold text-[#9B111E] dark:text-[#F2C138] hover:underline cursor-pointer"
                    >
                      {showAllMore
                        ? 'Mostrar menos'
                        : `Mostrar todos os ${missingMore.length} drinks`}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

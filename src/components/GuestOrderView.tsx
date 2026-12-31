import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Info,
  LogOut,
  Minus,
  Moon,
  Plus,
  Search,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { DRINK_BASE_MAP, DRINK_BASES, DrinkBaseId, getDrinkBaseId } from '../data/drinkBases';
import {
  DIETARY_FILTER_OPTIONS,
  DietaryFilterId,
  formatOrderItemLabel,
  getDrinkRestrictions,
  getDrinkSoldOutReason,
  matchesDietaryFilters,
} from '../data/drinkDietary';
import { AvailabilityState, DrinkCategory, DrinkRecipe, OrderItem } from '../types';
import { DrinkVisual } from './DrinkVisual';
import { GuestDrinkDetailModal } from './GuestDrinkDetailModal';

interface GuestOrderViewProps {
  guestName: string;
  drinks: DrinkRecipe[];
  availability: AvailabilityState;
  isPartyMode: boolean;
  onTogglePartyMode: () => void;
  onSwitchName: () => void;
  onNotify: (msg: string) => void;
}

interface SelectionEntry {
  quantity: number;
  brand?: string;
}

const MAX_ITEMS = 15;
const MAX_QTY = 10;

export function GuestOrderView({
  guestName,
  drinks,
  availability,
  isPartyMode,
  onTogglePartyMode,
  onSwitchName,
  onNotify,
}: GuestOrderViewProps) {
  const [category, setCategory] = useState<'todos' | DrinkCategory>('todos');
  const [selectedBase, setSelectedBase] = useState<'todas' | DrinkBaseId>('todas');
  const [dietaryFilters, setDietaryFilters] = useState<Set<DietaryFilterId>>(new Set());
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [selections, setSelections] = useState<Record<string, SelectionEntry>>({});
  const [previewDrink, setPreviewDrink] = useState<DrinkRecipe | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [sentSummary, setSentSummary] = useState<{ labels: string[]; time: string } | null>(null);

  const drinkMap = useMemo(() => new Map(drinks.map((d) => [d.id, d])), [drinks]);

  const drinkBaseIds = useMemo(() => {
    const map: Record<string, DrinkBaseId> = {};
    for (const d of drinks) map[d.id] = getDrinkBaseId(d);
    return map;
  }, [drinks]);

  const soldOutMap = useMemo(() => {
    const map: Record<string, { soldOut: boolean; reason: string | null }> = {};
    for (const d of drinks) {
      map[d.id] = getDrinkSoldOutReason(d, availability);
    }
    return map;
  }, [drinks, availability]);

  // Automatically remove any selected drink that just became sold out
  useEffect(() => {
    const removedNames: string[] = [];
    setSelections((prev) => {
      let changed = false;
      const next: Record<string, SelectionEntry> = {};
      for (const [drinkId, entry] of Object.entries(prev)) {
        if (soldOutMap[drinkId]?.soldOut) {
          changed = true;
          const d = drinkMap.get(drinkId);
          if (d) removedNames.push(d.name);
        } else {
          next[drinkId] = entry;
        }
      }
      return changed ? next : prev;
    });
    if (removedNames.length > 0) {
      onNotify(`Removido por esgotar: ${removedNames.join(', ')}.`);
    }
  }, [soldOutMap, drinkMap, onNotify]);

  const visibleCatalogDrinks = useMemo(() => {
    if (availability.soldOutMode !== 'esconder') return drinks;
    return drinks.filter((d) => !soldOutMap[d.id]?.soldOut);
  }, [drinks, availability.soldOutMode, soldOutMap]);

  const baseCounts = useMemo(() => {
    const counts: Partial<Record<DrinkBaseId, number>> = {};
    for (const d of visibleCatalogDrinks) {
      const b = drinkBaseIds[d.id];
      counts[b] = (counts[b] || 0) + 1;
    }
    return counts;
  }, [visibleCatalogDrinks, drinkBaseIds]);

  const visibleBases = useMemo(
    () =>
      DRINK_BASES.filter(
        (b) => (category === 'todos' || b.category === category) && (baseCounts[b.id] || 0) > 0
      ),
    [category, baseCounts]
  );

  useEffect(() => {
    if (selectedBase !== 'todas' && category !== 'todos') {
      if (DRINK_BASE_MAP[selectedBase].category !== category) {
        setSelectedBase('todas');
      }
    }
  }, [category, selectedBase]);

  useEffect(() => {
    setVisibleCount(24);
  }, [category, selectedBase, query, dietaryFilters]);

  const toggleDietaryFilter = (id: DietaryFilterId) => {
    setDietaryFilters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredDrinks = useMemo(() => {
    return visibleCatalogDrinks.filter((d) => {
      if (category !== 'todos' && d.category !== category) return false;
      const baseId = drinkBaseIds[d.id];
      if (selectedBase !== 'todas' && baseId !== selectedBase) return false;
      if (!matchesDietaryFilters(d, dietaryFilters)) return false;
      if (!normalizedQuery) return true;
      const base = DRINK_BASE_MAP[baseId];
      return (
        base.label.toLowerCase().includes(normalizedQuery) ||
        base.aliases.some((a) => a.includes(normalizedQuery) || normalizedQuery.includes(a)) ||
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.subtitle.toLowerCase().includes(normalizedQuery) ||
        d.style.toLowerCase().includes(normalizedQuery) ||
        d.tastingNotes.some((n) => n.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [
    visibleCatalogDrinks,
    category,
    selectedBase,
    dietaryFilters,
    normalizedQuery,
    drinkBaseIds,
  ]);

  const alcCount = useMemo(
    () => visibleCatalogDrinks.filter((d) => d.category === 'alcoolico').length,
    [visibleCatalogDrinks]
  );
  const zeroCount = visibleCatalogDrinks.length - alcCount;

  const selectedItems = useMemo<OrderItem[]>(() => {
    const list: OrderItem[] = [];
    for (const [drinkId, entry] of Object.entries(selections)) {
      const drink = drinkMap.get(drinkId);
      if (!drink) continue;
      list.push(
        entry.brand
          ? { drinkId, drinkName: drink.name, quantity: entry.quantity, brand: entry.brand }
          : { drinkId, drinkName: drink.name, quantity: entry.quantity }
      );
    }
    return list;
  }, [selections, drinkMap]);

  const totalUnits = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const setDrinkSelection = (drink: DrinkRecipe, quantity: number, brand?: string) => {
    if (soldOutMap[drink.id]?.soldOut) {
      onNotify(`${drink.name} está esgotada no momento.`);
      return;
    }
    setSentSummary(null);
    setSelections((prev) => {
      if (!prev[drink.id] && Object.keys(prev).length >= MAX_ITEMS) {
        onNotify(`Você pode escolher até ${MAX_ITEMS} drinks diferentes por pedido.`);
        return prev;
      }
      return {
        ...prev,
        [drink.id]: {
          quantity: Math.min(MAX_QTY, Math.max(1, quantity)),
          brand: brand?.trim() || undefined,
        },
      };
    });
  };

  const removeDrink = (drinkId: string) => {
    setSelections((prev) => {
      if (!prev[drinkId]) return prev;
      const next = { ...prev };
      delete next[drinkId];
      return next;
    });
  };

  const adjustQuantity = (drink: DrinkRecipe, delta: number) => {
    setSentSummary(null);
    setSelections((prev) => {
      const current = prev[drink.id];
      if (!current) return prev;
      const nextQty = current.quantity + delta;
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[drink.id];
        return next;
      }
      return {
        ...prev,
        [drink.id]: { ...current, quantity: Math.min(MAX_QTY, nextQty) },
      };
    });
  };

  const handleSendOrder = async () => {
    if (selectedItems.length === 0) {
      onNotify('Escolha pelo menos 1 drink antes de enviar.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName,
          items: selectedItems,
          drinkIds: selectedItems.map((i) => i.drinkId),
          drinkNames: selectedItems.map(formatOrderItemLabel),
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof data.soldOutDrinkId === 'string') {
          removeDrink(data.soldOutDrinkId);
        }
        onNotify(typeof data.error === 'string' ? data.error : 'Erro ao enviar pedido.');
        return;
      }
      const labels = selectedItems.map(formatOrderItemLabel);
      const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      setSentSummary({ labels, time });
      setSelections({});
      setNote('');
      onNotify('Pedido enviado! O administrador foi notificado.');
    } catch {
      onNotify('Sem conexão para enviar o pedido agora. Tente novamente.');
    } finally {
      setSending(false);
    }
  };

  const soldOutCount = useMemo(
    () => drinks.filter((d) => soldOutMap[d.id]?.soldOut).length,
    [drinks, soldOutMap]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] dark:bg-[#0B0B0E] text-[#161513] dark:text-[#F4F1EA] transition-colors duration-200">
      {/* Clean guest-only header (no admin tabs) */}
      <header className="sticky top-0 z-30 border-b border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2]/95 dark:bg-[#0B0B0E]/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#6E0913] via-[#9B111E] to-[#C81D2E] dark:from-[#D9A016] dark:via-[#FFE07A] dark:to-[#D9A016]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold tracking-tight leading-none truncate">
              Drinks
            </p>
            <p className="text-[11px] text-[#625E57] dark:text-[#A5A198] truncate mt-0.5">
              Olá, {guestName}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchName}
              title="Trocar nome"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Trocar nome</span>
            </button>
            <button
              type="button"
              onClick={onTogglePartyMode}
              aria-pressed={isPartyMode}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                isPartyMode
                  ? 'bg-[#F2C138] text-[#0B0B0E] hover:bg-[#FFD452]'
                  : 'bg-[#161513] text-[#F6F5F2] hover:bg-[#2C2A27]'
              }`}
            >
              {isPartyMode ? (
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isPartyMode ? 'Dia' : 'Festa'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-44 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            Escolha sua bebida
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] dark:text-[#A8A49B]">
            Toque em um drink para ver ingredientes, avisos e escolher quantidade ou marca antes de enviar para Hiam Vitor.
          </p>
        </div>

        {/* Sent Confirmation Banner */}
        {sentSummary && (
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#141419] border border-[#2D6A4F]/40 dark:border-[#74C69D]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#2D6A4F] dark:text-[#74C69D]">
                Pedido enviado às {sentSummary.time}
              </p>
              <p className="text-xs text-[#5C5952] dark:text-[#A8A49B]">
                {sentSummary.labels.join(', ')} · Hiam Vitor já recebeu a notificação.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSentSummary(null)}
              className="self-start sm:self-auto text-xs font-medium text-[#625E57] dark:text-[#A5A198] hover:underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="space-y-4 pb-5 border-b border-[#E3E1DA] dark:border-[#24242E]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-lg bg-[#EAE8E2] dark:bg-[#17171D] self-start overflow-x-auto max-w-full">
              {(
                [
                  { id: 'todos', label: `Todos (${visibleCatalogDrinks.length})` },
                  { id: 'alcoolico', label: `Com álcool (${alcCount})` },
                  { id: 'sem-alcool', label: `Sem álcool (${zeroCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    category === opt.id
                      ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-[#625E57] dark:text-[#9E9A92]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative md:w-72">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A766E]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar drink, vodka, Smirnoff, sabor..."
                aria-label="Buscar bebida"
                className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#14141A] text-[#161513] dark:text-[#F4F1EA]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A766E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Base strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedBase('todas')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                selectedBase === 'todas'
                  ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                  : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8]'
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
                  onClick={() => setSelectedBase(active ? 'todas' : base.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                      : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8]'
                  }`}
                >
                  {base.label}
                </button>
              );
            })}
          </div>

          {/* Dietary / Restriction filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92] mr-1">
              Restrições:
            </span>
            {DIETARY_FILTER_OPTIONS.map((opt) => {
              const active = dietaryFilters.has(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDietaryFilter(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                      : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            {dietaryFilters.size > 0 && (
              <button
                type="button"
                onClick={() => setDietaryFilters(new Set())}
                className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138] hover:underline cursor-pointer ml-1"
              >
                Limpar
              </button>
            )}
            {soldOutCount > 0 && availability.soldOutMode === 'esconder' && (
              <span className="ml-auto text-[11px] text-[#6E6A62] dark:text-[#96928A]">
                {soldOutCount} esgotada{soldOutCount === 1 ? '' : 's'} oculta{soldOutCount === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>

        {/* Drinks Grid */}
        {filteredDrinks.length === 0 ? (
          <div className="py-16 text-center space-y-2 border border-dashed border-[#DCD9D1] dark:border-[#2C2C36] rounded-xl">
            <p className="font-display text-xl">Nenhuma bebida encontrada</p>
            <p className="text-sm text-[#625E57] dark:text-[#9E9A92]">
              Tente buscar outro nome ou limpar os filtros de restrição.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDrinks.slice(0, visibleCount).map((drink) => {
                const selection = selections[drink.id];
                const isSelected = Boolean(selection);
                const soldOutInfo = soldOutMap[drink.id];
                const isSoldOut = Boolean(soldOutInfo?.soldOut);
                const baseLabel = DRINK_BASE_MAP[drinkBaseIds[drink.id]]?.label;
                const restrictions = getDrinkRestrictions(drink);

                return (
                  <article
                    key={drink.id}
                    className={`flex flex-col rounded-xl overflow-hidden border transition-colors bg-white dark:bg-[#141419] ${
                      isSoldOut
                        ? 'opacity-70 border-[#DCD9D1] dark:border-[#24242E]'
                        : isSelected
                          ? 'border-[#9B111E] dark:border-[#F2C138] ring-2 ring-[#9B111E]/20 dark:ring-[#F2C138]/25'
                          : 'border-[#E5E3DC] dark:border-[#25252F]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewDrink(drink)}
                      className="relative block w-full text-left cursor-pointer"
                    >
                      <DrinkVisual
                        drink={drink}
                        className={`w-full aspect-[4/3] ${isSoldOut ? 'grayscale opacity-75' : ''}`}
                      />
                      {isSoldOut && (
                        <div className="absolute inset-x-3 bottom-3 px-2.5 py-1.5 rounded-md bg-[#161513]/90 text-white text-xs font-semibold text-center">
                          Esgotada{soldOutInfo?.reason ? ` · ${soldOutInfo.reason}` : ''}
                        </div>
                      )}
                    </button>

                    <div className="p-4 flex flex-col flex-1 gap-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#625E57] dark:text-[#A5A198]">
                        <span className="truncate">
                          {baseLabel} · {drink.style}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">{drink.abvLabel}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewDrink(drink)}
                        className="text-left cursor-pointer group"
                      >
                        <h2 className="font-display text-xl font-semibold text-[#161513] dark:text-[#F4F1EA] group-hover:text-[#9B111E] dark:group-hover:text-[#F2C138] transition-colors">
                          {drink.name}
                        </h2>
                        <p className="mt-1 text-sm text-[#5C5952] dark:text-[#A8A49B] line-clamp-2">
                          {drink.subtitle}
                        </p>
                      </button>

                      {/* Quick restriction warnings + flavor hint */}
                      {(restrictions.length > 0 || drink.tastingNotes.length > 0) && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                          {restrictions.slice(0, 2).map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-1 font-semibold text-[#8A6508] dark:text-[#FFE07A]"
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {tag.warningLabel}
                            </span>
                          ))}
                          {restrictions.length === 0 && drink.tastingNotes.length > 0 && (
                            <span className="text-[#6E6A62] dark:text-[#96928A] truncate">
                              Sabor: {drink.tastingNotes.slice(0, 2).join(', ')}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Action footer */}
                      <div className="mt-auto pt-2 flex items-center gap-2">
                        {isSoldOut ? (
                          <button
                            type="button"
                            disabled
                            className="w-full py-2.5 text-xs font-semibold rounded-md bg-[#EAE8E2] dark:bg-[#1E1E26] text-[#78746C] dark:text-[#8E8A82] cursor-not-allowed"
                          >
                            Esgotada
                          </button>
                        ) : isSelected && selection ? (
                          <>
                            <div
                              role="group"
                              aria-label={`Quantidade de ${drink.name}`}
                              className="inline-flex items-center rounded-md border border-[#9B111E]/50 dark:border-[#F2C138]/60 bg-[#FAF9F6] dark:bg-[#0F0F14]"
                            >
                              <button
                                type="button"
                                aria-label={`Diminuir ${drink.name}`}
                                onClick={() => adjustQuantity(drink, -1)}
                                className="px-2.5 py-2 text-[#161513] dark:text-[#F4F1EA] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-[1.9rem] text-center font-mono text-xs font-semibold tabular-nums">
                                {selection.quantity}×
                              </span>
                              <button
                                type="button"
                                aria-label={`Aumentar ${drink.name}`}
                                onClick={() => adjustQuantity(drink, 1)}
                                disabled={selection.quantity >= MAX_QTY}
                                className="px-2.5 py-2 text-[#161513] dark:text-[#F4F1EA] disabled:opacity-35 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPreviewDrink(drink)}
                              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] cursor-pointer truncate"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {selection.brand ? selection.brand : 'Alterar'}
                              </span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setPreviewDrink(drink)}
                              aria-label={`Ver ingredientes de ${drink.name}`}
                              className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] text-[#4B4842] dark:text-[#C5C1B8] hover:bg-[#F0EEE8] dark:hover:bg-[#1E1E26] cursor-pointer whitespace-nowrap"
                            >
                              <Info className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Ingredientes</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDrinkSelection(drink, 1)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-md bg-[#FAF9F6] dark:bg-[#0F0F14] border border-[#DCD9D1] dark:border-[#2C2C36] text-[#161513] dark:text-[#F4F1EA] hover:border-[#9B111E] dark:hover:border-[#F2C138] cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Escolher</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {visibleCount < filteredDrinks.length && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="px-6 py-2.5 text-sm font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] cursor-pointer"
                >
                  Mostrar mais drinks (+{Math.min(24, filteredDrinks.length - visibleCount)})
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Sticky Guest Send Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2]/98 dark:bg-[#111116]/98 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2">
            <p className="text-xs font-semibold text-[#161513] dark:text-[#F4F1EA] truncate">
              {selectedItems.length === 0
                ? 'Nenhum drink selecionado'
                : `${totalUnits} unidade${totalUnits === 1 ? '' : 's'}: ${selectedItems.map(formatOrderItemLabel).join(', ')}`}
            </p>
            {selectedItems.length > 0 && (
              <input
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Obs. opcional (ex.: pouco açúcar)"
                aria-label="Observação do pedido"
                className="flex-1 sm:max-w-xs px-3 py-1.5 text-xs rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#14141A] text-[#161513] dark:text-[#F4F1EA]"
              />
            )}
          </div>

          <button
            type="button"
            disabled={sending || selectedItems.length === 0}
            onClick={handleSendOrder}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{sending ? 'Enviando...' : 'Enviar para o administrador'}</span>
          </button>
        </div>
      </div>

      {/* Guest Drink Ingredients / Restrictions / Qty / Brand Modal */}
      <GuestDrinkDetailModal
        drink={previewDrink}
        availability={availability}
        isSelected={previewDrink ? Boolean(selections[previewDrink.id]) : false}
        initialQuantity={previewDrink ? selections[previewDrink.id]?.quantity || 1 : 1}
        initialBrand={previewDrink ? selections[previewDrink.id]?.brand || '' : ''}
        onClose={() => setPreviewDrink(null)}
        onConfirm={setDrinkSelection}
        onRemove={removeDrink}
      />
    </div>
  );
}

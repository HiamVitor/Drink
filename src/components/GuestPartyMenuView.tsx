import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Info, Minus, Plus, Users } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DIETARY_FILTER_OPTIONS,
  DietaryFilterId,
  formatOrderItemLabel,
  getDrinkRestrictions,
  getDrinkSoldOutReason,
  matchesDietaryFilters,
} from '../data/drinkDietary';
import { DRINKS } from '../data/drinks';
import {
  generateGuestId,
  loadPartyMenu,
  PartyMenuDoc,
  PartyMenuPickDoc,
  saveGuestPick,
  subscribePartyMenuPicks,
} from '../services/cloudSync';
import { AvailabilityState, DrinkCategory, DrinkRecipe, OrderItem } from '../types';
import { DrinkVisual } from './DrinkVisual';
import { GuestDrinkDetailModal } from './GuestDrinkDetailModal';

interface GuestPartyMenuViewProps {
  menuId: string;
  user: User | null;
  availability: AvailabilityState;
  onBackToApp: () => void;
  onNotify: (msg: string) => void;
}

const GUEST_ID_KEY = 'carias:guest-id';
const GUEST_NAME_KEY = 'carias:guest-name';

function getOrCreateGuestId(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,128}$/.test(existing)) {
      return existing;
    }
    const created = generateGuestId();
    window.localStorage.setItem(GUEST_ID_KEY, created);
    return created;
  } catch {
    return generateGuestId();
  }
}

function readGuestName(): string {
  try {
    return window.localStorage.getItem(GUEST_NAME_KEY) || '';
  } catch {
    return '';
  }
}

function saveGuestNameLocally(name: string): void {
  try {
    window.localStorage.setItem(GUEST_NAME_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export function GuestPartyMenuView({
  menuId,
  user,
  availability,
  onBackToApp,
  onNotify,
}: GuestPartyMenuViewProps) {
  const [guestId] = useState<string>(() => getOrCreateGuestId());
  const [menu, setMenu] = useState<PartyMenuDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [picks, setPicks] = useState<PartyMenuPickDoc[]>([]);
  const [category, setCategory] = useState<'todos' | DrinkCategory>('todos');
  const [dietaryFilters, setDietaryFilters] = useState<Set<DietaryFilterId>>(new Set());
  const [selections, setSelections] = useState<Record<string, { quantity: number; brand?: string }>>({});
  const [previewDrink, setPreviewDrink] = useState<DrinkRecipe | null>(null);
  const [guestName, setGuestName] = useState<string>(() => readGuestName());
  const [nameInput, setNameInput] = useState<string>(() => readGuestName());
  const [guestEntered, setGuestEntered] = useState<boolean>(() => readGuestName().trim().length > 0);
  const [guestNote, setGuestNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [hasInitializedPick, setHasInitializedPick] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadPartyMenu(menuId)
      .then((doc) => {
        if (!active) return;
        setMenu(doc);
      })
      .catch(() => {
        if (!active) return;
        setMenu(null);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [menuId]);

  useEffect(() => {
    if (!menu || (!menu.active && (!user || menu.ownerId !== user.uid))) return;
    const unsubscribe = subscribePartyMenuPicks(
      menuId,
      (list) => setPicks(list),
      () => setPicks([])
    );
    return unsubscribe;
  }, [menuId, menu, user]);

  // Restore guest's previous choices from this device automatically
  useEffect(() => {
    if (hasInitializedPick || picks.length === 0) return;
    const existing = picks.find((p) => p.guestId === guestId);
    if (existing) {
      const restored: Record<string, { quantity: number; brand?: string }> = {};
      for (const id of existing.drinkIds) {
        restored[id] = { quantity: 1 };
      }
      setSelections(restored);
      setGuestName(existing.guestName);
      setNameInput(existing.guestName);
      setGuestNote(existing.note);
      setGuestEntered(true);
      setHasInitializedPick(true);
    }
  }, [picks, guestId, hasInitializedPick]);

  const menuDrinks = useMemo(() => {
    if (!menu) return [];
    const byId = new Map(DRINKS.map((d) => [d.id, d]));
    return menu.drinkIds.map((id) => byId.get(id)).filter((d): d is DrinkRecipe => Boolean(d));
  }, [menu]);

  const soldOutMap = useMemo(() => {
    const map: Record<string, { soldOut: boolean; reason: string | null }> = {};
    for (const d of menuDrinks) {
      map[d.id] = getDrinkSoldOutReason(d, availability);
    }
    return map;
  }, [menuDrinks, availability]);

  const visibleMenuDrinks = useMemo(() => {
    if (availability.soldOutMode !== 'esconder') return menuDrinks;
    return menuDrinks.filter((d) => !soldOutMap[d.id]?.soldOut);
  }, [menuDrinks, availability.soldOutMode, soldOutMap]);

  const filteredDrinks = useMemo(
    () =>
      visibleMenuDrinks.filter(
        (d) =>
          (category === 'todos' ? true : d.category === category) &&
          matchesDietaryFilters(d, dietaryFilters)
      ),
    [visibleMenuDrinks, category, dietaryFilters]
  );

  const selectedIds = useMemo(() => Object.keys(selections), [selections]);
  const selectedItems = useMemo<OrderItem[]>(() => {
    const byId = new Map(menuDrinks.map((d) => [d.id, d]));
    return Object.entries(selections)
      .map(([drinkId, entry]) => {
        const d = byId.get(drinkId);
        if (!d) return null;
        return entry.brand
          ? { drinkId, drinkName: d.name, quantity: entry.quantity, brand: entry.brand }
          : { drinkId, drinkName: d.name, quantity: entry.quantity };
      })
      .filter((x): x is OrderItem => Boolean(x));
  }, [selections, menuDrinks]);

  const voteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of picks) {
      for (const id of p.drinkIds) {
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    return counts;
  }, [picks]);

  const toggleDietaryFilter = (id: DietaryFilterId) => {
    setDietaryFilters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleEnterWithName = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      onNotify('Digite seu nome para acessar o cardápio.');
      return;
    }
    const clean = trimmed.slice(0, 60);
    setGuestName(clean);
    saveGuestNameLocally(clean);
    setGuestEntered(true);
  };

  const setDrinkSelection = (drink: DrinkRecipe, quantity: number, brand?: string) => {
    if (soldOutMap[drink.id]?.soldOut) {
      onNotify(`${drink.name} está esgotada no momento.`);
      return;
    }
    setSelections((prev) => {
      if (!prev[drink.id] && Object.keys(prev).length >= 15) {
        onNotify('Você pode escolher até 15 drinks neste cardápio.');
        return prev;
      }
      return {
        ...prev,
        [drink.id]: {
          quantity: Math.min(10, Math.max(1, quantity)),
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

  const adjustQuantity = (drinkId: string, delta: number) => {
    setSelections((prev) => {
      const current = prev[drinkId];
      if (!current) return prev;
      const nextQty = current.quantity + delta;
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[drinkId];
        return next;
      }
      return {
        ...prev,
        [drinkId]: { ...current, quantity: Math.min(10, nextQty) },
      };
    });
  };

  const handleSubmit = async () => {
    if (!menu || !menu.active) {
      onNotify('Este cardápio já foi encerrado pelo anfitrião.');
      return;
    }

    const finalName = guestName.trim() || nameInput.trim();
    if (!finalName) {
      setGuestEntered(false);
      onNotify('Informe seu nome antes de enviar suas escolhas.');
      return;
    }

    setSaving(true);
    try {
      await saveGuestPick({
        menuId: menu.id,
        guestId,
        guestName: finalName,
        drinkIds: selectedIds,
        note: guestNote.trim(),
      });
      if (selectedItems.length > 0) {
        fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestName: finalName,
            items: selectedItems,
            drinkIds: selectedItems.map((i) => i.drinkId),
            drinkNames: selectedItems.map(formatOrderItemLabel),
            note: guestNote.trim(),
          }),
        }).catch(() => {
          // Firestore record already saved
        });
      }
      saveGuestNameLocally(finalName);
      setHasInitializedPick(true);
      onNotify(
        selectedItems.length > 0
          ? 'Suas escolhas foram enviadas para o administrador!'
          : 'Sua seleção foi atualizada.'
      );
    } finally {
      setSaving(false);
    }
  };

  const existingPick = picks.find((p) => p.guestId === guestId);
  const alcCount = visibleMenuDrinks.filter((d) => d.category === 'alcoolico').length;
  const zeroCount = visibleMenuDrinks.length - alcCount;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] dark:bg-[#0B0B0E] text-[#161513] dark:text-[#F4F1EA]">
      <header className="sticky top-0 z-30 border-b border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2]/95 dark:bg-[#0B0B0E]/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#6E0913] via-[#9B111E] to-[#C81D2E] dark:from-[#D9A016] dark:via-[#FFE07A] dark:to-[#D9A016]"
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5C5952] dark:text-[#A8A49B] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Drinks</span>
          </button>
          <span className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92] whitespace-nowrap truncate">
            {guestEntered && guestName ? `Olá, ${guestName}` : 'Cardápio da festa'}
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-36 space-y-8">
        {loading ? (
          <div className="py-20 text-center space-y-2">
            <p className="font-display text-2xl">Carregando cardápio...</p>
            <p className="text-sm text-[#625E57] dark:text-[#9E9A92]">
              Buscando as bebidas selecionadas para a festa.
            </p>
          </div>
        ) : !menu ? (
          <div className="py-20 px-6 text-center rounded-xl border border-dashed border-[#D8D4CB] dark:border-[#2C2C36] space-y-3">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold">
              Cardápio não encontrado ou encerrado
            </h1>
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B] max-w-md mx-auto">
              Verifique o link enviado pelo anfitrião ou explore o catálogo completo de receitas no app Drinks.
            </p>
            <button
              type="button"
              onClick={onBackToApp}
              className="mt-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] cursor-pointer"
            >
              Abrir Drinks
            </button>
          </div>
        ) : menu.active && !guestEntered ? (
          /* Simple Name-Only Guest Entry (No Google Account Needed) */
          <section className="max-w-md mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138]">
                Convite de {menu.hostName}
              </p>
              <h1 className="font-display text-3xl font-semibold tracking-tight leading-tight">
                {menu.title}
              </h1>
              {menu.note && (
                <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">{menu.note}</p>
              )}
              <p className="text-xs text-[#6E6A62] dark:text-[#96928A] pt-1">
                {menuDrinks.length} drinks disponíveis · não precisa criar conta
              </p>
            </div>

            <form onSubmit={handleEnterWithName} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="entry-guest-name"
                  className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]"
                >
                  Digite seu nome para acessar
                </label>
                <input
                  id="entry-guest-name"
                  type="text"
                  required
                  autoFocus
                  maxLength={60}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex.: Mariana"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer"
              >
                Acessar cardápio
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Party Header */}
            <section className="space-y-4 pb-6 border-b border-[#E3E1DA] dark:border-[#24242E]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138]">
                  Convite de {menu.hostName}
                  {!menu.active ? ' · Votação encerrada' : ''}
                </p>
                {menu.active && (
                  <button
                    type="button"
                    onClick={() => setGuestEntered(false)}
                    className="text-xs font-medium text-[#625E57] dark:text-[#A5A198] hover:underline cursor-pointer"
                  >
                    Trocar nome ({guestName})
                  </button>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight">
                {menu.title}
              </h1>
              {menu.note && (
                <p className="text-base text-[#524F49] dark:text-[#B5B1A8] max-w-2xl">
                  {menu.note}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#625E57] dark:text-[#A5A198] tabular-nums">
                <span>{menuDrinks.length} drinks no cardápio</span>
                <span aria-hidden="true">·</span>
                <span>{alcCount} com álcool</span>
                <span aria-hidden="true">·</span>
                <span>{zeroCount} sem álcool</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#161513] dark:text-[#F4F1EA]">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  {picks.length} {picks.length === 1 ? 'pessoa escolheu' : 'pessoas escolheram'}
                </span>
              </div>
            </section>

            {/* Category & dietary filters */}
            <div className="space-y-3">
              <div className="inline-flex items-center p-1 rounded-lg bg-[#EAE8E2] dark:bg-[#17171D]">
                {(
                  [
                    { id: 'todos', label: `Todos (${visibleMenuDrinks.length})` },
                    { id: 'alcoolico', label: `Com álcool (${alcCount})` },
                    { id: 'sem-alcool', label: `Sem álcool (${zeroCount})` },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      category === opt.id
                        ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                        : 'text-[#625E57] dark:text-[#9E9A92]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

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
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                          : 'bg-white dark:bg-[#141419] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drinks Selection Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDrinks.map((drink) => {
                const selection = selections[drink.id];
                const isSelected = Boolean(selection);
                const soldOutInfo = soldOutMap[drink.id];
                const isSoldOut = Boolean(soldOutInfo?.soldOut);
                const votes = voteCounts[drink.id] || 0;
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
                        <span>
                          {drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool'} ·{' '}
                          {drink.abvLabel}
                        </span>
                        {votes > 0 && (
                          <span className="font-mono tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                            {votes} {votes === 1 ? 'escolha' : 'escolhas'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewDrink(drink)}
                        className="text-left cursor-pointer"
                      >
                        <h2 className="font-display text-xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
                          {drink.name}
                        </h2>
                        <p className="mt-1 text-sm text-[#5C5952] dark:text-[#A8A49B] line-clamp-2">
                          {drink.subtitle}
                        </p>
                      </button>

                      {restrictions.length > 0 && (
                        <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px]">
                          {restrictions.slice(0, 2).map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-1 font-semibold text-[#8A6508] dark:text-[#FFE07A]"
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {tag.warningLabel}
                            </span>
                          ))}
                        </div>
                      )}

                      {menu.active && (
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
                              <div className="inline-flex items-center rounded-md border border-[#9B111E]/50 dark:border-[#F2C138]/60 bg-[#FAF9F6] dark:bg-[#0F0F14]">
                                <button
                                  type="button"
                                  aria-label={`Diminuir ${drink.name}`}
                                  onClick={() => adjustQuantity(drink.id, -1)}
                                  className="px-2.5 py-2 cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <span className="min-w-[1.9rem] text-center font-mono text-xs font-semibold tabular-nums">
                                  {selection.quantity}×
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Aumentar ${drink.name}`}
                                  onClick={() => adjustQuantity(drink.id, 1)}
                                  disabled={selection.quantity >= 10}
                                  className="px-2.5 py-2 disabled:opacity-35 cursor-pointer"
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
                                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] cursor-pointer whitespace-nowrap"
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
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Guest Choice Form */}
            {menu.active && (
              <section className="p-6 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-semibold">
                    {existingPick ? 'Atualizar suas escolhas' : 'Confirmar suas escolhas'}
                  </h2>
                  <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
                    {selectedItems.length === 0
                      ? 'Toque em "Escolher" ou no drink acima para ver ingredientes, avisos e avisar o anfitrião.'
                      : selectedItems.map(formatOrderItemLabel).join(', ')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-name"
                      className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]"
                    >
                      Seu nome
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      maxLength={60}
                      value={guestName}
                      onChange={(e) => {
                        setGuestName(e.target.value);
                        setNameInput(e.target.value);
                      }}
                      placeholder="Ex.: Mariana"
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-note"
                      className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]"
                    >
                      Recado ou preferência (opcional)
                    </label>
                    <input
                      id="guest-note"
                      type="text"
                      maxLength={140}
                      value={guestNote}
                      onChange={(e) => setGuestNote(e.target.value)}
                      placeholder="Ex.: prefiro com pouco açúcar"
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSubmit}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    <span>
                      {saving
                        ? 'Salvando...'
                        : existingPick
                          ? 'Atualizar minhas escolhas'
                          : 'Enviar minhas escolhas'}
                    </span>
                  </button>
                  <span className="text-xs text-[#625E57] dark:text-[#9E9A92]">
                    Sem login — salvo direto para a festa.
                  </span>
                </div>
              </section>
            )}

            {/* Live guest summary */}
            {picks.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold">Quem já escolheu</h2>
                <div className="divide-y divide-[#E5E3DC] dark:divide-[#24242E] rounded-xl border border-[#E5E3DC] dark:border-[#25252F] bg-white dark:bg-[#141419] px-5">
                  {picks.map((p) => {
                    const labels = p.drinkIds
                      .map((id) => menuDrinks.find((d) => d.id === id)?.name)
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <div
                        key={p.guestId}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-[#161513] dark:text-[#F4F1EA]">
                            {p.guestName}
                          </p>
                          {p.note && (
                            <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">{p.note}</p>
                          )}
                        </div>
                        <p className="text-xs text-[#5C5952] dark:text-[#A8A49B] sm:text-right">
                          {labels || 'Ainda sem drinks marcados'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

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

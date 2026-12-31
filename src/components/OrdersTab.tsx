import { useMemo, useState } from 'react';
import {
  Ban,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { getDrinkSoldOutReason } from '../data/drinkDietary';
import { INGREDIENT_MAP, INGREDIENTS } from '../data/ingredients';
import { AvailabilityState, DrinkRecipe, OrderItem, SoldOutMode } from '../types';

export interface DrinkOrder {
  id: string;
  guestName: string;
  drinkIds: string[];
  drinkNames: string[];
  items?: OrderItem[];
  note: string;
  status: 'pendente' | 'pronto';
  read: boolean;
  createdAt: string;
}

interface OrdersTabProps {
  orders: DrinkOrder[];
  drinks: DrinkRecipe[];
  availability: AvailabilityState;
  browserNotifState: NotificationPermission | 'unsupported';
  onRequestBrowserNotif: () => void;
  onMarkAllRead: () => void;
  onToggleStatus: (order: DrinkOrder) => void;
  onDeleteOrder: (orderId: string) => void;
  onClearDone: () => void;
  onOpenDrink: (drink: DrinkRecipe) => void;
  onAddOrderToShopping: (drinksToAdd: DrinkRecipe[]) => void;
  onToggleSoldOutDrink: (drinkId: string) => void;
  onToggleSoldOutIngredient: (ingredientId: string) => void;
  onSetSoldOutMode: (mode: SoldOutMode) => void;
  onClearSoldOut: () => void;
}

const QUICK_OUT_INGREDIENTS = [
  'hortela',
  'limao-tahiti',
  'limao-siciliano',
  'gelo',
  'morango',
  'maracuja',
  'agua-tonica',
  'agua-gas',
  'vodka',
  'gin',
  'cachaca',
  'rum-branco',
  'leite-condensado',
  'cafe-espresso',
];

function formatOrderTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function OrdersTab({
  orders,
  drinks,
  availability,
  browserNotifState,
  onRequestBrowserNotif,
  onMarkAllRead,
  onToggleStatus,
  onDeleteOrder,
  onClearDone,
  onOpenDrink,
  onAddOrderToShopping,
  onToggleSoldOutDrink,
  onToggleSoldOutIngredient,
  onSetSoldOutMode,
  onClearSoldOut,
}: OrdersTabProps) {
  const [stockPanelOpen, setStockPanelOpen] = useState(false);
  const [ingQuery, setIngQuery] = useState('');

  const unreadCount = orders.filter((o) => !o.read).length;
  const pendingCount = orders.filter((o) => o.status === 'pendente').length;
  const doneCount = orders.length - pendingCount;
  const drinkMap = useMemo(() => new Map(drinks.map((d) => [d.id, d])), [drinks]);

  const affectedDrinkCount = useMemo(
    () => drinks.filter((d) => getDrinkSoldOutReason(d, availability).soldOut).length,
    [drinks, availability]
  );

  const hasSoldOut =
    availability.soldOutDrinkIds.length > 0 || availability.soldOutIngredientIds.length > 0;

  const displayedIngredients = useMemo(() => {
    const q = ingQuery.trim().toLowerCase();
    if (!q) {
      return QUICK_OUT_INGREDIENTS.map((id) => INGREDIENT_MAP[id]).filter(Boolean);
    }
    return INGREDIENTS.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 18);
  }, [ingQuery]);

  const soldOutIngredientSet = useMemo(
    () => new Set(availability.soldOutIngredientIds),
    [availability.soldOutIngredientIds]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E1DA] dark:border-[#24242E]">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            Pedidos e notificações
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] dark:text-[#A8A49B] tabular-nums">
            {pendingCount} pendente{pendingCount === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-2">·</span>
            {doneCount} pronto{doneCount === 1 ? '' : 's'}
            {affectedDrinkCount > 0 && (
              <>
                <span aria-hidden="true" className="mx-2">·</span>
                <span className="text-[#9B111E] dark:text-[#F2C138]">
                  {affectedDrinkCount} esgotada{affectedDrinkCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {browserNotifState === 'default' && (
            <button
              type="button"
              onClick={onRequestBrowserNotif}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ativar alertas no aparelho</span>
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Marcar tudo como lido</span>
            </button>
          )}
          {doneCount > 0 && (
            <button
              type="button"
              onClick={onClearDone}
              className="px-3.5 py-2 text-xs font-medium rounded-md text-[#625E57] dark:text-[#A5A198] hover:text-[#9B111E] dark:hover:text-[#F28482] cursor-pointer"
            >
              Limpar prontos
            </button>
          )}
        </div>
      </div>

      {/* Collapsible quick sold-out control panel */}
      <section className="rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] overflow-hidden">
        <button
          type="button"
          aria-expanded={stockPanelOpen}
          onClick={() => setStockPanelOpen((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FAF9F6] dark:hover:bg-[#181820] transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#161513] dark:text-[#F4F1EA] flex items-center gap-2">
              <Ban className="w-4 h-4 text-[#9B111E] dark:text-[#F2C138]" aria-hidden="true" />
              <span>Acabou ingrediente ou bebida? (Esgotadas)</span>
            </p>
            <p className="text-xs text-[#625E57] dark:text-[#9E9A92] mt-0.5">
              {hasSoldOut
                ? `${affectedDrinkCount} bebida${affectedDrinkCount === 1 ? '' : 's'} indisponíve${affectedDrinkCount === 1 ? 'l' : 'is'} (${availability.soldOutMode === 'esconder' ? 'ocultas dos convidados' : 'sinalizadas como esgotadas'}).`
                : 'Toque para marcar hortelã, limão ou qualquer drink como esgotado em tempo real.'}
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-[#625E57] transition-transform ${stockPanelOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {stockPanelOpen && (
          <div className="px-5 pb-5 pt-3 border-t border-[#ECEAE3] dark:border-[#24242E] space-y-5">
            {/* Visibility mode toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-lg bg-[#EAE8E2] dark:bg-[#17171D] self-start">
                <button
                  type="button"
                  onClick={() => onSetSoldOutMode('sinalizar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    availability.soldOutMode === 'sinalizar'
                      ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-[#625E57] dark:text-[#9E9A92]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sinalizar como esgotada</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSoldOutMode('esconder')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    availability.soldOutMode === 'esconder'
                      ? 'bg-white dark:bg-[#262630] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-[#625E57] dark:text-[#9E9A92]'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Esconder dos convidados</span>
                </button>
              </div>

              {hasSoldOut && (
                <button
                  type="button"
                  onClick={onClearSoldOut}
                  className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 text-xs font-semibold rounded-md text-[#2D6A4F] dark:text-[#74C69D] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reativar tudo</span>
                </button>
              )}
            </div>

            {/* Depleted ingredient quick toggles */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
                  Marcar ingrediente que acabou (bloqueia todos os drinks que usam ele)
                </p>
                <input
                  type="text"
                  value={ingQuery}
                  onChange={(e) => setIngQuery(e.target.value)}
                  placeholder="Buscar ingrediente..."
                  className="sm:w-56 px-3 py-1.5 text-xs rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {displayedIngredients.map((ing) => {
                  const isOut = soldOutIngredientSet.has(ing.id);
                  return (
                    <button
                      key={ing.id}
                      type="button"
                      aria-pressed={isOut}
                      onClick={() => onToggleSoldOutIngredient(ing.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        isOut
                          ? 'bg-[#9B111E] border-[#9B111E] text-white'
                          : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9B111E] dark:hover:border-[#F2C138]'
                      }`}
                    >
                      {isOut && <Ban className="w-3 h-3" aria-hidden="true" />}
                      <span>{ing.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individually marked sold-out drinks */}
            {availability.soldOutDrinkIds.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#ECEAE3] dark:border-[#24242E]">
                <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
                  Bebidas marcadas manualmente como esgotadas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availability.soldOutDrinkIds.map((drinkId) => {
                    const name = drinkMap.get(drinkId)?.name || drinkId;
                    return (
                      <button
                        key={drinkId}
                        type="button"
                        onClick={() => onToggleSoldOutDrink(drinkId)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-[#9B111E]/40 bg-[#9B111E]/10 text-[#9B111E] dark:text-[#F4A1A2] cursor-pointer"
                        title="Toque para reativar"
                      >
                        <span>{name}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {orders.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-xl border border-dashed border-[#D8D4CB] dark:border-[#2C2C36] space-y-2">
          <p className="font-display text-xl">Nenhum pedido recebido ainda</p>
          <p className="text-sm text-[#625E57] dark:text-[#A8A49B] max-w-md mx-auto">
            Assim que um convidado escolher as bebidas e clicar em enviar, a notificação aparecerá aqui em tempo real.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const items: OrderItem[] =
              order.items && order.items.length > 0
                ? order.items
                : order.drinkIds.map((id, idx) => ({
                    drinkId: id,
                    drinkName: order.drinkNames[idx] || id,
                    quantity: 1,
                  }));
            const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
            const matchedDrinks = items
              .map((item) => drinkMap.get(item.drinkId))
              .filter((d): d is DrinkRecipe => Boolean(d));
            const isDone = order.status === 'pronto';

            return (
              <article
                key={order.id}
                className={`p-5 rounded-xl bg-white dark:bg-[#141419] border space-y-3.5 ${
                  !order.read && !isDone
                    ? 'border-[#9B111E] dark:border-[#F2C138]'
                    : 'border-[#E5E3DC] dark:border-[#25252F]'
                } ${isDone ? 'opacity-70' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold">{order.guestName}</h2>
                      <span className="font-mono text-xs tabular-nums text-[#625E57] dark:text-[#9E9A92]">
                        {formatOrderTime(order.createdAt)} · {totalUnits}{' '}
                        {totalUnits === 1 ? 'copo' : 'copos'}
                      </span>
                      {!order.read && !isDone && (
                        <span className="text-xs font-semibold text-[#9B111E] dark:text-[#F2C138]">
                          · Novo
                        </span>
                      )}
                    </div>
                    {order.note && (
                      <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">
                        Obs.: {order.note}
                      </p>
                    )}
                  </div>

                  <span
                    className={`text-xs font-medium ${
                      isDone
                        ? 'text-[#2D6A4F] dark:text-[#74C69D]'
                        : 'text-[#9B111E] dark:text-[#F2C138]'
                    }`}
                  >
                    {isDone ? 'Pronto' : 'Pendente'}
                  </span>
                </div>

                {/* Drinks list with quantity and preferred brand */}
                <div className="flex flex-wrap gap-2">
                  {items.map((item, idx) => {
                    const recipe = drinkMap.get(item.drinkId);
                    const content = (
                      <span className="inline-flex items-center gap-1.5">
                        {item.quantity > 1 && (
                          <span className="font-mono font-semibold text-[#9B111E] dark:text-[#F2C138] tabular-nums">
                            {item.quantity}×
                          </span>
                        )}
                        <span>{item.drinkName}</span>
                        {item.brand && (
                          <span className="text-[#625E57] dark:text-[#A5A198] font-normal">
                            · {item.brand}
                          </span>
                        )}
                      </span>
                    );

                    if (recipe) {
                      return (
                        <button
                          key={`${order.id}-${idx}`}
                          type="button"
                          onClick={() => onOpenDrink(recipe)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] hover:border-[#9B111E] dark:hover:border-[#F2C138] cursor-pointer"
                        >
                          {content}
                        </button>
                      );
                    }
                    return (
                      <span
                        key={`${order.id}-${idx}`}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#FAF9F6] dark:bg-[#0F0F14] border border-[#E5E3DC] dark:border-[#25252F]"
                      >
                        {content}
                      </span>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#EEECE6] dark:border-[#24242E] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(order)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        isDone
                          ? 'border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA]'
                          : 'bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isDone ? 'Reabrir pedido' : 'Marcar como pronto'}</span>
                    </button>

                    {matchedDrinks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onAddOrderToShopping(matchedDrinks)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EFECE6] dark:hover:bg-[#22222B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ingredientes na lista</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteOrder(order.id)}
                    aria-label={`Remover pedido de ${order.guestName}`}
                    className="p-1.5 rounded-md text-[#6E6A62] dark:text-[#96928A] hover:text-[#9B111E] dark:hover:text-[#F28482] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

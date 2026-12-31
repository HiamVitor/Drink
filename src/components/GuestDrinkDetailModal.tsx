import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Clock, Minus, Plus, Trash2, X } from 'lucide-react';
import { DRINK_BASE_MAP, getDrinkBaseId } from '../data/drinkBases';
import { getDrinkRestrictions, getDrinkSoldOutReason } from '../data/drinkDietary';
import { INGREDIENT_MAP } from '../data/ingredients';
import { AvailabilityState, DrinkRecipe } from '../types';
import { DrinkVisual } from './DrinkVisual';

interface GuestDrinkDetailModalProps {
  drink: DrinkRecipe | null;
  availability: AvailabilityState;
  initialQuantity?: number;
  initialBrand?: string;
  isSelected: boolean;
  onClose: () => void;
  onConfirm: (drink: DrinkRecipe, quantity: number, brand?: string) => void;
  onRemove?: (drinkId: string) => void;
}

const MAX_QTY = 10;

export function GuestDrinkDetailModal({
  drink,
  availability,
  initialQuantity = 1,
  initialBrand = '',
  isSelected,
  onClose,
  onConfirm,
  onRemove,
}: GuestDrinkDetailModalProps) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [brand, setBrand] = useState(initialBrand);

  useEffect(() => {
    if (!drink) return;
    setQuantity(Math.min(MAX_QTY, Math.max(1, initialQuantity || 1)));
    setBrand(initialBrand || '');
  }, [drink?.id, initialQuantity, initialBrand]);

  useEffect(() => {
    if (!drink) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drink, onClose]);

  if (!drink) return null;

  const baseId = getDrinkBaseId(drink);
  const baseInfo = DRINK_BASE_MAP[baseId];
  const brandVariants = baseInfo?.variants || [];
  const restrictions = getDrinkRestrictions(drink);
  const soldOutInfo = getDrinkSoldOutReason(drink, availability);
  const depletedIngredientSet = new Set(availability.soldOutIngredientIds);

  const hasLactose = restrictions.some((r) => r.id === 'lactose');
  const hasCaffeine = restrictions.some((r) => r.id === 'cafeina');
  const hasGluten = restrictions.some((r) => r.id === 'gluten');

  const handleConfirm = () => {
    if (soldOutInfo.soldOut) return;
    onConfirm(drink, quantity, brand.trim() || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-drink-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-h-[92vh] sm:max-w-2xl bg-[#F9F8F5] dark:bg-[#111116] text-[#161513] dark:text-[#F4F1EA] rounded-t-2xl sm:rounded-2xl border-t sm:border border-[#E3E1DA] dark:border-[#282832] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#E3E1DA] dark:border-[#24242E] bg-[#F9F8F5]/95 dark:bg-[#111116]/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs text-[#625E57] dark:text-[#A5A198] min-w-0 truncate">
            <span className="font-medium text-[#161513] dark:text-[#F4F1EA]">
              {baseInfo?.label || (drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{drink.style}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{drink.abvLabel}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes da bebida"
            className="p-1.5 rounded-md text-[#5C5952] dark:text-[#A8A49B] hover:text-[#161513] dark:hover:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Top photo + quick summary */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-5 relative">
              <DrinkVisual
                drink={drink}
                className={`w-full aspect-[4/3] rounded-xl ${soldOutInfo.soldOut ? 'grayscale opacity-70' : ''}`}
              />
              {soldOutInfo.soldOut && (
                <div className="absolute inset-x-3 bottom-3 px-2.5 py-1.5 rounded-md bg-[#161513]/90 text-white text-xs font-semibold text-center">
                  Esgotada
                </div>
              )}
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <h2
                id="guest-drink-modal-title"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight"
              >
                {drink.name}
              </h2>
              <p className="text-sm text-[#5C5952] dark:text-[#B5B1A8] leading-relaxed">
                {drink.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#625E57] dark:text-[#A5A198] pt-1">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {drink.prepMinutes} min
                </span>
                <span aria-hidden="true">·</span>
                <span>{drink.glass}</span>
                <span aria-hidden="true">·</span>
                <span>{drink.iceType}</span>
              </div>

              {drink.tastingNotes.length > 0 && (
                <p className="text-xs text-[#524F49] dark:text-[#BDB9B0] pt-1">
                  <span className="font-semibold text-[#161513] dark:text-[#F4F1EA]">Sabor: </span>
                  {drink.tastingNotes.join(' · ')}
                </p>
              )}
            </div>
          </div>

          {/* Sold-out alert */}
          {soldOutInfo.soldOut && (
            <div className="p-3.5 rounded-lg border border-[#9B111E]/40 dark:border-[#F28482]/40 bg-[#9B111E]/10 dark:bg-[#9B111E]/20 flex items-start gap-2.5 text-xs text-[#6E0913] dark:text-[#FECACA]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-semibold">Bebida indisponível no momento</p>
                <p>{soldOutInfo.reason || 'Esgotada nesta festa.'}</p>
              </div>
            </div>
          )}

          {/* Dietary / Restriction warnings */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
              Avisos e restrições
            </p>
            {restrictions.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {restrictions.map((tag) => (
                  <span
                    key={tag.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${
                      tag.id === 'lactose' || tag.id === 'gluten'
                        ? 'bg-[#FFF8DC] dark:bg-[#262010] border-[#F2C138]/50 text-[#8A6508] dark:text-[#FFE07A]'
                        : 'bg-[#FDECEC] dark:bg-[#2B1718] border-[#9B111E]/35 text-[#7A0B16] dark:text-[#F4A1A2]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    {tag.warningLabel}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#2D6A4F] dark:text-[#74C69D] inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {[
                    !hasLactose && 'Sem lactose',
                    !hasCaffeine && 'Sem cafeína',
                    !hasGluten && 'Sem glúten',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            )}
          </div>

          {/* Ingredients list */}
          <div className="space-y-2 pt-3 border-t border-[#E3E1DA] dark:border-[#24242E]">
            <h3 className="font-display text-lg font-semibold">Ingredientes que vão</h3>
            <ul className="divide-y divide-[#ECEAE3] dark:divide-[#23232D] border-y border-[#ECEAE3] dark:border-[#23232D]">
              {drink.ingredients.map((item) => {
                const info = INGREDIENT_MAP[item.ingredientId];
                const isDepleted = !item.optional && depletedIngredientSet.has(item.ingredientId);
                return (
                  <li
                    key={item.ingredientId}
                    className="py-2.5 flex items-baseline justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-medium ${
                          isDepleted
                            ? 'line-through text-[#9B111E] dark:text-[#F28482]'
                            : 'text-[#161513] dark:text-[#F4F1EA]'
                        }`}
                      >
                        {info?.name || item.ingredientId}
                      </span>
                      {item.optional && (
                        <span className="ml-1.5 text-xs text-[#78746C] dark:text-[#8E8A82]">
                          (opcional)
                        </span>
                      )}
                      {isDepleted && (
                        <span className="ml-1.5 text-xs font-semibold text-[#9B111E] dark:text-[#F28482]">
                          (acabou)
                        </span>
                      )}
                      {item.note && (
                        <p className="text-xs text-[#6B675F] dark:text-[#96928A]">{item.note}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Brand preference selector (when base has brand variants) */}
          {!soldOutInfo.soldOut && brandVariants.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
                  Marca ou variação preferida (opcional)
                </p>
                <span className="text-[11px] text-[#78746C] dark:text-[#8E8A82]">
                  {baseInfo?.label}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={brand === ''}
                  onClick={() => setBrand('')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    brand === ''
                      ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                      : 'bg-white dark:bg-[#16161C] border-[#DCD9D1] dark:border-[#2C2C36] text-[#4B4842] dark:text-[#C5C1B8]'
                  }`}
                >
                  Qualquer disponível
                </button>
                {brandVariants.map((variant) => {
                  const active = brand === variant.name;
                  return (
                    <button
                      key={variant.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBrand(active ? '' : variant.name)}
                      title={variant.styleNote}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                          : 'bg-white dark:bg-[#16161C] border-[#DCD9D1] dark:border-[#2C2C36] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                      }`}
                    >
                      {variant.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky action bar */}
        <div className="shrink-0 p-4 border-t border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2] dark:bg-[#0F0F14] flex flex-wrap items-center justify-between gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {soldOutInfo.soldOut ? (
            <button
              type="button"
              disabled
              className="w-full py-2.5 text-sm font-semibold rounded-md bg-[#E3E1DA] dark:bg-[#24242E] text-[#6E6A62] dark:text-[#8E8A82] cursor-not-allowed"
            >
              Indisponível no momento
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Quantidade"
                  className="inline-flex items-center rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#16161C]"
                >
                  <button
                    type="button"
                    aria-label="Diminuir quantidade"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="p-2 text-[#161513] dark:text-[#F4F1EA] disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[2.25rem] text-center font-mono text-sm font-semibold tabular-nums">
                    {quantity}×
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar quantidade"
                    onClick={() => setQuantity((q) => Math.min(MAX_QTY, q + 1))}
                    disabled={quantity >= MAX_QTY}
                    className="p-2 text-[#161513] dark:text-[#F4F1EA] disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {isSelected && onRemove && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemove(drink.id);
                      onClose();
                    }}
                    aria-label="Remover do pedido"
                    className="p-2 rounded-md text-[#6E6A62] dark:text-[#96928A] hover:text-[#9B111E] dark:hover:text-[#F28482] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSelected
                    ? `Atualizar (${quantity}×${brand ? ` · ${brand}` : ''})`
                    : `Adicionar ${quantity}×${brand ? ` · ${brand}` : ''}`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

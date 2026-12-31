import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  Bookmark,
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { DRINK_BASE_MAP, getDrinkBaseId } from '../data/drinkBases';
import { getDrinkRestrictions } from '../data/drinkDietary';
import { DRINK_MAP } from '../data/drinks';
import { formatAmount, INGREDIENT_MAP } from '../data/ingredients';
import { DrinkRecipe, IngredientCategory } from '../types';
import { DrinkVisual } from './DrinkVisual';

interface RecipeModalProps {
  drink: DrinkRecipe | null;
  pantryIds: Set<string>;
  isFavorite: boolean;
  isAdmin?: boolean;
  isSoldOut?: boolean;
  soldOutReason?: string | null;
  onToggleSoldOutDrink?: (drinkId: string) => void;
  onClose: () => void;
  onToggleFavorite: (drinkId: string) => void;
  onAddMissingToShopping: (drink: DrinkRecipe, servings: number) => void;
  onAddBrandToShopping: (label: string, category: IngredientCategory, unit: string) => void;
  onOpenDrink: (drink: DrinkRecipe) => void;
}

const SERVING_OPTIONS = [1, 2, 4, 8];

export function RecipeModal({
  drink,
  pantryIds,
  isFavorite,
  isAdmin = false,
  isSoldOut = false,
  soldOutReason = null,
  onToggleSoldOutDrink,
  onClose,
  onToggleFavorite,
  onAddMissingToShopping,
  onAddBrandToShopping,
  onOpenDrink,
}: RecipeModalProps) {
  const [servings, setServings] = useState(1);
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [activeTimerStep, setActiveTimerStep] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Reset modal local state when drink changes
  useEffect(() => {
    setServings(1);
    setDoneSteps(new Set());
    setActiveTimerStep(null);
    setSecondsLeft(0);
    setTimerRunning(false);
  }, [drink?.id]);

  // Countdown tick
  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  // ESC to close + prevent body scroll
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

  const missingCount = drink.ingredients.filter(
    (ing) => !ing.optional && !pantryIds.has(ing.ingredientId)
  ).length;
  const counterpart = drink.counterpartId ? DRINK_MAP[drink.counterpartId] : undefined;

  const toggleStep = (index: number) => {
    setDoneSteps((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const startTimer = (stepIdx: number, duration: number) => {
    if (activeTimerStep === stepIdx && secondsLeft > 0) {
      setTimerRunning((r) => !r);
    } else {
      setActiveTimerStep(stepIdx);
      setSecondsLeft(duration);
      setTimerRunning(true);
    }
  };

  const resetTimer = (duration: number) => {
    setTimerRunning(false);
    setSecondsLeft(duration);
  };

  const completedRatio = Math.round((doneSteps.size / drink.steps.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 lg:p-6 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[92vh] max-w-5xl bg-[#F9F8F5] dark:bg-[#111116] text-[#161513] dark:text-[#F4F1EA] sm:rounded-2xl border-0 sm:border border-[#E3E1DA] dark:border-[#282832] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky modal header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 pt-[max(1rem,env(safe-area-inset-top))] border-b border-[#E3E1DA] dark:border-[#24242E] bg-[#F9F8F5]/95 dark:bg-[#111116]/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs text-[#625E57] dark:text-[#A5A198] min-w-0 truncate">
            <span className="font-medium text-[#161513] dark:text-[#F4F1EA]">
              {drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{drink.style}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{drink.abvLabel}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isAdmin && onToggleSoldOutDrink && (
              <button
                type="button"
                onClick={() => onToggleSoldOutDrink(drink.id)}
                aria-pressed={isSoldOut}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  isSoldOut
                    ? 'bg-[#9B111E] text-white'
                    : 'text-[#5C5952] dark:text-[#A8A49B] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26]'
                }`}
              >
                <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{isSoldOut ? 'Esgotada' : 'Marcar esgotada'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFavorite(drink.id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                isFavorite
                  ? 'text-[#9B111E] dark:text-[#F2C138]'
                  : 'text-[#5C5952] dark:text-[#A8A49B] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{isFavorite ? 'Salvo' : 'Salvar'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar receita"
              className="p-2 rounded-md text-[#5C5952] dark:text-[#A8A49B] hover:text-[#161513] dark:hover:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="p-5 sm:p-8 space-y-8">
          {/* Top split: photo + overview */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5">
              <DrinkVisual drink={drink} className="w-full aspect-[4/3] rounded-xl" />
            </div>

            <div className="md:col-span-7 space-y-4">
              <h2
                id="recipe-modal-title"
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA]"
              >
                {drink.name}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#524F49] dark:text-[#BDB9B0]">
                {drink.description}
              </p>

              {/* Unboxed key specs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E5E3DC] dark:border-[#24242E] text-sm">
                <div>
                  <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">Tempo</p>
                  <p className="font-medium inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {drink.prepMinutes} min
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">Dificuldade</p>
                  <p className="font-medium">{drink.difficulty}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">Copo</p>
                  <p className="font-medium truncate">{drink.glass}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">Gelo</p>
                  <p className="font-medium truncate">{drink.iceType}</p>
                </div>
              </div>

              <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">
                Notas: {drink.tastingNotes.join(' · ')}
              </p>

              {(() => {
                const restrictions = getDrinkRestrictions(drink);
                if (restrictions.length === 0 && !isSoldOut) return null;
                return (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {isSoldOut && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-[#9B111E]/15 text-[#9B111E] dark:text-[#F4A1A2]">
                        <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                        Esgotada{soldOutReason ? ` · ${soldOutReason}` : ''}
                      </span>
                    )}
                    {restrictions.map((tag) => (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border border-[#F2C138]/50 bg-[#FFF8DC] dark:bg-[#262010] text-[#8A6508] dark:text-[#FFE07A]"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        {tag.warningLabel}
                      </span>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Ingredients + Steps */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[#E3E1DA] dark:border-[#24242E]">
            {/* Ingredients column */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-2xl font-semibold">Ingredientes</h3>

                {/* Serving multiplier */}
                <div
                  role="group"
                  aria-label="Multiplicar doses"
                  className="inline-flex items-center p-1 rounded-md bg-[#EAE8E2] dark:bg-[#191922]"
                >
                  {SERVING_OPTIONS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setServings(count)}
                      className={`px-2.5 py-1 font-mono text-xs font-medium rounded tabular-nums transition-colors cursor-pointer ${
                        servings === count
                          ? 'bg-white dark:bg-[#2A2A36] text-[#161513] dark:text-[#F4F1EA] shadow-sm'
                          : 'text-[#625E57] dark:text-[#9E9A92] hover:text-[#161513] dark:hover:text-[#F4F1EA]'
                      }`}
                    >
                      {count}×
                    </button>
                  ))}
                </div>
              </div>

              <ul className="divide-y divide-[#E8E6DF] dark:divide-[#23232D] border-y border-[#E8E6DF] dark:border-[#23232D]">
                {drink.ingredients.map((item) => {
                  const info = INGREDIENT_MAP[item.ingredientId];
                  const hasAtHome = pantryIds.has(item.ingredientId);
                  return (
                    <li key={item.ingredientId} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#161513] dark:text-[#F4F1EA]">
                          {info?.name || item.ingredientId}
                          {item.optional && (
                            <span className="ml-1.5 text-xs font-normal text-[#78746C] dark:text-[#8E8A82]">
                              (opcional)
                            </span>
                          )}
                        </p>
                        {item.note && (
                          <p className="text-xs text-[#6B675F] dark:text-[#96928A]">{item.note}</p>
                        )}
                        {pantryIds.size > 0 && (
                          <p
                            className={`text-xs mt-0.5 ${
                              hasAtHome
                                ? 'text-[#2D6A4F] dark:text-[#74C69D]'
                                : 'text-[#9B111E] dark:text-[#F2C138]'
                            }`}
                          >
                            {hasAtHome ? 'Você tem em casa' : 'Falta em casa'}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-sm tabular-nums text-[#161513] dark:text-[#F4F1EA] whitespace-nowrap shrink-0">
                        {formatAmount(item.amount * servings, item.unit)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onClick={() => onAddMissingToShopping(drink, servings)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {pantryIds.size > 0 && missingCount > 0
                    ? `Adicionar ${missingCount} faltante${missingCount === 1 ? '' : 's'} à lista`
                    : 'Adicionar ingredientes à lista'}
                </span>
              </button>

              {/* Popular brands / variants for this drink base */}
              {(() => {
                const base = DRINK_BASE_MAP[getDrinkBaseId(drink)];
                if (!base || base.variants.length === 0) return null;
                return (
                  <div className="pt-4 border-t border-[#E5E3DC] dark:border-[#24242E] space-y-2.5">
                    <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
                      Sugestões para {base.label} — toque para incluir na lista
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {base.variants.map((variant) => (
                        <button
                          key={variant.name}
                          type="button"
                          onClick={() =>
                            onAddBrandToShopping(
                              variant.shoppingLabel,
                              base.shoppingCategory,
                              base.defaultUnit
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] text-[#161513] dark:text-[#F4F1EA] hover:border-[#9B111E] dark:hover:border-[#F2C138] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3 h-3 text-[#9B111E] dark:text-[#F2C138]" aria-hidden="true" />
                          <span>{variant.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Party tip */}
              <div className="pt-4 border-t border-[#E5E3DC] dark:border-[#24242E] space-y-1">
                <p className="text-xs font-semibold text-[#625E57] dark:text-[#9E9A92]">
                  Dica para festa
                </p>
                <p className="text-sm leading-relaxed text-[#46433E] dark:text-[#BDB9B0]">
                  {drink.partyTip}
                </p>
              </div>
            </div>

            {/* Step-by-step column */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-2xl font-semibold">Passo a passo</h3>
                <span className="font-mono text-xs tabular-nums text-[#625E57] dark:text-[#A5A198]">
                  {doneSteps.size}/{drink.steps.length} concluídos
                </span>
              </div>

              {/* Clean progress bar */}
              <div className="h-1.5 w-full rounded-full bg-[#E6E4DD] dark:bg-[#22222B] overflow-hidden">
                <div
                  className="h-full bg-[#9B111E] dark:bg-[#F2C138] transition-all duration-200"
                  style={{ width: `${completedRatio}%` }}
                />
              </div>

              <ol className="space-y-4">
                {drink.steps.map((step, index) => {
                  const isDone = doneSteps.has(index);
                  const isThisTimerActive = activeTimerStep === index;

                  return (
                    <li
                      key={step.title}
                      className={`p-4 sm:p-5 rounded-xl border transition-colors ${
                        isDone
                          ? 'bg-[#F0EFEA] dark:bg-[#17171D] border-[#DEDCD4] dark:border-[#2A2A34]'
                          : 'bg-white dark:bg-[#16161C] border-[#E5E3DC] dark:border-[#282833]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={() => toggleStep(index)}
                          aria-pressed={isDone}
                          aria-label={`Marcar etapa ${index + 1} como concluída`}
                          className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                            isDone
                              ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white dark:bg-[#74C69D] dark:border-[#74C69D] dark:text-[#0B0B0E]'
                              : 'border-[#C7C3BA] dark:border-[#3D3D4B] text-[#5C5952] dark:text-[#B5B1A8] hover:border-[#161513] dark:hover:border-[#F4F1EA]'
                          }`}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : index + 1}
                        </button>

                        <div className="space-y-2 flex-1 min-w-0">
                          <h4
                            className={`text-base font-semibold ${
                              isDone
                                ? 'line-through text-[#78746C] dark:text-[#7E7B74]'
                                : 'text-[#161513] dark:text-[#F4F1EA]'
                            }`}
                          >
                            {step.title}
                          </h4>
                          <p className="text-sm sm:text-[15px] leading-relaxed text-[#46433E] dark:text-[#CBC7BE]">
                            {step.instruction}
                          </p>
                          {step.tip && (
                            <p className="text-xs text-[#6B675F] dark:text-[#9C988F]">
                              Dica: {step.tip}
                            </p>
                          )}

                          {/* Interactive Timer per step */}
                          {step.timerSeconds && (
                            <div className="pt-2 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startTimer(index, step.timerSeconds!)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
                                  isThisTimerActive && timerRunning
                                    ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                                    : 'border-[#D4D0C7] dark:border-[#31313D] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#F0EEE8] dark:hover:bg-[#22222B]'
                                }`}
                              >
                                {isThisTimerActive && timerRunning ? (
                                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : isThisTimerActive && secondsLeft > 0 ? (
                                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span className="font-mono">
                                  {isThisTimerActive
                                    ? secondsLeft === 0
                                      ? 'Pronto!'
                                      : `${secondsLeft}s`
                                    : `Cronômetro ${step.timerSeconds}s`}
                                </span>
                              </button>

                              {isThisTimerActive && (
                                <button
                                  type="button"
                                  onClick={() => resetTimer(step.timerSeconds!)}
                                  aria-label="Reiniciar cronômetro"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#625E57] dark:text-[#A5A198] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Reiniciar</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Counterpart drink recommendation */}
              {counterpart && (
                <div className="pt-4 border-t border-[#E5E3DC] dark:border-[#24242E] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">
                      {counterpart.category === 'sem-alcool'
                        ? 'Alternativa sem álcool equivalente'
                        : 'Alternativa com álcool equivalente'}
                    </p>
                    <p className="font-display text-lg font-medium text-[#161513] dark:text-[#F4F1EA]">
                      {counterpart.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDrink(counterpart)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#D4D0C7] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ver receita</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Minus, Plus, Trash2 } from 'lucide-react';
import { INGREDIENT_CATEGORIES, INGREDIENT_ORDER } from '../data/ingredients';
import { IngredientCategory, ShoppingItem } from '../types';

interface ShoppingListTabProps {
  items: ShoppingItem[];
  onToggleItem: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onAddCustomItem: (name: string, category: IngredientCategory, quantity: number, unit: string) => void;
  onClearChecked: () => void;
  onMoveCheckedToPantry: () => void;
  onGoToRecipes: () => void;
  onNotify: (message: string) => void;
}

export function ShoppingListTab({
  items,
  onToggleItem,
  onUpdateQuantity,
  onRemoveItem,
  onAddCustomItem,
  onClearChecked,
  onMoveCheckedToPantry,
  onGoToRecipes,
  onNotify,
}: ShoppingListTabProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<IngredientCategory>('mixers');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('un.');

  const checkedItems = useMemo(() => items.filter((i) => i.checked), [items]);
  const pendingCount = items.length - checkedItems.length;
  const checkedWithIngredientId = useMemo(
    () => checkedItems.filter((i) => Boolean(i.ingredientId)).length,
    [checkedItems]
  );

  const grouped = useMemo(() => {
    const groups: Record<IngredientCategory, ShoppingItem[]> = {
      destilados: [],
      frutas: [],
      mixers: [],
      despensa: [],
    };
    for (const item of items) {
      groups[item.category].push(item);
    }
    return groups;
  }, [items]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const qty = Math.max(1, Number(quantity) || 1);
    onAddCustomItem(trimmed, category, qty, unit.trim() || 'un.');
    setName('');
    setQuantity('1');
  };

  const handleCopy = async () => {
    const lines: string[] = ['Lista de Compras — Drinks', ''];
    for (const cat of INGREDIENT_ORDER) {
      const groupItems = grouped[cat];
      if (groupItems.length === 0) continue;
      lines.push(INGREDIENT_CATEGORIES[cat].label);
      for (const item of groupItems) {
        const mark = item.checked ? '[x]' : '[ ]';
        lines.push(`${mark} ${item.name} — ${item.quantity} ${item.unit}`);
      }
      lines.push('');
    }
    const text = lines.join('\n').trim();
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Lista copiada para a área de transferência.');
    } catch {
      onNotify('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div className="space-y-10 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E1DA] dark:border-[#24242E]">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA]">
            Lista de compras
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] dark:text-[#A8A49B]">
            Itens organizados por setor para agilizar as compras. O que você marcar como comprado pode ir direto para a aba Na minha casa.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#D4D0C7] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#1E1E26] whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copiar lista</span>
            </button>
          </div>
        )}
      </div>

      {/* Add custom item form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 sm:p-5 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F]"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Adicionar item extra (ex.: copos descartáveis, canudos)..."
          aria-label="Nome do item"
          className="sm:col-span-5 px-3 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0E0E13] text-[#161513] dark:text-[#F4F1EA] placeholder:text-[#8A867E] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as IngredientCategory)}
          aria-label="Categoria do item"
          className="sm:col-span-3 px-3 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0E0E13] text-[#161513] dark:text-[#F4F1EA] cursor-pointer"
        >
          {INGREDIENT_ORDER.map((cat) => (
            <option key={cat} value={cat}>
              {INGREDIENT_CATEGORIES[cat].shortLabel}
            </option>
          ))}
        </select>
        <div className="sm:col-span-2 flex gap-2">
          <input
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-label="Quantidade"
            className="w-16 px-2.5 py-2 text-sm font-mono tabular-nums rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0E0E13] text-[#161513] dark:text-[#F4F1EA]"
          />
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            aria-label="Unidade"
            className="w-full min-w-0 px-2.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0E0E13] text-[#161513] dark:text-[#F4F1EA]"
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] hover:opacity-90 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Adicionar</span>
        </button>
      </form>

      {/* Summary & batch actions */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <p className="text-[#625E57] dark:text-[#A5A198] tabular-nums">
            <span className="font-mono font-medium text-[#161513] dark:text-[#F4F1EA]">
              {pendingCount}
            </span>{' '}
            pendente{pendingCount === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="font-mono font-medium text-[#161513] dark:text-[#F4F1EA]">
              {checkedItems.length}
            </span>{' '}
            marcado{checkedItems.length === 1 ? '' : 's'}
          </p>

          {checkedItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {checkedWithIngredientId > 0 && (
                <button
                  type="button"
                  onClick={onMoveCheckedToPantry}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] dark:text-[#74C69D] hover:underline cursor-pointer"
                >
                  <span>Mover comprados para Na minha casa</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClearChecked}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9B111E] dark:text-[#F2C138] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpar marcados</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* List by aisle */}
      {items.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-xl border border-dashed border-[#D8D4CB] dark:border-[#2C2C36] space-y-3">
          <p className="font-display text-2xl text-[#161513] dark:text-[#F4F1EA]">
            Sua lista está vazia
          </p>
          <p className="text-sm text-[#625E57] dark:text-[#A5A198] max-w-md mx-auto">
            Abra qualquer receita e clique em Adicionar faltantes à lista, ou inclua itens extras no formulário acima.
          </p>
          <button
            type="button"
            onClick={onGoToRecipes}
            className="mt-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer"
          >
            Explorar receitas
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {INGREDIENT_ORDER.map((cat) => {
            const groupItems = grouped[cat];
            if (groupItems.length === 0) return null;
            return (
              <section key={cat} className="space-y-2">
                <div className="flex items-baseline justify-between pb-2 border-b border-[#E3E1DA] dark:border-[#24242E]">
                  <h2 className="font-display text-xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
                    {INGREDIENT_CATEGORIES[cat].label}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#625E57] dark:text-[#9E9A92]">
                    {groupItems.length} {groupItems.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>

                <ul className="divide-y divide-[#ECEAE3] dark:divide-[#202029]">
                  {groupItems.map((item) => (
                    <li
                      key={item.id}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={item.checked}
                          aria-label={`Marcar ${item.name} como comprado`}
                          onClick={() => onToggleItem(item.id)}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            item.checked
                              ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white dark:bg-[#74C69D] dark:border-[#74C69D] dark:text-[#0B0B0E]'
                              : 'border-[#C5C0B6] dark:border-[#3A3A47] hover:border-[#161513] dark:hover:border-[#F4F1EA]'
                          }`}
                        >
                          {item.checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              item.checked
                                ? 'line-through text-[#8A867E] dark:text-[#6E6B64]'
                                : 'text-[#161513] dark:text-[#F4F1EA]'
                            }`}
                          >
                            {item.name}
                          </p>
                          {item.sources.length > 0 && (
                            <p className="text-xs text-[#726E66] dark:text-[#8E8A82] truncate">
                              Para: {item.sources.join(', ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center border border-[#DCD9D1] dark:border-[#2C2C36] rounded-md bg-white dark:bg-[#141419]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            aria-label={`Diminuir quantidade de ${item.name}`}
                            className="p-1.5 text-[#625E57] dark:text-[#A5A198] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="px-2 font-mono text-xs tabular-nums text-[#161513] dark:text-[#F4F1EA] whitespace-nowrap">
                            {Math.round(item.quantity * 10) / 10} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            aria-label={`Aumentar quantidade de ${item.name}`}
                            className="p-1.5 text-[#625E57] dark:text-[#A5A198] hover:text-[#161513] dark:hover:text-[#F4F1EA] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remover ${item.name}`}
                          className="p-2 text-[#848078] hover:text-[#9B111E] dark:hover:text-[#F2C138] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

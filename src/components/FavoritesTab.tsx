import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink, LogIn, Plus, Share2, Trash2 } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  createOrUpdatePartyMenu,
  deletePartyMenu,
  loadUserPartyMenus,
  PartyMenuDoc,
  PartyMenuPickDoc,
  subscribePartyMenuPicks,
} from '../services/cloudSync';
import { DRINKS } from '../data/drinks';
import { DrinkRecipe } from '../types';
import { DrinkVisual } from './DrinkVisual';

interface FavoritesTabProps {
  favorites: DrinkRecipe[];
  user: User | null;
  isAdmin: boolean;
  onOpenDrink: (drink: DrinkRecipe) => void;
  onToggleFavorite: (drinkId: string) => void;
  onAddMenuToShopping: (drinks: DrinkRecipe[]) => void;
  onGoToRecipes: () => void;
  onRequestSignIn: () => void;
  onOpenMenuPreview: (menuId: string) => void;
  onNotify: (message: string) => void;
}

export function FavoritesTab({
  favorites,
  user,
  isAdmin,
  onOpenDrink,
  onToggleFavorite,
  onAddMenuToShopping,
  onGoToRecipes,
  onRequestSignIn,
  onOpenMenuPreview,
  onNotify,
}: FavoritesTabProps) {
  const [guests, setGuests] = useState(8);
  const [hours, setHours] = useState(4);

  const [partyMenu, setPartyMenu] = useState<PartyMenuDoc | null>(null);
  const [menuTitle, setMenuTitle] = useState('Cardápio da festa');
  const [hostName, setHostName] = useState('Hiam Vitor');
  const [menuNote, setMenuNote] = useState('');
  const [menuBusy, setMenuBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [picks, setPicks] = useState<PartyMenuPickDoc[]>([]);

  useEffect(() => {
    if (!user) {
      setPartyMenu(null);
      setPicks([]);
      return;
    }
    let active = true;
    loadUserPartyMenus(user.uid)
      .then((menus) => {
        if (!active) return;
        const latest = menus[0] || null;
        setPartyMenu(latest);
        if (latest) {
          setMenuTitle(latest.title);
          setHostName(latest.hostName);
          setMenuNote(latest.note);
        }
      })
      .catch(() => {
        if (!active) return;
        setPartyMenu(null);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || !partyMenu) {
      setPicks([]);
      return;
    }
    const unsub = subscribePartyMenuPicks(
      partyMenu.id,
      (list) => setPicks(list),
      () => setPicks([])
    );
    return unsub;
  }, [user, partyMenu?.id]);

  const shareUrl = useMemo(() => {
    if (!partyMenu) return '';
    return `${window.location.origin}${window.location.pathname}?menu=${partyMenu.id}`;
  }, [partyMenu]);

  const voteRanking = useMemo(() => {
    if (!partyMenu) return [];
    const counts: Record<string, number> = {};
    for (const p of picks) {
      for (const id of p.drinkIds) {
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    const nameMap = new Map(DRINKS.map((d) => [d.id, d.name]));
    return partyMenu.drinkIds
      .map((id) => ({
        id,
        name: nameMap.get(id) || id,
        votes: counts[id] || 0,
      }))
      .sort((a, b) => b.votes - a.votes);
  }, [partyMenu, picks]);

  const handlePublishMenu = async (activeState = true) => {
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (favorites.length === 0) {
      onNotify('Salve pelo menos 1 drink nos favoritos para criar o cardápio.');
      return;
    }
    setMenuBusy(true);
    try {
      const id = await createOrUpdatePartyMenu({
        menuId: partyMenu?.id,
        ownerId: user.uid,
        hostName: hostName.trim() || user.displayName?.split(' ')[0] || 'Anfitrião',
        title: menuTitle.trim() || 'Cardápio da festa',
        note: menuNote.trim(),
        drinkIds: favorites.slice(0, 40).map((d) => d.id),
        active: activeState,
      });
      setPartyMenu({
        id,
        ownerId: user.uid,
        hostName: hostName.trim() || user.displayName?.split(' ')[0] || 'Anfitrião',
        title: menuTitle.trim() || 'Cardápio da festa',
        note: menuNote.trim(),
        drinkIds: favorites.slice(0, 40).map((d) => d.id),
        active: activeState,
      });
      onNotify(
        partyMenu
          ? activeState
            ? 'Cardápio atualizado com seus favoritos atuais.'
            : 'Votação encerrada.'
          : 'Link do cardápio criado e pronto para compartilhar.'
      );
    } finally {
      setMenuBusy(false);
    }
  };

  const handleToggleActive = async () => {
    if (!user || !partyMenu) return;
    setMenuBusy(true);
    try {
      const nextActive = !partyMenu.active;
      await createOrUpdatePartyMenu({
        menuId: partyMenu.id,
        ownerId: user.uid,
        hostName: partyMenu.hostName,
        title: partyMenu.title,
        note: partyMenu.note,
        drinkIds: partyMenu.drinkIds,
        active: nextActive,
      });
      setPartyMenu({ ...partyMenu, active: nextActive });
      onNotify(nextActive ? 'Cardápio reaberto para escolhas.' : 'Votação encerrada.');
    } finally {
      setMenuBusy(false);
    }
  };

  const handleDeleteMenu = async () => {
    if (!user || !partyMenu) return;
    setMenuBusy(true);
    try {
      await deletePartyMenu(partyMenu.id);
      setPartyMenu(null);
      setPicks([]);
      onNotify('Cardápio compartilhado removido.');
    } finally {
      setMenuBusy(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onNotify('Link copiado! Envie para seus convidados.');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onNotify('Não foi possível copiar automaticamente. Selecione o link acima.');
    }
  };

  const handleCopyPicksSummary = async () => {
    if (!partyMenu || picks.length === 0) return;
    const nameMap = new Map(DRINKS.map((d) => [d.id, d.name]));
    const lines = [
      `Escolhas — ${partyMenu.title} (${picks.length} convidado${picks.length === 1 ? '' : 's'})`,
      '',
      ...picks.map((p) => {
        const chosen = p.drinkIds.map((id) => nameMap.get(id) || id).join(', ');
        const notePart = p.note ? ` (${p.note})` : '';
        return `• ${p.guestName}: ${chosen || 'nenhum drink ainda'}${notePart}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('Resumo das escolhas copiado.');
    } catch {
      onNotify('Não foi possível copiar o resumo.');
    }
  };

  const estimatedDrinks = Math.round(guests * hours * 1.15);
  const iceKg = Math.ceil((guests * hours * 0.16) * 2) / 2;
  const mixersLiters = Math.ceil((estimatedDrinks * 0.14) * 2) / 2;
  const limesCount = Math.ceil(estimatedDrinks * 0.6);

  const alcCount = favorites.filter((d) => d.category === 'alcoolico').length;
  const zeroCount = favorites.length - alcCount;

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E1DA] dark:border-[#24242E]">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA]">
            Favoritos e menu da festa
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] dark:text-[#A8A49B]">
            Salve sua seleção da noite e planeje gelo, mixers e compras sem sobrar nem faltar.
          </p>
        </div>

        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() => onAddMenuToShopping(favorites)}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar menu à lista</span>
          </button>
        )}
      </div>

      {/* Saved Drinks Grid */}
      <section className="space-y-5">
        {favorites.length > 0 && (
          <p className="text-xs text-[#625E57] dark:text-[#A5A198] tabular-nums">
            {favorites.length} salvo{favorites.length === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-2">·</span>
            {alcCount} com álcool
            <span aria-hidden="true" className="mx-2">·</span>
            {zeroCount} sem álcool
          </p>
        )}

        {favorites.length === 0 ? (
          <div className="py-14 px-6 text-center rounded-xl border border-dashed border-[#D8D4CB] dark:border-[#2C2C36] space-y-3">
            <p className="font-display text-xl text-[#161513] dark:text-[#F4F1EA]">
              Nenhum drink salvo ainda
            </p>
            <p className="text-sm text-[#625E57] dark:text-[#A5A198] max-w-md mx-auto">
              Toque no ícone de marcador nas receitas para montar o cardápio da sua próxima reunião ou festa.
            </p>
            <button
              type="button"
              onClick={onGoToRecipes}
              className="mt-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer"
            >
              Ver catálogo de drinks
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((drink) => (
              <article
                key={drink.id}
                className="group flex flex-col bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onOpenDrink(drink)}
                  className="block w-full text-left cursor-pointer"
                >
                  <DrinkVisual drink={drink} className="w-full aspect-[4/3]" />
                </button>
                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">
                      {drink.category === 'alcoolico' ? 'Com álcool' : 'Sem álcool'}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {drink.prepMinutes} min
                    </p>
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
                    onClick={() => onToggleFavorite(drink.id)}
                    aria-label={`Remover ${drink.name} dos favoritos`}
                    className="p-1.5 text-[#9B111E] dark:text-[#F2C138] hover:opacity-75 cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-4 h-4 fill-current" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Shareable Party Menu Section */}
      <section className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
              Compartilhar cardápio da festa
            </h2>
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
              Gere um link para seus convidados verem os drinks salvos e escolherem o que querem beber.
            </p>
          </div>
          {partyMenu && (
            <span className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138] shrink-0">
              {partyMenu.active ? 'Aberto para escolhas' : 'Votação encerrada'}
            </span>
          )}
        </div>

        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#ECEAE3] dark:border-[#24242E]">
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
              {isAdmin
                ? 'Administrador Hiam Vitor ativo. Conecte a conta Google do anfitrião para publicar e salvar o link do cardápio.'
                : 'Seus convidados não precisam de conta Google — eles acessam só com o nome. Conecte a conta Google do anfitrião para gerar o link.'}
            </p>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Conectar conta Google</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5 pt-3 border-t border-[#ECEAE3] dark:border-[#24242E]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="menu-title" className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                  Título do cardápio
                </label>
                <input
                  id="menu-title"
                  type="text"
                  maxLength={80}
                  value={menuTitle}
                  onChange={(e) => setMenuTitle(e.target.value)}
                  placeholder="Ex.: Churrasco de sábado"
                  className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="menu-host" className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                  Seu nome (anfitrião)
                </label>
                <input
                  id="menu-host"
                  type="text"
                  maxLength={60}
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Ex.: Lucas"
                  className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="menu-note" className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                  Recado para os convidados (opcional)
                </label>
                <input
                  id="menu-note"
                  type="text"
                  maxLength={240}
                  value={menuNote}
                  onChange={(e) => setMenuNote(e.target.value)}
                  placeholder="Ex.: Escolha até 3 drinks favoritos para eu separar os ingredientes!"
                  className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={menuBusy || favorites.length === 0}
                onClick={() => handlePublishMenu(partyMenu ? partyMenu.active : true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {menuBusy
                    ? 'Salvando...'
                    : partyMenu
                      ? `Atualizar link (${favorites.length})`
                      : `Publicar cardápio (${favorites.length})`}
                </span>
              </button>

              {partyMenu && (
                <>
                  <button
                    type="button"
                    disabled={menuBusy}
                    onClick={handleToggleActive}
                    className="px-3.5 py-2.5 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EFECE6] dark:hover:bg-[#1E1E26] cursor-pointer"
                  >
                    {partyMenu.active ? 'Encerrar votação' : 'Reabrir votação'}
                  </button>
                  <button
                    type="button"
                    disabled={menuBusy}
                    onClick={handleDeleteMenu}
                    aria-label="Remover cardápio compartilhado"
                    className="p-2.5 rounded-md text-[#6E6A62] dark:text-[#96928A] hover:text-[#9B111E] dark:hover:text-[#F28482] hover:bg-[#EFECE6] dark:hover:bg-[#1E1E26] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {partyMenu && (
              <div className="space-y-4 pt-4 border-t border-[#ECEAE3] dark:border-[#24242E]">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label="Link compartilhável do cardápio"
                    className="flex-1 px-3 py-2 text-xs font-mono rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#4B4842] dark:text-[#C5C1B8]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#161513] dark:bg-[#F4F1EA] text-[#F6F5F2] dark:text-[#0B0B0E] whitespace-nowrap cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedLink ? 'Copiado' : 'Copiar link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMenuPreview(partyMenu.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] whitespace-nowrap cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Abrir</span>
                  </button>
                </div>

                {/* Live Guest Picks Summary */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92] tabular-nums">
                      Escolhas recebidas · {picks.length}{' '}
                      {picks.length === 1 ? 'convidado' : 'convidados'}
                    </p>
                    {picks.length > 0 && (
                      <button
                        type="button"
                        onClick={handleCopyPicksSummary}
                        className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138] hover:underline cursor-pointer"
                      >
                        Copiar resumo
                      </button>
                    )}
                  </div>
                  {picks.length === 0 ? (
                    <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">
                      Assim que alguém abrir o link, colocar o nome e escolher os drinks, a contagem aparecerá aqui em tempo real.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {voteRanking.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#0F0F14] border border-[#E8E6DF] dark:border-[#24242E] text-xs"
                          >
                            <span className="font-medium truncate text-[#161513] dark:text-[#F4F1EA]">
                              {item.name}
                            </span>
                            <span className="font-mono tabular-nums text-[#9B111E] dark:text-[#F2C138] shrink-0">
                              {item.votes}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="divide-y divide-[#ECEAE3] dark:divide-[#24242E] border border-[#E8E6DF] dark:border-[#24242E] rounded-lg px-3.5 bg-[#FAF9F6] dark:bg-[#0F0F14]">
                        {picks.map((p) => {
                          const nameMap = new Map(DRINKS.map((d) => [d.id, d.name]));
                          const chosen = p.drinkIds
                            .map((id) => nameMap.get(id) || id)
                            .join(', ');
                          return (
                            <div
                              key={p.guestId}
                              className="py-2 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs"
                            >
                              <div>
                                <span className="font-semibold text-[#161513] dark:text-[#F4F1EA]">
                                  {p.guestName}
                                </span>
                                {p.note && (
                                  <span className="ml-2 text-[#6E6A62] dark:text-[#96928A]">
                                    ({p.note})
                                  </span>
                                )}
                              </div>
                              <span className="text-[#5C5952] dark:text-[#A8A49B] sm:text-right">
                                {chosen || 'Sem drinks selecionados'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Party Calculator */}
      <section className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
            Estimativa rápida para festas
          </h2>
          <p className="text-sm text-[#625E57] dark:text-[#A5A198]">
            Ajuste convidados e duração para estimar gelo, mixers e frutas cítricas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="party-guests" className="font-medium text-[#161513] dark:text-[#F4F1EA]">
                Número de convidados
              </label>
              <span className="font-mono font-medium tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                {guests} pessoas
              </span>
            </div>
            <input
              id="party-guests"
              type="range"
              min={2}
              max={40}
              step={2}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full accent-[#9B111E] dark:accent-[#F2C138] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="party-hours" className="font-medium text-[#161513] dark:text-[#F4F1EA]">
                Duração da festa
              </label>
              <span className="font-mono font-medium tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                {hours} horas
              </span>
            </div>
            <input
              id="party-hours"
              type="range"
              min={2}
              max={8}
              step={1}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="w-full accent-[#9B111E] dark:accent-[#F2C138] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5 border-t border-[#E8E6DF] dark:border-[#24242E]">
          <div>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
              {estimatedDrinks}
            </p>
            <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">drinks estimados</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
              {iceKg.toLocaleString('pt-BR')} kg
            </p>
            <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">gelo filtrado</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
              {mixersLiters.toLocaleString('pt-BR')} L
            </p>
            <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">tônica, gás e sucos</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#161513] dark:text-[#F4F1EA]">
              {limesCount} un.
            </p>
            <p className="text-xs text-[#625E57] dark:text-[#9E9A92]">limões de reserva</p>
          </div>
        </div>
      </section>
    </div>
  );
}

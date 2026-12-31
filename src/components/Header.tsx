import { Bell, Moon, Sun, User as UserIcon } from 'lucide-react';
import { TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  shoppingCount: number;
  favoritesCount: number;
  pantryCount: number;
  unreadOrdersCount: number;
  isPartyMode: boolean;
  onTogglePartyMode: () => void;
  userPhotoURL: string | null;
  userName: string | null;
  isAdmin: boolean;
  onOpenAccount: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  shoppingCount,
  favoritesCount,
  pantryCount,
  unreadOrdersCount,
  isPartyMode,
  onTogglePartyMode,
  userPhotoURL,
  userName,
  isAdmin,
  onOpenAccount,
}: HeaderProps) {
  const navItems: Array<{ id: TabId; label: string; count?: number }> = [
    { id: 'receitas', label: 'Receitas' },
    { id: 'casa', label: 'Na minha casa', count: pantryCount },
    { id: 'lista', label: 'Lista de compras', count: shoppingCount },
    { id: 'favoritos', label: 'Favoritos', count: favoritesCount },
    { id: 'guia', label: 'Guia' },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2]/95 dark:bg-[#0B0B0E]/95 backdrop-blur-sm transition-colors duration-200 pt-[env(safe-area-inset-top)]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#6E0913] via-[#9B111E] to-[#C81D2E] dark:from-[#D9A016] dark:via-[#FFE07A] dark:to-[#D9A016]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand wordmark (single text element) */}
          <button
            type="button"
            onClick={() => onSelectTab('receitas')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            Drinks
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-5 lg:gap-7"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#161513] dark:text-[#F4F1EA]'
                      : 'text-[#625E57] dark:text-[#9E9A92] hover:text-[#161513] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="ml-1.5 font-mono text-xs tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                      ({item.count})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#9B111E] dark:bg-[#F2C138]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Admin Notifications Bell + Account trigger + Party Night Mode toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onSelectTab('pedidos')}
                aria-label={
                  unreadOrdersCount > 0
                    ? `Pedidos (${unreadOrdersCount} novo${unreadOrdersCount === 1 ? '' : 's'})`
                    : 'Pedidos e notificações'
                }
                title="Pedidos recebidos"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                  activeTab === 'pedidos'
                    ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                    : 'border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#16161C] text-[#161513] dark:text-[#F4F1EA] hover:border-[#9B111E] dark:hover:border-[#F2C138]'
                }`}
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadOrdersCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] font-mono text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {unreadOrdersCount > 9 ? '9+' : unreadOrdersCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={
                isAdmin
                  ? 'Administrador Hiam Vitor ativo'
                  : userName
                    ? `Conta de ${userName}`
                    : 'Acesso do administrador e conta'
              }
              title={
                isAdmin
                  ? 'Hiam Vitor · Administrador'
                  : userName
                    ? `Conta de ${userName}`
                    : 'Acesso do administrador e conta'
              }
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors overflow-hidden shrink-0 cursor-pointer ${
                isAdmin
                  ? 'bg-[#9B111E] dark:bg-[#F2C138] border-[#9B111E] dark:border-[#F2C138] text-white dark:text-[#0B0B0E]'
                  : 'border-[#DCD9D1] dark:border-[#2C2C36] bg-white dark:bg-[#16161C] text-[#161513] dark:text-[#F4F1EA] hover:border-[#9B111E] dark:hover:border-[#F2C138]'
              }`}
            >
              {isAdmin ? (
                <span className="font-display text-xs font-semibold tracking-tight">HV</span>
              ) : userPhotoURL ? (
                <img
                  src={userPhotoURL}
                  alt={userName || 'Perfil'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : userName ? (
                <span className="font-display text-xs font-semibold">
                  {userName.charAt(0).toUpperCase()}
                </span>
              ) : (
                <UserIcon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePartyMode}
              aria-pressed={isPartyMode}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
              <span>{isPartyMode ? 'Modo dia' : 'Modo festa'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Compact mobile bottom tab bar with safe-area inset (under 15% viewport height) */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E3E1DA] dark:border-[#24242E] bg-[#F6F5F2]/98 dark:bg-[#111116]/98 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const shortLabel =
              item.id === 'casa'
                ? 'Em casa'
                : item.id === 'lista'
                  ? 'Lista'
                  : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-[52px] px-0.5 flex flex-col items-center justify-center text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[#9B111E] dark:text-[#F2C138]'
                    : 'text-[#625E57] dark:text-[#9E9A92]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2px] bg-[#9B111E] dark:bg-[#F2C138]"
                  />
                )}
                <span className="leading-tight">
                  {shortLabel}
                  {typeof item.count === 'number' && item.count > 0 ? (
                    <span className="ml-0.5 font-mono text-[10px] tabular-nums opacity-85">
                      {item.count}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

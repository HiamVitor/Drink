import { FormEvent, useMemo, useState } from 'react';
import { Lock, Moon, ShieldCheck, Sun } from 'lucide-react';

interface WelcomeGateProps {
  adminName: string;
  adminConfigured: boolean;
  adminServerOffline?: boolean;
  adminBusy: boolean;
  adminError: string | null;
  isPartyMode: boolean;
  onTogglePartyMode: () => void;
  onEnterGuest: (name: string) => void;
  onEnterAdmin: (passcode: string, isSetup: boolean) => Promise<boolean>;
  onClearAdminError: () => void;
}

function normalizePersonName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function WelcomeGate({
  adminName,
  adminConfigured,
  adminServerOffline = false,
  adminBusy,
  adminError,
  isPartyMode,
  onTogglePartyMode,
  onEnterGuest,
  onEnterAdmin,
  onClearAdminError,
}: WelcomeGateProps) {
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const isAdminMatch = useMemo(() => {
    const typed = normalizePersonName(name);
    const target = normalizePersonName(adminName);
    return typed.length > 0 && typed === target;
  }, [name, adminName]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearAdminError();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Digite seu nome para entrar.');
      return;
    }

    if (isAdminMatch && !adminServerOffline) {
      const trimmedPass = passcode.trim();
      if (trimmedPass.length < 4) {
        setLocalError('Digite a senha de administrador.');
        return;
      }
      const ok = await onEnterAdmin(trimmedPass, !adminConfigured);
      if (!ok) {
        setPasscode('');
      }
      return;
    }

    onEnterGuest(trimmedName.slice(0, 60));
  };

  const displayError = localError || (isAdminMatch ? adminError : null);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] dark:bg-[#0B0B0E] text-[#161513] dark:text-[#F4F1EA] transition-colors duration-200 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {/* Luminous Royal Red / Bright Gold accent strip */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#6E0913] via-[#9B111E] to-[#C81D2E] dark:from-[#D9A016] dark:via-[#FFE07A] dark:to-[#D9A016]"
      />
      {/* Subtle Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <span className="font-display text-lg sm:text-xl font-semibold tracking-tight">
          Drinks
        </span>
        <button
          type="button"
          onClick={onTogglePartyMode}
          aria-pressed={isPartyMode}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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
      </header>

      {/* Main Split Entry */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Form Column */}
          <section className="lg:col-span-5 space-y-7 order-2 lg:order-1">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-[#625E57] dark:text-[#A5A198]">
                Receitas com e sem álcool · Cardápio da festa
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
                Digite seu nome para entrar.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#524F49] dark:text-[#B5B1A8]">
                Acesse receitas passo a passo, filtre pelo que você tem em casa e monte a lista de compras sem precisar de conta Google.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="welcome-name"
                  className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]"
                >
                  Seu nome
                </label>
                <input
                  id="welcome-name"
                  type="text"
                  autoFocus
                  autoComplete="name"
                  maxLength={60}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (localError) setLocalError(null);
                    if (adminError) onClearAdminError();
                  }}
                  placeholder="Ex.: Mariana"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA] placeholder:text-[#8A867E] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/30 dark:focus:ring-[#F2C138]/40"
                />
              </div>

              {/* Password field appears automatically when administrator name is identified */}
              {isAdminMatch && adminServerOffline && (
                <div className="space-y-1.5 pt-2 border-t border-[#ECEAE3] dark:border-[#24242E]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#9B111E] dark:text-[#F2C138]">
                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Painel de administrador indisponível aqui</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#524F49] dark:text-[#B5B1A8]">
                    A validação da senha e os pedidos ao vivo exigem o servidor ativo e não funcionam no GitHub Pages. Abra o link publicado com servidor para entrar como {adminName}, ou continue abaixo para ver o cardápio.
                  </p>
                </div>
              )}

              {isAdminMatch && !adminServerOffline && (
                <div className="space-y-2 pt-2 border-t border-[#ECEAE3] dark:border-[#24242E]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#9B111E] dark:text-[#F2C138]">
                    {adminConfigured ? (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {adminConfigured
                        ? `Administrador identificado (${adminName})`
                        : `Primeiro acesso de ${adminName}`}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="welcome-admin-password"
                      className="text-xs font-medium text-[#625E57] dark:text-[#9E9A92]"
                    >
                      {adminConfigured
                        ? 'Senha do administrador'
                        : 'Defina a senha de administrador'}
                    </label>
                    <input
                      id="welcome-admin-password"
                      type="password"
                      inputMode="numeric"
                      autoFocus
                      autoComplete={adminConfigured ? 'current-password' : 'new-password'}
                      maxLength={64}
                      value={passcode}
                      onChange={(e) => {
                        setPasscode(e.target.value);
                        if (localError) setLocalError(null);
                        if (adminError) onClearAdminError();
                      }}
                      placeholder={
                        adminConfigured ? 'Digite sua senha' : 'Mínimo de 4 dígitos'
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#9B111E]/50 dark:border-[#F2C138]/50 bg-[#FAF9F6] dark:bg-[#0F0F14] text-[#161513] dark:text-[#F4F1EA] placeholder:text-[#8A867E] focus:outline-none focus:ring-2 focus:ring-[#9B111E]/35 dark:focus:ring-[#F2C138]/45"
                    />
                  </div>
                </div>
              )}

              {displayError && (
                <p className="text-xs font-medium text-[#9B111E] dark:text-[#F28482]">
                  {displayError}
                </p>
              )}

              <button
                type="submit"
                disabled={adminBusy}
                className="w-full py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {adminBusy
                  ? 'Verificando...'
                  : isAdminMatch
                    ? adminServerOffline
                      ? 'Ver cardápio'
                      : adminConfigured
                        ? 'Entrar como administrador'
                        : 'Salvar senha e entrar'
                    : 'Entrar'}
              </button>
            </form>
          </section>

          {/* Visual Column */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-[#19191E]">
              {!imageFailed ? (
                <img
                  src="./src/assets/images/hero_cocktail_bar_1798573700345.jpg"
                  alt="Drinks artesanais com e sem álcool preparados no balcão"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2C1819] via-[#17171B] to-[#121216] p-8 text-center">
                  <p className="font-display text-3xl text-[#F4F1EA]">Drinks</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="font-display text-xl sm:text-2xl font-medium">
                  236 receitas prontas para preparar offline
                </p>
                <p className="text-xs text-white/80 mt-1">
                  118 drinks com álcool · 118 opções sem álcool
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

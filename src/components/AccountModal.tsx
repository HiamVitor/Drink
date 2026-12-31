import { FormEvent, useEffect, useState } from 'react';
import { Cloud, Lock, LogIn, LogOut, ShieldCheck, X } from 'lucide-react';
import { User } from 'firebase/auth';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  isAdmin: boolean;
  adminName: string;
  adminConfigured: boolean;
  adminBusy: boolean;
  adminError: string | null;
  visitorName: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onAdminSubmit: (passcode: string, isSetup: boolean) => Promise<boolean>;
  onAdminLogout: () => Promise<void>;
  onSwitchName: () => void;
}

export function AccountModal({
  open,
  user,
  authBusy,
  authError,
  isAdmin,
  adminName,
  adminConfigured,
  adminBusy,
  adminError,
  visitorName,
  onClose,
  onSignIn,
  onSignOut,
  onAdminSubmit,
  onAdminLogout,
  onSwitchName,
}: AccountModalProps) {
  const [passcode, setPasscode] = useState('');

  useEffect(() => {
    if (!open) {
      setPasscode('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    await onAdminSubmit(passcode.trim(), !adminConfigured);
    setPasscode('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F6F5F2] dark:bg-[#141419] border border-[#E3E1DA] dark:border-[#262630] shadow-xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="account-modal-title"
              className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]"
            >
              Acesso e administrador
            </h2>
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
              {isAdmin
                ? `Conectado como ${adminName} (Administrador).`
                : visitorName
                  ? `Conectado como ${visitorName}.`
                  : 'Convidados acessam o cardápio pelo link usando apenas o nome.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de acesso"
            className="p-2 rounded-md text-[#625E57] dark:text-[#9E9A92] hover:bg-[#EAE8E2] dark:hover:bg-[#22222B] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Admin Panel: Hiam Vitor */}
        <section className="p-4 rounded-xl bg-white dark:bg-[#0F0F14] border border-[#E5E3DC] dark:border-[#25252F] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-[#2D6A4F] dark:text-[#74C69D]" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-[#9B111E] dark:text-[#F2C138]" aria-hidden="true" />
              )}
              <h3 className="text-sm font-semibold text-[#161513] dark:text-[#F4F1EA]">
                Administrador · {adminName}
              </h3>
            </div>
            {isAdmin && (
              <span className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
                Ativo
              </span>
            )}
          </div>

          {isAdmin ? (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5952] dark:text-[#A8A49B]">
                Você tem acesso total para gerenciar cardápios, lista de compras, despensa e acompanhar as escolhas dos convidados.
              </p>
              <button
                type="button"
                disabled={adminBusy}
                onClick={onAdminLogout}
                className="w-full py-2 text-xs font-semibold rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
              >
                Bloquear acesso de administrador
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <p className="text-xs text-[#5C5952] dark:text-[#A8A49B]">
                {adminConfigured
                  ? 'Digite a senha de administrador para desbloquear o gerenciamento completo.'
                  : 'Primeiro acesso: defina agora a senha de administrador para proteger o gerenciamento.'}
              </p>
              <input
                type="password"
                inputMode="numeric"
                autoComplete={adminConfigured ? 'current-password' : 'new-password'}
                maxLength={64}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={adminConfigured ? 'Senha do administrador' : 'Defina a senha (mín. 4 dígitos)'}
                aria-label="Senha do administrador"
                className="w-full px-3.5 py-2 text-sm rounded-md border border-[#DCD9D1] dark:border-[#2C2C36] bg-[#FAF9F6] dark:bg-[#141419] text-[#161513] dark:text-[#F4F1EA]"
              />
              {adminError && (
                <p className="text-xs font-medium text-[#9B111E] dark:text-[#F28482]">
                  {adminError}
                </p>
              )}
              <button
                type="submit"
                disabled={adminBusy || passcode.trim().length < 4}
                className="w-full py-2.5 text-xs font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {adminBusy
                  ? 'Verificando...'
                  : adminConfigured
                    ? 'Entrar como Hiam Vitor'
                    : 'Salvar senha e entrar'}
              </button>
            </form>
          )}
        </section>

        {/* Optional Cloud Sync (Google) */}
        <section className="p-4 rounded-xl bg-white dark:bg-[#0F0F14] border border-[#E5E3DC] dark:border-[#25252F] space-y-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#161513] dark:text-[#F4F1EA]">
            <Cloud className="w-4 h-4 text-[#9B111E] dark:text-[#F2C138]" aria-hidden="true" />
            <span>Sincronização na nuvem (anfitrião)</span>
          </p>

          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Foto do perfil'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#161513] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] flex items-center justify-center font-display font-semibold text-sm shrink-0">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#161513] dark:text-[#F4F1EA] truncate">
                    {user.displayName || 'Conta Google'}
                  </p>
                  <p className="text-[11px] text-[#625E57] dark:text-[#9E9A92] truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{authBusy ? 'Saindo...' : 'Sair da conta Google'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-[#5C5952] dark:text-[#A8A49B]">
                Conecte a conta Google do anfitrião para publicar o link do cardápio e sincronizar sua lista entre celular, tablet e computador.
              </p>
              {authError && (
                <p className="text-xs font-medium text-[#9B111E] dark:text-[#F28482]">
                  {authError}
                </p>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md border border-[#DCD9D1] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{authBusy ? 'Conectando...' : 'Conectar conta Google'}</span>
              </button>
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={onSwitchName}
          className="w-full py-2.5 text-xs font-medium rounded-md text-[#625E57] dark:text-[#A5A198] border border-[#E3E1DA] dark:border-[#262630] hover:bg-[#EAE8E2] dark:hover:bg-[#1E1E26] cursor-pointer"
        >
          Trocar nome (voltar à tela inicial)
        </button>
      </div>
    </div>
  );
}

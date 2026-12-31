import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onNotify?: (message: string) => void;
}

export function PWAInstallButton({ onNotify }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onNotify?.('Drinks instalado com sucesso.');
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#D4D0C7] dark:border-[#2E2E38] text-[#161513] dark:text-[#F4F1EA] hover:bg-[#ECEAE4] dark:hover:bg-[#191920] transition-colors whitespace-nowrap cursor-pointer"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Instalar app</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#F9F8F5] dark:bg-[#14141A] text-[#161513] dark:text-[#F4F1EA] border border-[#E3E1DA] dark:border-[#282832] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="install-guide-title"
                  className="font-display text-2xl font-semibold"
                >
                  Instalar Drinks
                </h2>
                <p className="mt-1 text-sm text-[#625E57] dark:text-[#A5A198]">
                  Use como aplicativo no celular, tablet ou notebook — mesmo sem internet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções"
                className="p-1.5 rounded-md text-[#625E57] dark:text-[#A5A198] hover:bg-[#ECEAE4] dark:hover:bg-[#22222C] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#3F3C37] dark:text-[#D0CCC3] list-decimal list-inside">
                <li>
                  Toque no botão{' '}
                  <span className="inline-flex items-center gap-1 font-semibold">
                    Compartilhar <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                  </span>{' '}
                  na barra do Safari.
                </li>
                <li>
                  Role as opções e toque em{' '}
                  <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>Confirme tocando em <strong>Adicionar</strong> no canto superior direito.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-[#3F3C37] dark:text-[#D0CCC3]">
                <p>
                  <strong>No celular ou tablet Android (Chrome / Edge):</strong> toque no menu
                  (três pontinhos) e escolha <strong>Instalar app</strong> ou{' '}
                  <strong>Adicionar à tela inicial</strong>.
                </p>
                <p>
                  <strong>No notebook ou computador (Chrome / Edge):</strong> clique no ícone de
                  instalação na barra de endereços do navegador e confirme em{' '}
                  <strong>Instalar</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-semibold rounded-md bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}

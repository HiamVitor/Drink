import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md shadow-lg bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo offline — receitas e lista salvas disponíveis</span>
    </div>
  );
}

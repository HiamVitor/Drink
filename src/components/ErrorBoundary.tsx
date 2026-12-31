import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro inesperado na interface:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F5F2] dark:bg-[#0B0B0E] text-[#161513] dark:text-[#F4F1EA]">
          <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold">Algo deu errado</h1>
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
              Não foi possível concluir a ação agora. Recarregue o aplicativo para continuar usando normalmente.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#9B111E] dark:bg-[#F2C138] text-white dark:text-[#0B0B0E] hover:opacity-90 cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

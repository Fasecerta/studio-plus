import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Erro inesperado no aplicativo.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Erro capturado pelo ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--studio-bg)] text-[var(--studio-ink)]">
          <div className="max-w-lg w-full p-8 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
            <h2 className="font-display text-2xl font-semibold mb-3">
              Ops, algo saiu do esperado
            </h2>
            <p className="text-sm text-[var(--studio-muted)] mb-6 leading-relaxed">
              Ocorreu uma falha ao carregar ou salvar informações. Verifique sua conexão ou tente recarregar a página.
            </p>
            <div className="text-xs font-mono-nums p-3 rounded-lg bg-black/5 mb-6 break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-[var(--studio-primary)] hover:opacity-90 transition-opacity"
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

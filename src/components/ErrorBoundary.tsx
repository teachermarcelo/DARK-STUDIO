import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Erro inesperado na aplicação.' };
  }

  componentDidCatch(error: Error) {
    console.error('DARKSTUDIO AI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Operação bloqueada (${parsed.operationType || 'firestore'} em ${parsed.path || 'coleção'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-[#090A0F] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#11131B] border border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-orange-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display font-semibold text-lg text-zinc-100">Falha recuperável detectada</h2>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed break-words">{friendly}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

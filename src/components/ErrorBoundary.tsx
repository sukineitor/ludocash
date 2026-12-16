import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Ocurrió un error inesperado.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Error de sincronización (${parsed.operationType || 'datos'}): ${parsed.error}`;
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#041d13] p-4 text-white">
          <div className="w-full max-w-[380px] rounded-[24px] border border-[#ffd166]/60 bg-black/50 p-6 text-center shadow-2xl backdrop-blur-md">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c8102e]/25 text-[#ff8a8a]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#ffd166]">LUCK CASH</h2>
            <p className="mt-2 text-xs text-[#bfe0cd] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-xs font-extrabold text-[#2a1b00] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

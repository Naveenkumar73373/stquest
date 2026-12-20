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
    let message = 'An unexpected error occurred while loading ST. QUEST.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.operationType) {
        message = parsed.error.toLowerCase().includes('permission')
          ? 'Cloud database denied access to this view. Please sign in with a verified Google account or refresh.'
          : parsed.error;
      } else {
        message = error.message || message;
      }
    } catch {
      message = error.message || message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20] p-6 text-center">
          <div className="max-w-md w-full rounded-xl border border-[#A78ADB]/35 bg-[#120C22] p-7">
            <div className="w-12 h-12 rounded-full bg-[#310D19] border border-[#E05263]/50 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-[#FF8A98]" />
            </div>
            <h1
              className="text-xl font-bold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Something Went Wrong
            </h1>
            <p className="text-sm text-[#CFC4E8] mb-6">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-white text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload ST. QUEST
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

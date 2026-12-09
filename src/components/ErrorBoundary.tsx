import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render errors so a bad row can never leave a blank white page. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep a trail for debugging without a third-party service.
    console.error('Unhandled render error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-screen bg-background text-text-primary flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-extrabold tracking-tight mb-3">Something went wrong</h1>
          <p className="text-sm text-text-secondary mb-6">
            The page hit an unexpected error. Your data is safe — reloading usually fixes it.
          </p>
          <pre className="text-left text-xs bg-surface border border-subtle rounded-xl p-3 mb-6 overflow-x-auto text-text-secondary">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}

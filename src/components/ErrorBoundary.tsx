import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
  message: string;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while loading this plan.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'Unable to access or update this plan right now. Please check the link or try creating a fresh plan.'
          : parsed.error;
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Fursat ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="surface-panel max-w-md w-full p-8 text-center space-y-4">
            <p className="font-urdu text-lg" lang="ur" dir="rtl" style={{ color: 'var(--accent)' }}>
              معذرت! کوئی مسئلہ آ گیا ہے
            </p>
            <h1 className="font-display text-2xl font-bold">Could not load this view</h1>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              {this.state.message}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.hash = '#/';
                }}
                className="btn-primary px-5 py-3 text-sm font-bold cursor-pointer"
              >
                Go back to Fursat home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

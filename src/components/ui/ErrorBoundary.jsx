import { Component } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  handleRetry = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.error) {
      const message =
        this.state.error instanceof Error
          ? this.state.error.message
          : 'An unexpected rendering error occurred.';

      return (
        <div className={this.props.fullPage ? 'mx-auto max-w-lg px-4 py-16' : undefined}>
          <ErrorState
            title={this.props.title ?? 'Unable to display this view'}
            message={message}
            onRetry={this.handleRetry}
            action={
              this.props.showReload !== false ? (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex h-8 items-center rounded-[7px] border border-[var(--sp-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
                >
                  Reload page
                </button>
              ) : null
            }
          />
        </div>
      );
    }

    return this.props.children;
  }
}

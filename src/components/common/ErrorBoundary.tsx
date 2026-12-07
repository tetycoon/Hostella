import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // Hook for an error-reporting service (e.g. Sentry) once agreed.
    console.error('UI error', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto my-16 max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <h2 className="text-lg font-bold">Something went wrong</h2>
        <p className="mt-2 text-sm text-muted">An unexpected error occurred on this screen. Your data has not been changed.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="secondary" onClick={() => this.setState({ error: null })}>Try again</Button>
          <Button onClick={() => window.location.assign('/')}>Go home</Button>
        </div>
      </div>
    );
  }
}

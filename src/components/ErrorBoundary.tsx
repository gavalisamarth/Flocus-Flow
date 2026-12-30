import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { clearAllLocalData } from '../lib/db';

interface Props {
  children: React.ReactNode;
  sectionName?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false, errorMessage: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }

  public componentDidCatch(error: Error): void {
    console.error(`[FocusFlow ErrorBoundary:${this.props.sectionName || 'root'}]`, error);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleResetCache = async () => {
    try {
      await clearAllLocalData();
    } catch {
      // Proceed with reload regardless
    }
    window.location.reload();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-[260px] w-full items-center justify-center p-6">
        <div className="w-full max-w-md rounded-lg border border-subtle bg-surface p-6 text-center">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-p1" />
          <h2 className="text-base font-semibold text-primary">
            {this.props.sectionName ? `${this.props.sectionName} failed to load` : 'Something went wrong'}
          </h2>
          <p className="mt-1.5 break-words text-xs text-secondary">{this.state.errorMessage}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-primary hover:bg-surface-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload Section
            </button>
            <button
              type="button"
              onClick={() => void this.handleResetCache()}
              className="rounded-md bg-p1/15 px-3 py-1.5 text-xs font-medium text-p1 hover:bg-p1/25"
            >
              Reset Local Cache
            </button>
          </div>
        </div>
      </div>
    );
  }
}

import { Component, type ErrorInfo, type ReactNode } from "react";
import { isDynamicImportError, tryAutoReloadOnceForStaleChunk } from "../lib/lazy-import";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || "Unexpected rendering error" };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Bible Explorer caught error:", error, info);
    if (isDynamicImportError(error)) {
      tryAutoReloadOnceForStaleChunk();
    }
  }

  private isDynamicImportError(): boolean {
    return isDynamicImportError(this.state.errorMessage);
  }

  private handleReload = () => {
    if (this.isDynamicImportError() && typeof window !== "undefined") {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#fbf9f5] dark:bg-[#111315] p-6 text-stone-900 dark:text-stone-100">
          <div className="max-w-md rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4">
            <h1 className="font-display text-2xl font-semibold">Unable to display view</h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Reload View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(_error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error, errorInfo });
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen items-center justify-center bg-bg p-6 text-ink">
                    <div className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-lift">
                        <h1 className="mb-1 text-lg font-bold text-danger">Something went wrong</h1>
                        <p className="mb-4 text-sm text-muted">AetherChat hit an unexpected error. Reloading usually fixes it.</p>
                        <div className="mb-4 max-h-72 overflow-auto rounded-xl bg-surface2 p-4 font-mono text-xs">
                            <p className="mb-2 font-semibold text-danger">{this.state.error && this.state.error.toString()}</p>
                            <pre className="whitespace-pre-wrap text-muted">{this.state.errorInfo && this.state.errorInfo.componentStack}</pre>
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-teal-contrast transition-colors hover:bg-teal-dim"
                        >
                            Reload AetherChat
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;

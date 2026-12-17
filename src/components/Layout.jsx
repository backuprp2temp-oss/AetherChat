import React, { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar';
import { ModelSelector } from './ModelSelector';
import { PanelLeft, Menu } from 'lucide-react';

export function Layout({
    children,
    currentModel,
    onSelectModel,
    availableModels,
    onRefreshModels,
    isRefreshingModels,
    onNewChat,
    onOpenSettings,
    sessions,
    currentSessionId,
    onSelectSession,
    onDeleteSession,
    onRenameSession,
    currentView,
    onViewChange,
    theme,
    setTheme,
    searchInputRef,
}) {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isModelSelectorOpen, setIsModelSelectorOpen] = useState(false);

    // Follow the breakpoint: open on desktop, drawer on mobile
    useEffect(() => {
        const mq = window.matchMedia('(min-width: 1024px)');
        const apply = () => setSidebarOpen(mq.matches);
        apply();
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, []);

    // Open sidebar automatically when search shortcut focuses the search input
    const ensureSidebarOpen = () => setSidebarOpen(true);

    return (
        <div className="flex h-screen overflow-hidden bg-bg text-ink">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onOpen={ensureSidebarOpen}
                onNewChat={onNewChat}
                onOpenSettings={onOpenSettings}
                sessions={sessions}
                currentSessionId={currentSessionId}
                onSelectSession={onSelectSession}
                onDeleteSession={onDeleteSession}
                onRenameSession={onRenameSession}
                currentView={currentView}
                onViewChange={onViewChange}
                theme={theme}
                setTheme={setTheme}
                searchInputRef={searchInputRef}
            />

            <div className="flex min-w-0 flex-1 flex-col">
                {/* Top bar */}
                <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-bg/85 px-3 backdrop-blur-md lg:px-5">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
                        >
                            {sidebarOpen ? <PanelLeft className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
                        </button>
                        <div className="w-52 max-w-[calc(100%-3rem)] sm:w-64">
                            <ModelSelector
                                currentModel={currentModel}
                                onSelectModel={onSelectModel}
                                isOpen={isModelSelectorOpen}
                                setIsOpen={setIsModelSelectorOpen}
                                mode={currentView === 'transcription' ? 'transcribe' : currentView === 'tts' ? 'tts' : 'chat'}
                                availableModels={availableModels}
                                onRefreshModels={onRefreshModels}
                                isRefreshingModels={isRefreshingModels}
                            />
                        </div>
                    </div>
                </header>

                {/* Main content */}
                <main className="relative min-h-0 flex-1">
                    {children}
                </main>
            </div>
        </div>
    );
}

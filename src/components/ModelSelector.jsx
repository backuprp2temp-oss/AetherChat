import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/utils';
import {
    models as defaultModels,
    isTranscribeModel,
    isTtsModel,
    isChatSelectable,
    modelName,
    decodeModelKey,
    encodeModelKey,
} from '../lib/models';
import { ChevronDown, Check, RefreshCw, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORY_BADGE = {
    reasoning: 'Reasoning',
    compound: 'Agentic',
    guard: 'Guard',
};

const PROVIDER_LABEL = {
    groq: 'Groq',
    openrouter: 'OpenRouter',
};

export function ModelSelector({
    currentModel,
    onSelectModel,
    isOpen,
    setIsOpen,
    mode = 'chat',
    availableModels = defaultModels,
    onRefreshModels,
    isRefreshingModels = false,
}) {
    const containerRef = useRef(null);
    const [filter, setFilter] = useState('');
    const [providerTab, setProviderTab] = useState('all');

    const closeMenu = () => {
        setFilter('');
        setIsOpen(false);
    };

    useEffect(() => {
        if (!isOpen) return;
        const handlePointerDown = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setFilter('');
                setIsOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setFilter('');
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, setIsOpen]);

    const modeModels = availableModels.filter((m) => {
        if (mode === 'transcribe') return isTranscribeModel(m);
        if (mode === 'tts') return isTtsModel(m);
        return isChatSelectable(m);
    });

    const providersInMode = Array.from(new Set(modeModels.map(m => m.provider || 'groq')));
    const hasMultipleProviders = mode === 'chat' && providersInMode.length > 1;
    const effectiveProviderTab = hasMultipleProviders && providersInMode.includes(providerTab) ? providerTab : 'all';

    const byProvider = effectiveProviderTab === 'all'
        ? modeModels
        : modeModels.filter(m => (m.provider || 'groq') === effectiveProviderTab);

    const filteredModels = filter.trim()
        ? byProvider.filter((m) => {
            const q = filter.toLowerCase();
            return (
                m.name.toLowerCase().includes(q) ||
                m.id.toLowerCase().includes(q) ||
                (m.provider || '').toLowerCase().includes(q)
            );
        })
        : byProvider;

    const showFilterInput = modeModels.length > 6;
    const { provider: activeProvider, id: activeId } = decodeModelKey(currentModel);
    const activeCanonical = encodeModelKey(activeProvider, activeId);

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={() => (isOpen ? closeMenu() : setIsOpen(true))}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-full border bg-surface px-3.5 py-2 text-sm font-semibold text-ink shadow-soft transition-colors duration-150',
                    isOpen ? 'border-teal ring-2 ring-teal/25' : 'border-border hover:border-borderstrong'
                )}
            >
                <span className="flex min-w-0 items-center gap-1.5">
                    {hasMultipleProviders && (
                        <span className="shrink-0 rounded-md bg-teal-soft px-1.5 py-0.5 text-[10px] font-semibold text-teal">
                            {PROVIDER_LABEL[activeProvider] || activeProvider}
                        </span>
                    )}
                    <span className="truncate">{modelName(currentModel, availableModels)}</span>
                </span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 text-faint transition-transform duration-200', isOpen && 'rotate-180')} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface py-1.5 shadow-lift"
                        role="listbox"
                    >
                        {(showFilterInput || onRefreshModels) && (
                            <div className="flex items-center justify-between gap-1.5 border-b border-border px-2.5 pb-1.5 pt-1">
                                {showFilterInput ? (
                                    <>
                                        <Search className="h-3.5 w-3.5 shrink-0 text-faint" />
                                        <input
                                            type="text"
                                            value={filter}
                                            onChange={(e) => setFilter(e.target.value)}
                                            placeholder="Filter models…"
                                            aria-label="Filter models"
                                            className="min-w-0 flex-1 bg-transparent text-xs text-ink placeholder:text-faint focus:outline-none"
                                        />
                                    </>
                                ) : (
                                    <span className="px-1 text-[11px] font-semibold text-faint">
                                        {mode === 'transcribe' ? 'Transcription models' : mode === 'tts' ? 'Speech models' : 'Models'}
                                    </span>
                                )}
                                {onRefreshModels && (
                                    <button
                                        type="button"
                                        onClick={onRefreshModels}
                                        disabled={isRefreshingModels}
                                        title="Refresh live models"
                                        aria-label="Refresh live models"
                                        className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-faint transition-colors hover:bg-surface2 hover:text-ink disabled:opacity-50"
                                    >
                                        <RefreshCw className={cn('h-3 w-3', isRefreshingModels && 'animate-spin')} />
                                        {!showFilterInput && <span>Refresh</span>}
                                    </button>
                                )}
                            </div>
                        )}

                        {hasMultipleProviders && (
                            <div className="flex gap-1 border-b border-border px-2 py-1.5">
                                {['all', ...providersInMode].map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setProviderTab(tab)}
                                        className={cn(
                                            'rounded-md px-2 py-1 text-[11px] font-semibold transition-colors',
                                            effectiveProviderTab === tab
                                                ? 'bg-teal-soft text-teal'
                                                : 'text-muted hover:bg-surface2 hover:text-ink'
                                        )}
                                    >
                                        {tab === 'all' ? 'All' : (PROVIDER_LABEL[tab] || tab)}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="max-h-72 overflow-y-auto py-0.5">
                            {filteredModels.length === 0 ? (
                                <div className="px-3.5 py-3 text-center text-xs text-faint">
                                    {filter.trim() ? 'No matching models' : 'No models available for this view'}
                                </div>
                            ) : (
                                filteredModels.map((model) => {
                                    const modelKey = model.key || encodeModelKey(model.provider || 'groq', model.id);
                                    const isSelected = activeCanonical === modelKey;
                                    const badge = CATEGORY_BADGE[model.category];
                                    const showProviderTag = mode === 'chat' && (hasMultipleProviders || model.provider === 'openrouter');

                                    return (
                                        <button
                                            key={modelKey}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onClick={() => {
                                                onSelectModel(modelKey);
                                                closeMenu();
                                            }}
                                            className={cn(
                                                'flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors duration-150',
                                                isSelected
                                                    ? 'font-semibold text-teal'
                                                    : 'text-muted hover:bg-surface2 hover:text-ink'
                                            )}
                                        >
                                            <span className="min-w-0 flex-1 truncate">{model.name}</span>
                                            <span className="flex shrink-0 items-center gap-1">
                                                {model.isFree && (
                                                    <span className="rounded-md bg-teal-soft px-1.5 py-0.5 text-[10px] font-semibold text-teal">
                                                        Free
                                                    </span>
                                                )}
                                                {badge && (
                                                    <span className="rounded-md border border-border bg-surface2 px-1.5 py-0.5 text-[10px] font-medium text-faint">
                                                        {badge}
                                                    </span>
                                                )}
                                                {showProviderTag && (
                                                    <span className="rounded-md border border-border bg-bg px-1.5 py-0.5 text-[10px] font-medium text-faint">
                                                        {PROVIDER_LABEL[model.provider] || model.provider}
                                                    </span>
                                                )}
                                                {isSelected && <Check className="h-4 w-4 shrink-0" />}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

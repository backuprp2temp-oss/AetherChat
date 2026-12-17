import React, { useState, useEffect, useRef } from 'react';
import { Key, X, Eye, EyeOff, Download, Upload, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';

const CONTEXT_OPTIONS = [
    { value: 10, label: '10 messages' },
    { value: 20, label: '20 messages' },
    { value: 40, label: '40 messages' },
    { value: 0, label: 'All messages' },
];

export function ApiKeyModal({
    isOpen,
    onClose,
    apiKey,
    setApiKey,
    openRouterApiKey = '',
    setOpenRouterApiKey,
    systemPrompt,
    setSystemPrompt,
    sessionSystemPrompt,
    onSetSessionSystemPrompt,
    temperature,
    setTemperature,
    contextLimit,
    setContextLimit,
    onExportBackup,
    onImportBackup,
    onClearLocalData,
}) {
    const [showApiKey, setShowApiKey] = useState(false);
    const [showOpenRouterKey, setShowOpenRouterKey] = useState(false);
    const [activeTab, setActiveTab] = useState('general');
    const [confirmClear, setConfirmClear] = useState(false);
    const fileInputRef = useRef(null);

    const hasAnyKey = Boolean(apiKey?.trim() || openRouterApiKey?.trim());

    useEffect(() => {
        if (!isOpen) {
            setConfirmClear(false);
            return;
        }
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && hasAnyKey) {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, hasAnyKey, onClose]);

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            await onImportBackup?.(text);
        } finally {
            e.target.value = '';
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
                    onClick={() => hasAnyKey && onClose()}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Settings"
                        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-lift"
                    >
                        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
                            <h2 className="text-base font-bold text-ink">Settings</h2>
                            {hasAnyKey && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                    aria-label="Close settings"
                                >
                                    <X className="h-[18px] w-[18px]" />
                                </button>
                            )}
                        </div>

                        {/* Tabs */}
                        <div className="flex shrink-0 gap-1 border-b border-border px-5 pt-2">
                            {[
                                { id: 'general', label: 'General' },
                                { id: 'model', label: 'Model & Data' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        'border-b-2 px-3 py-2 text-xs font-semibold transition-colors',
                                        activeTab === tab.id
                                            ? 'border-teal text-teal'
                                            : 'border-transparent text-muted hover:text-ink'
                                    )}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                            {activeTab === 'general' ? (
                                <>
                                    <div className="space-y-1.5">
                                        <label htmlFor="api-key" className="text-sm font-semibold text-ink">Groq API key</label>
                                        <div className="relative">
                                            <Key className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                                            <input
                                                id="api-key"
                                                type={showApiKey ? 'text' : 'password'}
                                                value={apiKey}
                                                onChange={(e) => setApiKey(e.target.value)}
                                                placeholder="gsk_..."
                                                autoComplete="off"
                                                className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-10 font-mono text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowApiKey(!showApiKey)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-faint transition-colors hover:text-ink"
                                                aria-label={showApiKey ? 'Hide Groq API key' : 'Show Groq API key'}
                                            >
                                                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-faint">
                                            Powers Groq chat, Transcription, and Speech.
                                        </p>
                                    </div>

                                    {setOpenRouterApiKey && (
                                        <div className="space-y-1.5">
                                            <label htmlFor="openrouter-api-key" className="text-sm font-semibold text-ink">OpenRouter API key</label>
                                            <div className="relative">
                                                <Key className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                                                <input
                                                    id="openrouter-api-key"
                                                    type={showOpenRouterKey ? 'text' : 'password'}
                                                    value={openRouterApiKey}
                                                    onChange={(e) => setOpenRouterApiKey(e.target.value)}
                                                    placeholder="sk-or-..."
                                                    autoComplete="off"
                                                    className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-10 font-mono text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowOpenRouterKey(!showOpenRouterKey)}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-faint transition-colors hover:text-ink"
                                                    aria-label={showOpenRouterKey ? 'Hide OpenRouter API key' : 'Show OpenRouter API key'}
                                                >
                                                    {showOpenRouterKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                            </div>
                                            <p className="text-xs text-faint">
                                                Optional: unlocks OpenRouter chat models directly from your browser. Keys stay in localStorage.
                                            </p>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <label htmlFor="system-prompt" className="text-sm font-semibold text-ink">Global system prompt</label>
                                        <textarea
                                            id="system-prompt"
                                            value={systemPrompt}
                                            onChange={(e) => setSystemPrompt(e.target.value)}
                                            placeholder="You are a helpful assistant..."
                                            className="min-h-[84px] w-full resize-none rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                        />
                                        <p className="text-xs text-faint">
                                            Default instructions used across conversations unless overridden per chat.
                                        </p>
                                    </div>

                                    {onSetSessionSystemPrompt && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <label htmlFor="session-system-prompt" className="text-sm font-semibold text-ink">
                                                    Current chat prompt override
                                                </label>
                                                {sessionSystemPrompt && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onSetSessionSystemPrompt('')}
                                                        className="text-xs font-medium text-teal hover:underline"
                                                    >
                                                        Use global
                                                    </button>
                                                )}
                                            </div>
                                            <textarea
                                                id="session-system-prompt"
                                                value={sessionSystemPrompt ?? ''}
                                                onChange={(e) => onSetSessionSystemPrompt(e.target.value)}
                                                placeholder="Optional: override the system prompt just for this chat..."
                                                className="min-h-[72px] w-full resize-none rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label htmlFor="temperature" className="text-sm font-semibold text-ink">Temperature</label>
                                            <span className="font-mono text-xs font-semibold text-teal">{Number(temperature).toFixed(1)}</span>
                                        </div>
                                        <input
                                            id="temperature"
                                            type="range"
                                            min="0"
                                            max="1.5"
                                            step="0.1"
                                            value={temperature}
                                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                            className="w-full accent-teal"
                                        />
                                        <p className="text-xs text-faint">
                                            Lower values give more deterministic answers; higher values increase creativity.
                                        </p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label htmlFor="context-limit" className="text-sm font-semibold text-ink">Context window</label>
                                        <select
                                            id="context-limit"
                                            value={contextLimit}
                                            onChange={(e) => setContextLimit(Number(e.target.value))}
                                            className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                        >
                                            {CONTEXT_OPTIONS.map((opt) => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                        <p className="text-xs text-faint">
                                            Maximum recent turns included in each API request (also bounded by a character safety cap).
                                        </p>
                                    </div>

                                    <div className="space-y-2.5 border-t border-border pt-4">
                                        <div className="text-sm font-semibold text-ink">Workspace portability</div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={onExportBackup}
                                                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-bg px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface2"
                                            >
                                                <Download className="h-3.5 w-3.5 text-teal" />
                                                Export backup
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-bg px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface2"
                                            >
                                                <Upload className="h-3.5 w-3.5 text-teal" />
                                                Import backup
                                            </button>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="application/json,.json"
                                                onChange={handleFileSelect}
                                                className="hidden"
                                            />
                                        </div>
                                        <p className="text-xs text-faint">
                                            Backups include all chats and preferences as JSON (your API keys are never exported).
                                        </p>

                                        {onClearLocalData && (
                                            <div className="pt-1">
                                                {confirmClear ? (
                                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2">
                                                        <span className="text-xs font-medium text-danger">Delete all chats &amp; audio?</span>
                                                        <div className="flex gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    onClearLocalData();
                                                                    setConfirmClear(false);
                                                                }}
                                                                className="rounded-lg bg-danger px-2.5 py-1 text-xs font-semibold text-white"
                                                            >
                                                                Confirm
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmClear(false)}
                                                                className="rounded-lg px-2 py-1 text-xs font-medium text-muted hover:text-ink"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmClear(true)}
                                                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-danger transition-colors hover:border-danger/40 hover:bg-danger-soft"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Clear all local chats &amp; audio
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={onClose}
                                disabled={!hasAnyKey}
                                className="w-full rounded-xl bg-teal py-2.5 text-sm font-semibold text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Save &amp; continue
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

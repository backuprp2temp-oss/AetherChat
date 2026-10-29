import React, { useState } from 'react';
import { Key, X, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function ApiKeyModal({ isOpen, onClose, apiKey, setApiKey, systemPrompt, setSystemPrompt }) {
    const [showApiKey, setShowApiKey] = useState(false);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
                onClick={() => apiKey && onClose()}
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
                    className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-lift"
                >
                    <div className="flex items-center justify-between border-b border-border px-5 py-4">
                        <h2 className="text-base font-bold text-ink">Settings</h2>
                        {apiKey && (
                            <button
                                onClick={onClose}
                                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                aria-label="Close settings"
                            >
                                <X className="h-[18px] w-[18px]" />
                            </button>
                        )}
                    </div>

                    <div className="space-y-5 p-5">
                        <div className="space-y-1.5">
                            <label htmlFor="api-key" className="text-sm font-semibold text-ink">Groq API key</label>
                            <div className="relative">
                                <Key className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                                <input
                                    id="api-key"
                                    type={showApiKey ? "text" : "password"}
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="gsk_..."
                                    autoComplete="off"
                                    className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-10 font-mono text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                />
                                <button
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-faint transition-colors hover:text-ink"
                                    aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                                >
                                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            <p className="text-xs text-faint">
                                Stored only in this browser's localStorage — never sent anywhere but Groq.
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="system-prompt" className="text-sm font-semibold text-ink">System prompt</label>
                            <textarea
                                id="system-prompt"
                                value={systemPrompt}
                                onChange={(e) => setSystemPrompt(e.target.value)}
                                placeholder="You are a helpful assistant..."
                                className="min-h-[96px] w-full resize-none rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                            />
                            <p className="text-xs text-faint">
                                Shapes how the assistant behaves in every new conversation.
                            </p>
                        </div>

                        <button
                            onClick={onClose}
                            disabled={!apiKey}
                            className="w-full rounded-xl bg-teal py-2.5 text-sm font-semibold text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Save & continue
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}

import React from 'react';
import { cn } from '../lib/utils';
import { models } from '../lib/models';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function ModelSelector({ currentModel, onSelectModel, isOpen, setIsOpen, mode = 'chat' }) {
    const filteredModels = models.filter(m => {
        if (mode === 'transcribe') return m.id.includes('whisper');
        if (mode === 'tts') return m.id === 'playai-tts' || m.id === 'playai-tts-arabic';
        return !m.id.includes('whisper') && !m.id.includes('playai');
    });

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-full border bg-surface px-3.5 py-2 text-sm font-semibold text-ink shadow-soft transition-colors duration-150',
                    isOpen ? 'border-teal ring-2 ring-teal/25' : 'border-border hover:border-borderstrong'
                )}
            >
                <span className="truncate">{models.find(m => m.id === currentModel)?.name || currentModel}</span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 text-faint transition-transform duration-200', isOpen && 'rotate-180')} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-surface py-1.5 shadow-lift"
                        role="listbox"
                    >
                        <div className="max-h-72 overflow-y-auto">
                            {filteredModels.map((model) => (
                                <button
                                    key={model.id}
                                    role="option"
                                    aria-selected={currentModel === model.id}
                                    onClick={() => {
                                        onSelectModel(model.id);
                                        setIsOpen(false);
                                    }}
                                    className={cn(
                                        'flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition-colors duration-150',
                                        currentModel === model.id
                                            ? 'font-semibold text-teal'
                                            : 'text-muted hover:bg-surface2 hover:text-ink'
                                    )}
                                >
                                    <span className="truncate">{model.name}</span>
                                    {currentModel === model.id && <Check className="h-4 w-4 shrink-0" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

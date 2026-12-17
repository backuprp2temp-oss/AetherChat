import React, { useRef, useEffect, useState } from 'react';
import {
    ArrowUp, ArrowDown, Copy, Check, RotateCw, Mail, Code, Lightbulb, PenLine,
    Download, Pencil, X, Square, ChevronRight, Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { VoiceInput } from './VoiceInput';
import { toast } from 'sonner';
import { parseThinkBlocks, formatChatExport, slugifyFilename } from '../lib/storage';

const STARTER_CARDS = [
    { icon: Mail, label: 'Draft an email', prompt: 'Draft a professional email to a client about a project delay.' },
    { icon: Code, label: 'Debug code', prompt: "Help me debug a React component that isn't re-rendering." },
    { icon: Lightbulb, label: 'Explain a concept', prompt: 'Explain quantum computing in simple terms.' },
    { icon: PenLine, label: 'Creative writing', prompt: 'Write a short sci-fi story about a robot who loves gardening.' },
];

const CodeBlock = React.memo(function CodeBlock({ node: _node, inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '');
    const raw = String(children);
    const codeString = raw.replace(/\n$/, '');
    const isBlock = !inline && (Boolean(match) || raw.includes('\n'));

    if (isBlock) {
        const lang = match?.[1] || 'text';
        return (
            <div className="my-5 overflow-hidden rounded-xl bg-code shadow-soft">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                    <span className="font-mono text-xs text-white/50">{lang}</span>
                    <button
                        type="button"
                        onClick={() => {
                            navigator.clipboard.writeText(codeString);
                            toast.success('Code copied');
                        }}
                        className="flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-1 text-xs text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <Copy className="h-3 w-3" />
                        Copy
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <SyntaxHighlighter
                        style={vscDarkPlus}
                        language={lang}
                        PreTag="div"
                        customStyle={{
                            margin: 0,
                            borderRadius: 0,
                            background: 'transparent',
                            padding: '1rem 1.25rem',
                            fontSize: '0.84rem',
                            lineHeight: '1.6',
                            fontFamily: '"JetBrains Mono", monospace',
                        }}
                        {...props}
                    >
                        {codeString}
                    </SyntaxHighlighter>
                </div>
            </div>
        );
    }

    return (
        <code
            className={cn(
                'rounded-md border border-border bg-surface2 px-1.5 py-0.5 font-mono text-[0.85em] text-ink',
                className
            )}
            {...props}
        >
            {children}
        </code>
    );
});

function ReasoningBlock({ reasoning, isStreamingThinking }) {
    const [isOpen, setIsOpen] = useState(false);

    if (!reasoning && !isStreamingThinking) return null;

    return (
        <div className="mb-3 rounded-xl border border-border bg-surface2/60">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-muted transition-colors hover:text-ink"
            >
                <ChevronRight className={cn('h-3.5 w-3.5 shrink-0 transition-transform duration-150', isOpen && 'rotate-90')} />
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal" />
                <span>{isStreamingThinking ? 'Thinking…' : 'Reasoning'}</span>
            </button>
            {isOpen && reasoning && (
                <div className="border-t border-border px-3.5 py-2.5 text-xs leading-relaxed text-muted whitespace-pre-wrap">
                    {reasoning}
                </div>
            )}
        </div>
    );
}

export function ChatInterface({
    session,
    messages,
    isLoading,
    input,
    setInput,
    onSend,
    onStop,
    onRegenerate,
    onEdit,
    onOpenSettings,
    trimmedCount = 0,
    apiKey,
    transcribeModel,
}) {
    const messagesEndRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const textareaRef = useRef(null);
    const exportMenuRef = useRef(null);
    const [copiedIndex, setCopiedIndex] = useState(null);
    const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
    const [editingMessageIndex, setEditingMessageIndex] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [isComposerFocused, setIsComposerFocused] = useState(false);
    const [isExportOpen, setIsExportOpen] = useState(false);

    useEffect(() => {
        if (!isUserScrolledUp) {
            messagesEndRef.current?.scrollIntoView({ behavior: isLoading ? 'auto' : 'smooth' });
        }
    }, [messages, isLoading, isUserScrolledUp]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        }
    }, [input]);

    // Close export menu on outside click / Escape
    useEffect(() => {
        if (!isExportOpen) return;
        const onPointerDown = (e) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
                setIsExportOpen(false);
            }
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setIsExportOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [isExportOpen]);

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
            const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
            setIsUserScrolledUp(!isNearBottom);
        }
    };

    const jumpToBottom = () => {
        setIsUserScrolledUp(false);
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isLoading) onSend();
        }
    };

    const handleCopy = (content, idx) => {
        navigator.clipboard.writeText(content);
        setCopiedIndex(idx);
        setTimeout(() => setCopiedIndex(null), 2000);
        toast.success('Copied to clipboard');
    };

    const handleDownloadChat = (format) => {
        setIsExportOpen(false);
        if (messages.length === 0) {
            toast.error('No chat to download');
            return;
        }
        const content = formatChatExport(session || { messages }, format);
        const mime = format === 'json' ? 'application/json' : format === 'md' ? 'text/markdown' : 'text/plain';
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slugifyFilename(session?.title)}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success(`Exported as .${format}`);
    };

    const handleCardClick = (prompt) => {
        setInput(prompt);
        textareaRef.current?.focus();
    };

    const startEditing = (index, content) => {
        if (isLoading) return;
        setEditingMessageIndex(index);
        setEditContent(content);
    };

    const cancelEditing = () => {
        setEditingMessageIndex(null);
        setEditContent('');
    };

    const saveEdit = (index) => {
        if (!editContent.trim()) {
            toast.error('Message cannot be empty');
            return;
        }
        onEdit(index, editContent);
        setEditingMessageIndex(null);
        setEditContent('');
    };

    const composerBody = (
        <div className="mx-auto w-full max-w-[46rem]">
            <div
                className={cn(
                    'flex items-end gap-1 rounded-2xl border bg-surface p-2 pl-2.5 transition-all duration-200',
                    isComposerFocused
                        ? 'border-teal shadow-lift ring-2 ring-teal/25'
                        : 'border-border shadow-soft hover:border-borderstrong'
                )}
            >
                <VoiceInput
                    apiKey={apiKey}
                    model={transcribeModel}
                    onTranscribe={(text) => setInput(prev => prev + (prev ? ' ' : '') + text)}
                    onMissingApiKey={onOpenSettings}
                    disabled={isLoading}
                />
                <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsComposerFocused(true)}
                    onBlur={() => setIsComposerFocused(false)}
                    placeholder="Message AetherChat…"
                    className="max-h-[200px] min-h-[44px] w-full flex-1 resize-none self-center bg-transparent px-1.5 py-2.5 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:outline-none"
                    rows={1}
                    aria-label="Message"
                />
                {isLoading ? (
                    <button
                        type="button"
                        onClick={onStop}
                        className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger transition-colors duration-150 hover:bg-danger hover:text-white"
                        title="Stop generating"
                        aria-label="Stop generating"
                    >
                        <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onSend}
                        disabled={!input.trim()}
                        className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:bg-surface2 disabled:text-faint"
                        aria-label="Send message"
                    >
                        <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
                    </button>
                )}
            </div>
            <p className="mt-2 text-center text-[11px] text-faint">
                AetherChat runs entirely in your browser — your key and chats never leave this device. AI can make mistakes.
            </p>
        </div>
    );

    const lastMessage = messages[messages.length - 1];
    const showPendingDots = isLoading && (!lastMessage || lastMessage.role === 'user');

    return (
        <div className="relative flex h-full flex-col">
            {/* Export */}
            {messages.length > 0 && (
                <div ref={exportMenuRef} className="absolute right-4 top-4 z-10">
                    <button
                        type="button"
                        onClick={() => setIsExportOpen(!isExportOpen)}
                        className="rounded-lg border border-border bg-surface p-2 text-muted shadow-soft transition-colors hover:bg-surface2 hover:text-ink"
                        title="Export chat"
                        aria-label="Export chat"
                        aria-expanded={isExportOpen}
                    >
                        <Download className="h-4 w-4" />
                    </button>
                    {isExportOpen && (
                        <div className="absolute right-0 top-full mt-1.5 w-40 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lift">
                            {[
                                { format: 'md', label: 'Markdown (.md)' },
                                { format: 'txt', label: 'Plain text (.txt)' },
                                { format: 'json', label: 'JSON (.json)' },
                            ].map((opt) => (
                                <button
                                    key={opt.format}
                                    type="button"
                                    onClick={() => handleDownloadChat(opt.format)}
                                    className="block w-full px-3.5 py-2 text-left text-xs font-medium text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Messages */}
            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="min-h-0 flex-1 overflow-y-auto"
            >
                {messages.length === 0 ? (
                    <div className="flex min-h-full flex-col items-center justify-center px-4 py-8">
                        <h1 className="mb-7 text-center font-serif text-[32px] font-medium leading-tight text-ink">
                            Where should we begin?
                        </h1>
                        <div className="flex max-w-2xl flex-wrap justify-center gap-2">
                            {STARTER_CARDS.map((card) => (
                                <button
                                    key={card.label}
                                    type="button"
                                    onClick={() => handleCardClick(card.prompt)}
                                    className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted shadow-soft transition-all duration-150 hover:border-teal hover:text-teal"
                                >
                                    <card.icon className="h-4 w-4" />
                                    {card.label}
                                </button>
                            ))}
                        </div>
                        <div className="mt-9 w-full max-w-[46rem]">
                            {composerBody}
                        </div>
                    </div>
                ) : (
                    <div className="mx-auto max-w-[46rem] space-y-6 px-4 pb-6 pt-8">
                        {trimmedCount > 0 && (
                            <div className="flex justify-center">
                                <span className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-faint">
                                    {trimmedCount} older {trimmedCount === 1 ? 'message' : 'messages'} outside context window
                                </span>
                            </div>
                        )}

                        {messages.map((msg, idx) => {
                            const isLast = idx === messages.length - 1;
                            const isStreamingMsg = isLoading && isLast && msg.role === 'assistant';
                            const parsed = msg.role === 'assistant' ? parseThinkBlocks(msg.content) : null;
                            const combinedReasoning = [msg.reasoning, parsed?.thinkContent].filter(Boolean).join('\n\n');
                            const answerContent = parsed ? parsed.answerContent : msg.content;
                            const showStreamingPlaceholder = isStreamingMsg && !answerContent && !combinedReasoning;

                            return (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                    className={cn(
                                        'group relative w-full',
                                        msg.role === 'user' ? 'flex justify-end' : ''
                                    )}
                                >
                                    {msg.role === 'user' ? (
                                        <div className="flex max-w-[85%] flex-col items-end">
                                            {editingMessageIndex === idx ? (
                                                <div className="w-full rounded-2xl border border-teal bg-surface p-3 shadow-lift">
                                                    <textarea
                                                        value={editContent}
                                                        onChange={(e) => setEditContent(e.target.value)}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                                e.preventDefault();
                                                                saveEdit(idx);
                                                            } else if (e.key === 'Escape') {
                                                                cancelEditing();
                                                            }
                                                        }}
                                                        className="w-full resize-none bg-transparent p-1 text-[15px] leading-relaxed text-ink focus:outline-none"
                                                        rows={Math.min(6, Math.ceil(editContent.length / 60) + 1)}
                                                        autoFocus
                                                    />
                                                    <div className="mt-2 flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => saveEdit(idx)}
                                                            className="flex items-center gap-1.5 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-teal-contrast transition-colors hover:bg-teal-dim"
                                                        >
                                                            <Check className="h-3.5 w-3.5" /> Save &amp; submit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={cancelEditing}
                                                            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                                        >
                                                            <X className="h-3.5 w-3.5" /> Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="whitespace-pre-wrap rounded-2xl bg-surface2 px-4 py-2.5 text-[15px] leading-relaxed text-ink">
                                                        {msg.content}
                                                    </div>
                                                    {msg.edited && (
                                                        <span className="mt-1 pr-1 text-[11px] text-faint">Edited</span>
                                                    )}
                                                    <div className="mt-1 flex gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100">
                                                        {!isLoading && (
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditing(idx, msg.content)}
                                                                className="rounded-md p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
                                                                title="Edit message"
                                                                aria-label="Edit message"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(msg.content, idx)}
                                                            className="rounded-md p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
                                                            title="Copy"
                                                            aria-label="Copy"
                                                        >
                                                            {copiedIndex === idx ? <Check className="h-3.5 w-3.5 text-teal" /> : <Copy className="h-3.5 w-3.5" />}
                                                        </button>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="w-full">
                                            {(combinedReasoning || (isStreamingMsg && parsed?.isThinking)) && (
                                                <ReasoningBlock
                                                    reasoning={combinedReasoning}
                                                    isStreamingThinking={Boolean(isStreamingMsg && (parsed?.isThinking || (msg.reasoning && !answerContent)))}
                                                />
                                            )}

                                            {showStreamingPlaceholder ? (
                                                <div className="flex items-center gap-1.5 py-2" aria-label="Assistant is thinking">
                                                    <span className="dot-wave h-2 w-2 rounded-full bg-teal [animation-delay:-0.3s]" />
                                                    <span className="dot-wave h-2 w-2 rounded-full bg-teal [animation-delay:-0.15s]" />
                                                    <span className="dot-wave h-2 w-2 rounded-full bg-teal" />
                                                </div>
                                            ) : (
                                                <div className="md">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: CodeBlock }}>
                                                        {answerContent || (isStreamingMsg ? '' : msg.content)}
                                                    </ReactMarkdown>
                                                </div>
                                            )}

                                            {!isStreamingMsg && (
                                                <div className="mt-2 flex gap-1 text-faint opacity-70 transition-opacity duration-150 hover:opacity-100">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(answerContent || msg.content, idx)}
                                                        className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-surface2 hover:text-ink"
                                                    >
                                                        {copiedIndex === idx ? <Check className="h-3.5 w-3.5 text-teal" /> : <Copy className="h-3.5 w-3.5" />}
                                                        {copiedIndex === idx ? 'Copied' : 'Copy'}
                                                    </button>
                                                    {isLast && !isLoading && (
                                                        <button
                                                            type="button"
                                                            onClick={onRegenerate}
                                                            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-surface2 hover:text-ink"
                                                        >
                                                            <RotateCw className="h-3.5 w-3.5" />
                                                            Regenerate
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}

                        {showPendingDots && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex items-center gap-1.5 py-2"
                                aria-label="Assistant is thinking"
                            >
                                <span className="dot-wave h-2 w-2 rounded-full bg-teal [animation-delay:-0.3s]" />
                                <span className="dot-wave h-2 w-2 rounded-full bg-teal [animation-delay:-0.15s]" />
                                <span className="dot-wave h-2 w-2 rounded-full bg-teal" />
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} className="h-2" />
                    </div>
                )}
            </div>

            {/* Jump to bottom button */}
            {isUserScrolledUp && messages.length > 0 && (
                <div className="pointer-events-none absolute bottom-28 left-0 right-0 z-10 flex justify-center">
                    <button
                        type="button"
                        onClick={jumpToBottom}
                        aria-label="Scroll to bottom"
                        className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted shadow-lift transition-colors hover:border-teal hover:text-teal"
                    >
                        <ArrowDown className="h-3.5 w-3.5" />
                        Latest
                    </button>
                </div>
            )}

            {/* Composer */}
            {messages.length > 0 && (
                <div className="bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-3 pt-2">
                    {composerBody}
                </div>
            )}
        </div>
    );
}

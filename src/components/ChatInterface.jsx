import React, { useRef, useEffect, useState } from 'react';
import { ArrowUp, Loader2, Copy, Check, RotateCw, Mail, Code, Lightbulb, PenLine, Download, Pencil, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { VoiceInput } from './VoiceInput';
import { toast } from 'sonner';

const STARTER_CARDS = [
    { icon: Mail, label: "Draft an email", prompt: "Draft a professional email to a client about a project delay." },
    { icon: Code, label: "Debug code", prompt: "Help me debug a React component that isn't re-rendering." },
    { icon: Lightbulb, label: "Explain a concept", prompt: "Explain quantum computing in simple terms." },
    { icon: PenLine, label: "Creative writing", prompt: "Write a short sci-fi story about a robot who loves gardening." },
];

export function ChatInterface({ messages, isLoading, input, setInput, onSend, onRegenerate, onEdit, apiKey }) {
    const messagesEndRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const textareaRef = useRef(null);
    const [copiedIndex, setCopiedIndex] = useState(null);
    const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
    const [editingMessageIndex, setEditingMessageIndex] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [isComposerFocused, setIsComposerFocused] = useState(false);

    const scrollToBottom = () => {
        if (!isUserScrolledUp) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading, isUserScrolledUp]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        }
    }, [input]);

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
            const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
            setIsUserScrolledUp(!isNearBottom);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSend();
        }
    };

    const handleCopy = (content, idx) => {
        navigator.clipboard.writeText(content);
        setCopiedIndex(idx);
        setTimeout(() => setCopiedIndex(null), 2000);
        toast.success('Copied to clipboard');
    };

    const handleDownloadChat = () => {
        if (messages.length === 0) {
            toast.error('No chat to download');
            return;
        }
        const chatContent = messages.map(m => `${m.role.toUpperCase()}:\n${m.content}\n`).join('\n---\n\n');
        const blob = new Blob([chatContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-history-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Chat downloaded');
    };

    const handleCardClick = (prompt) => {
        setInput(prompt);
        textareaRef.current?.focus();
    };

    const startEditing = (index, content) => {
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

    const CodeBlock = ({ node: _node, inline, className, children, ...props }) => {
        const match = /language-(\w+)/.exec(className || '');
        const codeString = String(children).replace(/\n$/, '');

        if (!inline && match) {
            return (
                <div className="my-5 overflow-hidden rounded-xl bg-code shadow-soft">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                        <span className="font-mono text-xs text-white/50">{match[1]}</span>
                        <button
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
                            language={match[1]}
                            PreTag="div"
                            customStyle={{
                                margin: 0,
                                borderRadius: 0,
                                background: 'transparent',
                                padding: '1rem 1.25rem',
                                fontSize: '0.84rem',
                                lineHeight: '1.6',
                                fontFamily: '"JetBrains Mono", monospace'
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
                    "rounded-md border border-border bg-surface2 px-1.5 py-0.5 font-mono text-[0.85em] text-ink",
                    className
                )}
                {...props}
            >
                {children}
            </code>
        );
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
                    onTranscribe={(text) => setInput(prev => prev + (prev ? ' ' : '') + text)}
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
                <button
                    onClick={onSend}
                    disabled={!input.trim() || isLoading}
                    className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:bg-surface2 disabled:text-faint"
                    aria-label="Send message"
                >
                    {isLoading ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />}
                </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-faint">
                AetherChat runs entirely in your browser — your key and chats never leave this device. AI can make mistakes.
            </p>
        </div>
    );

    return (
        <div className="flex h-full flex-col">
            {/* Export */}
            {messages.length > 0 && (
                <div className="absolute right-4 top-4 z-10">
                    <button
                        onClick={handleDownloadChat}
                        className="rounded-lg border border-border bg-surface p-2 text-muted shadow-soft transition-colors hover:bg-surface2 hover:text-ink"
                        title="Download chat as text"
                        aria-label="Download chat as text"
                    >
                        <Download className="h-4 w-4" />
                    </button>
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
                        {messages.map((msg, idx) => (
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
                                                    className="w-full resize-none bg-transparent p-1 text-[15px] leading-relaxed text-ink focus:outline-none"
                                                    rows={Math.min(6, Math.ceil(editContent.length / 60) + 1)}
                                                    autoFocus
                                                />
                                                <div className="mt-2 flex justify-end gap-2">
                                                    <button
                                                        onClick={() => saveEdit(idx)}
                                                        className="flex items-center gap-1.5 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-teal-contrast transition-colors hover:bg-teal-dim"
                                                    >
                                                        <Check className="h-3.5 w-3.5" /> Save & submit
                                                    </button>
                                                    <button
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
                                                    <button
                                                        onClick={() => startEditing(idx, msg.content)}
                                                        className="rounded-md p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
                                                        title="Edit message"
                                                        aria-label="Edit message"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>
                                                    <button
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
                                        <div className="md">
                                            <ReactMarkdown components={{ code: CodeBlock }}>
                                                {msg.content}
                                            </ReactMarkdown>
                                        </div>
                                        <div className="mt-2 flex gap-1 text-faint opacity-70 transition-opacity duration-150 hover:opacity-100">
                                            <button
                                                onClick={() => handleCopy(msg.content, idx)}
                                                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-surface2 hover:text-ink"
                                            >
                                                {copiedIndex === idx ? <Check className="h-3.5 w-3.5 text-teal" /> : <Copy className="h-3.5 w-3.5" />}
                                                {copiedIndex === idx ? 'Copied' : 'Copy'}
                                            </button>
                                            {idx === messages.length - 1 && !isLoading && (
                                                <button
                                                    onClick={onRegenerate}
                                                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-surface2 hover:text-ink"
                                                >
                                                    <RotateCw className="h-3.5 w-3.5" />
                                                    Regenerate
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        ))}

                        {isLoading && (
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

            {/* Composer */}
            {messages.length > 0 && (
                <div className="bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-3 pt-2">
                    {composerBody}
                </div>
            )}
        </div>
    );
}

import React, { useState } from 'react';
import {
    Settings, Plus, MessageSquare, X, Trash2, FileAudio, Pencil, Check,
    Mic, Sun, Moon, Monitor, ShieldCheck, Search,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const VIEW_ITEMS = [
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'transcription', label: 'Transcription', icon: FileAudio },
    { id: 'tts', label: 'Speech', icon: Mic },
];

const THEME_CYCLE = ['system', 'light', 'dark'];
const THEME_ICON = { system: Monitor, light: Sun, dark: Moon };
const THEME_LABEL = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' };

export function Sidebar({
    isOpen,
    onClose,
    onNewChat,
    onOpenSettings,
    sessions = [],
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
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const startEditing = (e, session) => {
        e.stopPropagation();
        setEditingId(session.id);
        setEditTitle(session.title);
    };

    const saveTitle = (e) => {
        e.stopPropagation();
        if (editingId && editTitle.trim()) {
            onRenameSession(editingId, editTitle.trim());
        }
        setEditingId(null);
    };

    const cancelEditing = (e) => {
        e.stopPropagation();
        setEditingId(null);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            saveTitle(e);
        } else if (e.key === 'Escape') {
            cancelEditing(e);
        }
    };

    // Close the drawer on small screens after picking a destination
    const closeIfMobile = () => {
        if (window.innerWidth < 1024) onClose();
    };

    const nextTheme = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
    const ThemeIcon = THEME_ICON[theme] || Monitor;

    const filteredSessions = searchQuery.trim()
        ? sessions.filter((s) => {
            const q = searchQuery.toLowerCase();
            if ((s.title || '').toLowerCase().includes(q)) return true;
            return (s.messages || []).some((m) => (m.content || '').toLowerCase().includes(q));
        })
        : sessions;

    const navItem = (item) => (
        <button
            key={item.id}
            type="button"
            onClick={() => { onViewChange(item.id); closeIfMobile(); }}
            aria-current={currentView === item.id ? 'page' : undefined}
            className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150',
                currentView === item.id
                    ? 'bg-teal-soft font-semibold text-teal'
                    : 'font-medium text-muted hover:bg-surface2 hover:text-ink'
            )}
        >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
        </button>
    );

    return (
        <>
            {/* Mobile backdrop */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        onClick={onClose}
                        className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
                        aria-hidden="true"
                    />
                )}
            </AnimatePresence>

            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-surface transition-transform duration-200 ease-out lg:static lg:z-auto lg:shrink-0 lg:transition-[width]',
                    isOpen ? 'translate-x-0' : '-translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0 lg:translate-x-0'
                )}
                aria-label="Sidebar"
            >
                <div className={cn('flex h-full w-72 flex-col', !isOpen && 'lg:invisible')}>
                    {/* Brand */}
                    <div className="flex items-center justify-between px-4 pb-2 pt-4">
                        <div className="flex items-center gap-2.5">
                            <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
                                <rect width="32" height="32" rx="8" className="fill-teal" />
                                <path d="M10 22.5L16 9.5l6 13M12.4 17.5h7.2" stroke="rgb(var(--tealcontrast))" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span className="text-[17px] font-bold tracking-tight text-ink">AetherChat</span>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink lg:hidden"
                            aria-label="Close sidebar"
                        >
                            <X className="h-[18px] w-[18px]" />
                        </button>
                    </div>

                    {/* New chat */}
                    <div className="px-3 pt-2">
                        <button
                            type="button"
                            onClick={() => { onNewChat(); closeIfMobile(); }}
                            className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:border-borderstrong hover:bg-surface2"
                        >
                            <Plus className="h-4 w-4 text-teal" />
                            New chat
                        </button>
                    </div>

                    {/* Views */}
                    <nav className="space-y-0.5 px-3 pt-4" aria-label="Views">
                        {VIEW_ITEMS.map(navItem)}
                    </nav>

                    {/* Recents */}
                    <div className="mt-5 flex min-h-0 flex-1 flex-col px-3 pb-2">
                        <div className="flex items-center justify-between px-2 pb-1.5">
                            <span className="text-xs font-semibold text-faint">Recent</span>
                        </div>
                        {sessions.length > 3 && (
                            <div className="relative mb-2 px-0.5">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setSearchQuery('');
                                    }}
                                    placeholder="Search chats…"
                                    aria-label="Search chats"
                                    className="w-full rounded-lg border border-border bg-bg py-1.5 pl-8 pr-7 text-xs text-ink placeholder:text-faint focus:border-teal focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        )}
                        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
                            {filteredSessions.map((session) => (
                                <div
                                    key={session.id}
                                    className={cn(
                                        'group relative rounded-lg transition-colors duration-150',
                                        currentSessionId === session.id && currentView === 'chat'
                                            ? 'bg-surface2'
                                            : 'hover:bg-surface2/70'
                                    )}
                                >
                                    {editingId === session.id ? (
                                        <div className="flex items-center gap-1.5 px-2 py-1.5">
                                            <input
                                                type="text"
                                                value={editTitle}
                                                onChange={(e) => setEditTitle(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                autoFocus
                                                className="min-w-0 flex-1 rounded-md border border-border bg-bg px-2 py-1 text-sm text-ink focus:border-teal focus:outline-none"
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                            <button type="button" onClick={saveTitle} className="rounded-md p-1.5 text-muted transition-colors hover:text-teal" aria-label="Save title">
                                                <Check className="h-3.5 w-3.5" />
                                            </button>
                                            <button type="button" onClick={cancelEditing} className="rounded-md p-1.5 text-muted transition-colors hover:text-danger" aria-label="Cancel editing">
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => { onSelectSession(session.id); closeIfMobile(); }}
                                                className={cn(
                                                    'block w-full truncate rounded-lg px-3 py-2 pr-14 text-left text-sm transition-colors',
                                                    currentSessionId === session.id && currentView === 'chat'
                                                        ? 'font-medium text-ink'
                                                        : 'text-muted hover:text-ink'
                                                )}
                                                title={session.title || 'New Chat'}
                                            >
                                                {session.title || 'New Chat'}
                                            </button>
                                            <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100">
                                                <button
                                                    type="button"
                                                    onClick={(e) => startEditing(e, session)}
                                                    className="rounded-md p-1.5 text-faint transition-colors hover:bg-bg hover:text-ink"
                                                    aria-label="Rename chat"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={(e) => onDeleteSession(e, session.id)}
                                                    className="rounded-md p-1.5 text-faint transition-colors hover:bg-danger-soft hover:text-danger"
                                                    aria-label="Delete chat"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                            {filteredSessions.length === 0 && (
                                <div className="px-3 py-6 text-center text-sm text-faint">
                                    {searchQuery.trim() ? 'No matching chats' : 'No conversations yet'}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="border-t border-border p-3">
                        <div className="space-y-0.5">
                            <button
                                type="button"
                                onClick={() => { onOpenSettings(); closeIfMobile(); }}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-surface2 hover:text-ink"
                            >
                                <Settings className="h-4 w-4 shrink-0" />
                                Settings
                            </button>
                            <button
                                type="button"
                                onClick={() => setTheme(nextTheme)}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-surface2 hover:text-ink"
                                title={THEME_LABEL[nextTheme]}
                            >
                                <ThemeIcon className="h-4 w-4 shrink-0" />
                                {THEME_LABEL[theme]}
                            </button>
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 px-3 text-[11px] text-faint">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            Key and chats stay in this browser
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}

export const STORAGE_KEYS = {
    API_KEY: 'groq_api_key',
    OPENROUTER_API_KEY: 'openrouter_api_key',
    SYSTEM_PROMPT: 'groq_system_prompt',
    SESSIONS: 'chat_sessions',
    CURRENT_SESSION_ID: 'current_session_id',
    THEME: 'aether_theme',
    CURRENT_MODEL: 'aether_model',
    TRANSCRIBE_MODEL: 'aether_transcribe_model',
    TTS_MODEL: 'aether_tts_model',
    CONTEXT_LIMIT: 'aether_context_limit',
    TEMPERATURE: 'aether_temperature',
};

export const DEFAULT_CONTEXT_LIMIT = 20;
export const DEFAULT_TEMPERATURE = 0.7;

export function readStorage(key, fallback = '') {
    try {
        const val = localStorage.getItem(key);
        return val !== null ? val : fallback;
    } catch {
        return fallback;
    }
}

export function writeStorage(key, value) {
    try {
        if (value === null || value === undefined) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, String(value));
        }
    } catch (error) {
        console.error(`Failed to write storage key "${key}":`, error);
    }
}

export function readJsonStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed ?? fallback;
    } catch (error) {
        console.error(`Failed to parse JSON for "${key}":`, error);
        return fallback;
    }
}

export function writeJsonStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error(`Failed to serialize JSON for "${key}":`, error);
    }
}

/**
 * Splits reasoning `<think>...</think>` blocks from assistant content,
 * handling partial/unclosed `<think>` blocks while streaming.
 */
export function parseThinkBlocks(content = '') {
    if (!content) {
        return { thinkContent: '', answerContent: '', isThinking: false };
    }

    const thinkParts = [];
    let isThinking = false;

    // Extract closed <think>...</think> blocks
    let remainder = content.replace(/<think>([\s\S]*?)<\/think>/gi, (_match, inner) => {
        if (inner.trim()) thinkParts.push(inner.trim());
        return '';
    });

    // Handle an unclosed <think> block (during live streaming)
    const openIdx = remainder.search(/<think>/i);
    if (openIdx !== -1) {
        const partial = remainder.slice(openIdx + '<think>'.length);
        if (partial.trim()) thinkParts.push(partial.trim());
        remainder = remainder.slice(0, openIdx);
        isThinking = true;
    }

    return {
        thinkContent: thinkParts.join('\n\n'),
        answerContent: remainder.trimStart(),
        isThinking,
    };
}

/**
 * Selects recent messages up to `maxMessages` (0 or Infinity = all) and a soft
 * character budget to prevent huge pastes from overflowing the context window.
 */
export function selectContextMessages(messages = [], { maxMessages = DEFAULT_CONTEXT_LIMIT, maxChars = 60000 } = {}) {
    if (!Array.isArray(messages) || messages.length === 0) {
        return { included: [], trimmedCount: 0 };
    }

    const limit = maxMessages > 0 ? maxMessages : messages.length;
    const candidate = messages.slice(-limit);

    // Apply character budget from newest to oldest while keeping at least the latest message
    const selected = [];
    let totalChars = 0;

    for (let i = candidate.length - 1; i >= 0; i--) {
        const msg = candidate[i];
        const len = (msg.content || '').length;
        if (selected.length > 0 && totalChars + len > maxChars) {
            break;
        }
        selected.unshift({ role: msg.role, content: msg.content });
        totalChars += len;
    }

    return {
        included: selected,
        trimmedCount: messages.length - selected.length,
    };
}

export function slugifyFilename(title = 'chat-history') {
    const clean = (title || 'chat-history')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return clean || 'chat-history';
}

export function formatChatExport(session, format = 'md') {
    const title = session?.title || 'AetherChat Conversation';
    const messages = Array.isArray(session?.messages) ? session.messages : [];

    if (format === 'json') {
        return JSON.stringify({
            app: 'AetherChat',
            exportedAt: new Date().toISOString(),
            session: {
                id: session?.id,
                title,
                timestamp: session?.timestamp,
                model: session?.model || null,
                systemPrompt: session?.systemPrompt ?? null,
                messages,
            },
        }, null, 2);
    }

    if (format === 'txt') {
        return messages
            .map(m => `${m.role.toUpperCase()}:\n${m.content}\n`)
            .join('\n---\n\n');
    }

    // Markdown default
    const lines = [`# ${title}`, ''];
    for (const m of messages) {
        const heading = m.role === 'user' ? '## User' : '## Assistant';
        lines.push(heading, '', m.content || '', '');
    }
    return lines.join('\n');
}

export function buildWorkspaceBackup({ sessions, systemPrompt, theme, currentModel, contextLimit, temperature }) {
    // Deliberately excludes the Groq API key so backups are safe to store or share.
    return JSON.stringify({
        app: 'AetherChat',
        version: 1,
        exportedAt: new Date().toISOString(),
        settings: {
            systemPrompt: systemPrompt || '',
            theme: theme || 'system',
            currentModel: currentModel || null,
            contextLimit: contextLimit ?? DEFAULT_CONTEXT_LIMIT,
            temperature: temperature ?? DEFAULT_TEMPERATURE,
        },
        sessions: Array.isArray(sessions) ? sessions : [],
    }, null, 2);
}

export function parseWorkspaceBackup(rawJson) {
    const data = JSON.parse(rawJson);
    if (!data || !Array.isArray(data.sessions)) {
        throw new Error('Invalid backup format: missing sessions array.');
    }

    const validSessions = data.sessions
        .filter(s => s && typeof s.id === 'string' && Array.isArray(s.messages))
        .map(s => ({
            id: s.id,
            title: typeof s.title === 'string' ? s.title : 'Imported Chat',
            timestamp: typeof s.timestamp === 'number' ? s.timestamp : Date.now(),
            model: typeof s.model === 'string' ? s.model : undefined,
            systemPrompt: typeof s.systemPrompt === 'string' ? s.systemPrompt : undefined,
            messages: s.messages
                .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
                .map(m => ({
                    role: m.role,
                    content: m.content,
                    ...(m.edited ? { edited: true } : {}),
                    ...(m.reasoning ? { reasoning: m.reasoning } : {}),
                    ...(m.model ? { model: m.model } : {}),
                })),
        }));

    return {
        sessions: validSessions,
        settings: data.settings && typeof data.settings === 'object' ? data.settings : {},
    };
}

export const DEFAULT_CHAT_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_OPENROUTER_MODEL = 'openrouter/auto';
export const DEFAULT_TITLE_MODEL = 'llama-3.1-8b-instant';
export const DEFAULT_TRANSCRIBE_MODEL = 'whisper-large-v3';
export const DEFAULT_TTS_MODEL = 'canopylabs/orpheus-v1-english';

export function encodeModelKey(provider = 'groq', id = '') {
    if (!id) return '';
    if (id.includes('::')) return id;
    return `${provider}::${id}`;
}

export function decodeModelKey(value = '') {
    if (!value) return { provider: 'groq', id: '' };
    const idx = value.indexOf('::');
    if (idx === -1) return { provider: 'groq', id: value };
    return {
        provider: value.slice(0, idx) || 'groq',
        id: value.slice(idx + 2),
    };
}

export const DEFAULT_CHAT_KEY = encodeModelKey('groq', DEFAULT_CHAT_MODEL);
export const DEFAULT_TRANSCRIBE_KEY = encodeModelKey('groq', DEFAULT_TRANSCRIBE_MODEL);
export const DEFAULT_TTS_KEY = encodeModelKey('groq', DEFAULT_TTS_MODEL);

export const DEPRECATED_MODELS = new Set([
    'moonshotai/kimi-k2-instruct-0905',
    'qwen/qwen3-32b',
    'qwen/qwen3.6-27b',
    'groq/compound',
    'groq/compound-mini',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'playai-tts',
    'playai-tts-arabic',
]);

export const PLAYAI_VOICES_EN = [
    'Angelo-PlayAI', 'Aaliyah-PlayAI', 'Adelaide-PlayAI', 'Arista-PlayAI', 'Atlas-PlayAI',
    'Basil-PlayAI', 'Briggs-PlayAI', 'Calum-PlayAI', 'Celeste-PlayAI', 'Cheyenne-PlayAI',
    'Chip-PlayAI', 'Cillian-PlayAI', 'Deedee-PlayAI', 'Eleanor-PlayAI', 'Fritz-PlayAI',
    'Gail-PlayAI', 'Indigo-PlayAI', 'Jennifer-PlayAI', 'Judy-PlayAI', 'Mamaw-PlayAI',
    'Mason-PlayAI', 'Mikail-PlayAI', 'Mitch-PlayAI', 'Nia-PlayAI', 'Quinn-PlayAI',
    'Ruby-PlayAI', 'Thunder-PlayAI',
];

export const PLAYAI_VOICES_AR = [
    'Ahmad-PlayAI', 'Amira-PlayAI', 'Khalid-PlayAI', 'Nasser-PlayAI',
];

export const ORPHEUS_VOICES_EN = [
    'autumn', 'diana', 'hannah', 'austin', 'daniel', 'troy',
];

export const ORPHEUS_VOICES_AR = [
    'Abdullah', 'Fahad', 'Sultan', 'Lulwa', 'Noura', 'Aisha',
];

const RAW_GROQ_MODELS = [
    { id: 'openai/gpt-oss-120b', name: 'GPT OSS 120B', category: 'reasoning', contextWindow: 131072 },
    { id: 'openai/gpt-oss-20b', name: 'GPT OSS 20B', category: 'reasoning', contextWindow: 131072 },
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', category: 'chat', contextWindow: 131072 },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', category: 'chat', contextWindow: 131072 },
    { id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B', category: 'reasoning', contextWindow: 131072 },
    { id: 'meta-llama/llama-guard-4-12b', name: 'Llama Guard 4 12B', category: 'guard', contextWindow: 131072 },
    { id: 'openai/gpt-oss-safeguard-20b', name: 'GPT OSS Safeguard 20B', category: 'guard', contextWindow: 131072 },
    { id: 'whisper-large-v3', name: 'Whisper Large V3', category: 'transcribe', contextWindow: null },
    { id: 'whisper-large-v3-turbo', name: 'Whisper Large V3 Turbo', category: 'transcribe', contextWindow: null },
    { id: 'canopylabs/orpheus-v1-english', name: 'Orpheus English', category: 'tts', contextWindow: null },
    { id: 'canopylabs/orpheus-arabic-saudi', name: 'Orpheus Arabic', category: 'tts', contextWindow: null },
];

const RAW_OPENROUTER_MODELS = [
    { id: 'openrouter/auto', name: 'OpenRouter Auto', category: 'chat', contextWindow: 200000 },
    { id: 'anthropic/claude-sonnet-4', name: 'Claude Sonnet 4', category: 'chat', contextWindow: 200000 },
    { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', category: 'chat', contextWindow: 128000 },
    { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash', category: 'reasoning', contextWindow: 1000000 },
    { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (Free)', category: 'reasoning', contextWindow: 163840, isFree: true },
];

export const models = RAW_GROQ_MODELS.map(m => ({
    ...m,
    provider: 'groq',
    key: encodeModelKey('groq', m.id),
}));

export const openrouterFallbackModels = RAW_OPENROUTER_MODELS.map(m => ({
    ...m,
    provider: 'openrouter',
    key: encodeModelKey('openrouter', m.id),
}));

export function isDeprecatedModel(value = '') {
    const { provider, id } = decodeModelKey(value);
    return provider === 'groq' && DEPRECATED_MODELS.has(id.toLowerCase());
}

export function classifyModel(id = '', provider = 'groq') {
    const lower = id.toLowerCase();
    if (provider === 'groq') {
        if (lower.includes('whisper')) return 'transcribe';
        if (lower.includes('tts') || lower.includes('orpheus') || lower.includes('kokoro')) return 'tts';
    }
    if (lower.includes('guard') || lower.includes('safeguard')) return 'guard';
    if (lower.includes('compound')) return 'compound';
    if (
        lower.includes('qwen3') ||
        lower.includes('gpt-oss') ||
        lower.includes('deepseek-r1') ||
        lower.includes('qwq') ||
        /(^|\/)(o1|o3|o4)(-|$)/.test(lower) ||
        lower.includes('thinking')
    ) {
        return 'reasoning';
    }
    return 'chat';
}

export function isTranscribeModel(itemOrId) {
    if (!itemOrId) return false;
    if (typeof itemOrId === 'object') {
        return itemOrId.provider === 'groq' && classifyModel(itemOrId.id, 'groq') === 'transcribe';
    }
    const { provider, id } = decodeModelKey(itemOrId);
    return provider === 'groq' && classifyModel(id, 'groq') === 'transcribe';
}

export function isTtsModel(itemOrId) {
    if (!itemOrId) return false;
    if (typeof itemOrId === 'object') {
        return itemOrId.provider === 'groq' && classifyModel(itemOrId.id, 'groq') === 'tts';
    }
    const { provider, id } = decodeModelKey(itemOrId);
    return provider === 'groq' && classifyModel(id, 'groq') === 'tts';
}

export function isChatSelectable(itemOrId) {
    if (!itemOrId) return false;
    if (typeof itemOrId === 'object') {
        if (itemOrId.provider === 'openrouter') return true;
        if (isDeprecatedModel(itemOrId.id)) return false;
        const cat = classifyModel(itemOrId.id, itemOrId.provider || 'groq');
        return cat !== 'transcribe' && cat !== 'tts';
    }
    const { provider, id } = decodeModelKey(itemOrId);
    if (!id) return false;
    if (provider === 'openrouter') return true;
    if (isDeprecatedModel(id)) return false;
    const cat = classifyModel(id, provider);
    return cat !== 'transcribe' && cat !== 'tts';
}

export function isGuardModel(itemOrId) {
    if (!itemOrId) return false;
    if (typeof itemOrId === 'object') {
        return classifyModel(itemOrId.id, itemOrId.provider) === 'guard';
    }
    const { provider, id } = decodeModelKey(itemOrId);
    return classifyModel(id, provider) === 'guard';
}

export function formatModelDisplayName(id) {
    const raw = id ? id.split('/').pop() : '';
    return raw
        .replace(/:free$/i, ' (Free)')
        .replace(/-/g, ' ')
        .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function modelName(value, catalog = models) {
    if (!value) return '';
    const { provider, id } = decodeModelKey(value);
    const canonical = encodeModelKey(provider, id).toLowerCase();
    const match = catalog.find(
        m => (m.key && m.key.toLowerCase() === canonical) || m.id.toLowerCase() === id.toLowerCase()
    );
    return match?.name || formatModelDisplayName(id);
}

export function mergeModels(apiModels = [], provider = 'groq') {
    const fallbackList = provider === 'openrouter' ? openrouterFallbackModels : models;
    if (!Array.isArray(apiModels) || apiModels.length === 0) return fallbackList;

    const curatedById = new Map(fallbackList.map(m => [m.id.toLowerCase(), m]));
    const merged = [];
    const seen = new Set();

    for (const item of apiModels) {
        if (!item?.id || item.active === false) continue;
        const lowerId = item.id.toLowerCase();
        if (seen.has(lowerId)) continue;
        seen.add(lowerId);

        const curated = curatedById.get(lowerId);
        const isFree = provider === 'openrouter'
            ? lowerId.endsWith(':free') || (item.pricing && Number(item.pricing.prompt) === 0 && Number(item.pricing.completion) === 0)
            : false;

        merged.push({
            key: encodeModelKey(provider, item.id),
            id: item.id,
            provider,
            name: curated?.name || item.name || formatModelDisplayName(item.id),
            category: curated?.category || classifyModel(item.id, provider),
            contextWindow: item.context_window || item.context_length || curated?.contextWindow || null,
            isFree: isFree || Boolean(curated?.isFree),
            live: true,
        });
    }

    return merged.length > 0 ? merged : fallbackList;
}

export function buildCatalog({
    groqModels = null,
    openrouterModels = null,
    hasGroqKey = false,
    hasOpenRouterKey = false,
} = {}) {
    const list = [];
    if (hasGroqKey || !hasOpenRouterKey) {
        list.push(...(groqModels?.length ? groqModels : models));
    }
    if (hasOpenRouterKey) {
        list.push(...(openrouterModels?.length ? openrouterModels : openrouterFallbackModels));
    }
    return list;
}

export function resolveModelForMode(currentValue, mode, catalog = models) {
    const predicate = mode === 'transcription' || mode === 'transcribe'
        ? isTranscribeModel
        : mode === 'tts'
            ? isTtsModel
            : isChatSelectable;

    const matching = catalog.filter(m => predicate(m));
    if (matching.length === 0) {
        if (mode === 'transcription' || mode === 'transcribe') return DEFAULT_TRANSCRIBE_KEY;
        if (mode === 'tts') return DEFAULT_TTS_KEY;
        return currentValue || DEFAULT_CHAT_KEY;
    }

    if (currentValue) {
        const { provider, id } = decodeModelKey(currentValue);
        const canonical = encodeModelKey(provider, id);
        const exact = matching.find(m => m.key === canonical || m.id === currentValue);
        if (exact) return exact.key || exact.id;
    }

    const preferredKeys = mode === 'transcription' || mode === 'transcribe'
        ? [DEFAULT_TRANSCRIBE_KEY]
        : mode === 'tts'
            ? [DEFAULT_TTS_KEY]
            : [DEFAULT_CHAT_KEY, encodeModelKey('openrouter', DEFAULT_OPENROUTER_MODEL)];

    for (const pref of preferredKeys) {
        const hit = matching.find(m => (m.key || m.id) === pref);
        if (hit) return hit.key || hit.id;
    }

    const nonGuard = matching.find(m => !isGuardModel(m)) || matching[0];
    return nonGuard.key || nonGuard.id;
}

export function getTtsConfig(modelValue = DEFAULT_TTS_MODEL) {
    const { id } = decodeModelKey(modelValue);
    const lower = (id || '').toLowerCase();
    if (lower.includes('orpheus-arabic')) {
        return { voices: ORPHEUS_VOICES_AR, responseFormat: 'wav', maxChars: 200 };
    }
    if (lower.includes('orpheus')) {
        return { voices: ORPHEUS_VOICES_EN, responseFormat: 'wav', maxChars: 200 };
    }
    if (lower.includes('playai-tts-arabic')) {
        return { voices: PLAYAI_VOICES_AR, responseFormat: 'mp3', maxChars: 1000 };
    }
    return { voices: PLAYAI_VOICES_EN, responseFormat: 'mp3', maxChars: 1000 };
}

export function pickTitleModel(currentValue, catalog = models) {
    const { provider, id } = decodeModelKey(currentValue);
    if (provider === 'openrouter') {
        if (id) return encodeModelKey('openrouter', id);
        const anyOr = catalog.find(m => m.provider === 'openrouter');
        return anyOr?.key || encodeModelKey('openrouter', DEFAULT_OPENROUTER_MODEL);
    }

    if (currentValue && isChatSelectable(currentValue) && !isGuardModel(currentValue)) {
        return encodeModelKey('groq', id);
    }
    const fast = catalog.find(m => m.provider === 'groq' && m.id.toLowerCase() === DEFAULT_TITLE_MODEL);
    if (fast) return fast.key;
    const anyGroq = catalog.find(m => m.provider === 'groq' && isChatSelectable(m) && !isGuardModel(m));
    return anyGroq?.key || DEFAULT_CHAT_KEY;
}

export function parseTermsAcceptanceError(errorMessage = '', modelValue = '') {
    if (!/terms acceptance/i.test(errorMessage)) return null;
    const { id } = decodeModelKey(modelValue);
    const urlMatch = errorMessage.match(/https:\/\/console\.groq\.com\/[^\s"'`)]+/i);
    const url = urlMatch?.[0]
        || (id ? `https://console.groq.com/playground?model=${encodeURIComponent(id)}` : 'https://console.groq.com/playground');
    return {
        modelId: id,
        url,
        message: 'This model requires one-time terms acceptance in your Groq Console organization before use.',
    };
}

export const DEFAULT_CHAT_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_TITLE_MODEL = 'llama-3.1-8b-instant';
export const DEFAULT_TRANSCRIBE_MODEL = 'whisper-large-v3';
export const DEFAULT_TTS_MODEL = 'canopylabs/orpheus-v1-english';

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

export const models = [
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

export function isDeprecatedModel(id = '') {
    return DEPRECATED_MODELS.has(id.toLowerCase());
}

export function classifyModel(id = '') {
    const lower = id.toLowerCase();
    if (lower.includes('whisper')) return 'transcribe';
    if (lower.includes('tts') || lower.includes('orpheus') || lower.includes('kokoro')) return 'tts';
    if (lower.includes('guard') || lower.includes('safeguard')) return 'guard';
    if (lower.includes('compound')) return 'compound';
    if (lower.includes('qwen3') || lower.includes('gpt-oss') || lower.includes('deepseek-r1') || lower.includes('qwq')) return 'reasoning';
    return 'chat';
}

export function isTranscribeModel(id) {
    return Boolean(id) && classifyModel(id) === 'transcribe';
}

export function isTtsModel(id) {
    return Boolean(id) && classifyModel(id) === 'tts';
}

export function isChatSelectable(id) {
    if (!id || isDeprecatedModel(id)) return false;
    const cat = classifyModel(id);
    return cat !== 'transcribe' && cat !== 'tts';
}

export function isGuardModel(id) {
    return classifyModel(id) === 'guard';
}

export function formatModelDisplayName(id) {
    const raw = id ? id.split('/').pop() : '';
    return raw
        .replace(/-/g, ' ')
        .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function modelName(id, catalog = models) {
    if (!id) return '';
    const match = catalog.find(m => m.id.toLowerCase() === id.toLowerCase());
    return match?.name || formatModelDisplayName(id);
}

export function mergeModels(apiModels = []) {
    if (!Array.isArray(apiModels) || apiModels.length === 0) return models;

    const curatedById = new Map(models.map(m => [m.id.toLowerCase(), m]));
    const merged = [];
    const seen = new Set();

    for (const item of apiModels) {
        if (!item?.id || item.active === false) continue;
        const key = item.id.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const curated = curatedById.get(key);
        merged.push({
            id: item.id,
            name: curated?.name || formatModelDisplayName(item.id),
            category: curated?.category || classifyModel(item.id),
            contextWindow: item.context_window || curated?.contextWindow || null,
            live: true,
        });
    }

    return merged.length > 0 ? merged : models;
}

export function resolveModelForMode(currentId, mode, catalog = models) {
    const predicate = mode === 'transcription' || mode === 'transcribe'
        ? isTranscribeModel
        : mode === 'tts'
            ? isTtsModel
            : isChatSelectable;

    const preferredDefault = mode === 'transcription' || mode === 'transcribe'
        ? DEFAULT_TRANSCRIBE_MODEL
        : mode === 'tts'
            ? DEFAULT_TTS_MODEL
            : DEFAULT_CHAT_MODEL;

    const matching = catalog.filter(m => predicate(m.id));
    if (matching.length === 0) return currentId || preferredDefault;

    if (currentId && matching.some(m => m.id === currentId)) {
        return currentId;
    }

    const preferred = matching.find(m => m.id === preferredDefault)
        || matching.find(m => !isGuardModel(m.id))
        || matching[0];
    return preferred.id;
}

export function getTtsConfig(modelId = DEFAULT_TTS_MODEL) {
    const lower = (modelId || '').toLowerCase();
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

export function pickTitleModel(currentModel, catalog = models) {
    if (currentModel && isChatSelectable(currentModel) && !isGuardModel(currentModel)) {
        return currentModel;
    }
    const fast = catalog.find(m => m.id.toLowerCase() === DEFAULT_TITLE_MODEL);
    if (fast) return fast.id;
    const anyChat = catalog.find(m => isChatSelectable(m.id) && !isGuardModel(m.id));
    return anyChat?.id || DEFAULT_CHAT_MODEL;
}

export function parseTermsAcceptanceError(errorMessage = '', modelId = '') {
    if (!/terms acceptance/i.test(errorMessage)) return null;
    const urlMatch = errorMessage.match(/https:\/\/console\.groq\.com\/[^\s"'`)]+/i);
    const url = urlMatch?.[0]
        || (modelId ? `https://console.groq.com/playground?model=${encodeURIComponent(modelId)}` : 'https://console.groq.com/playground');
    return {
        modelId,
        url,
        message: 'This model requires one-time terms acceptance in your Groq Console organization before use.',
    };
}

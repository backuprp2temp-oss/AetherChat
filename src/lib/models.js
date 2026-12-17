export const DEFAULT_CHAT_MODEL = 'moonshotai/kimi-k2-instruct-0905';
export const DEFAULT_TITLE_MODEL = 'llama-3.1-8b-instant';
export const DEFAULT_TRANSCRIBE_MODEL = 'whisper-large-v3';
export const DEFAULT_TTS_MODEL = 'canopylabs/orpheus-v1-english';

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
    { id: 'qwen/qwen3-32b', name: 'Qwen 3 32B', category: 'reasoning', contextWindow: 131072 },
    { id: 'groq/compound', name: 'Groq Compound', category: 'compound', contextWindow: 131072 },
    { id: 'groq/compound-mini', name: 'Groq Compound Mini', category: 'compound', contextWindow: 131072 },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', category: 'chat', contextWindow: 131072 },
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', category: 'chat', contextWindow: 131072 },
    { id: 'meta-llama/llama-4-maverick-17b-128e-instruct', name: 'Llama 4 Maverick 17B', category: 'chat', contextWindow: 131072 },
    { id: 'meta-llama/llama-4-scout-17b-16e-instruct', name: 'Llama 4 Scout 17B', category: 'chat', contextWindow: 131072 },
    { id: 'meta-llama/llama-guard-4-12b', name: 'Llama Guard 4 12B', category: 'guard', contextWindow: 131072 },
    { id: 'moonshotai/kimi-k2-instruct-0905', name: 'Kimi K2 Instruct', category: 'chat', contextWindow: 262144 },
    { id: 'openai/gpt-oss-120b', name: 'GPT OSS 120B', category: 'reasoning', contextWindow: 131072 },
    { id: 'openai/gpt-oss-20b', name: 'GPT OSS 20B', category: 'reasoning', contextWindow: 131072 },
    { id: 'openai/gpt-oss-safeguard-20b', name: 'GPT OSS Safeguard 20B', category: 'guard', contextWindow: 131072 },
    { id: 'whisper-large-v3', name: 'Whisper Large V3', category: 'transcribe', contextWindow: null },
    { id: 'whisper-large-v3-turbo', name: 'Whisper Large V3 Turbo', category: 'transcribe', contextWindow: null },
    { id: 'canopylabs/orpheus-v1-english', name: 'Orpheus English', category: 'tts', contextWindow: null },
    { id: 'canopylabs/orpheus-arabic-saudi', name: 'Orpheus Arabic', category: 'tts', contextWindow: null },
    { id: 'playai-tts', name: 'PlayAI TTS (Legacy)', category: 'tts', contextWindow: null },
    { id: 'playai-tts-arabic', name: 'PlayAI TTS Arabic (Legacy)', category: 'tts', contextWindow: null },
];

export function classifyModel(id = '') {
    const lower = id.toLowerCase();
    if (lower.includes('whisper')) return 'transcribe';
    if (lower.includes('tts') || lower.includes('orpheus')) return 'tts';
    if (lower.includes('guard') || lower.includes('safeguard')) return 'guard';
    if (lower.includes('compound')) return 'compound';
    if (lower.includes('qwen3') || lower.includes('gpt-oss') || lower.includes('deepseek-r1')) return 'reasoning';
    return 'chat';
}

export function isTranscribeModel(id) {
    return classifyModel(id) === 'transcribe';
}

export function isTtsModel(id) {
    return classifyModel(id) === 'tts';
}

export function isChatSelectable(id) {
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
        if (!item?.id) continue;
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

    // Preserve curated audio models if a user key omits or filters them
    for (const fallback of models) {
        const key = fallback.id.toLowerCase();
        if (!seen.has(key) && (fallback.category === 'transcribe' || fallback.category === 'tts')) {
            merged.push({ ...fallback, live: false });
        }
    }

    return merged;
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

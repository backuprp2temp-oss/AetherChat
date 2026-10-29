export const models = [
    { id: 'qwen/qwen3-32b', name: 'Qwen 3 32B' },
    { id: 'groq/compound', name: 'Groq Compound' },
    { id: 'groq/compound-mini', name: 'Groq Compound Mini' },
    { id: 'Llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant' },
    { id: 'Llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile' },
    { id: 'meta-llama/llama-4-maverick-17b-128e-instruct', name: 'Llama 4 Maverick 17B' },
    { id: 'meta-llama/llama-4-scout-17b-16e-instruct', name: 'Llama 4 Scout 17B' },
    { id: 'meta-llama/llama-guard-4-12b', name: 'Llama Guard 4 12B' },
    { id: 'moonshotai/kimi-k2-instruct-0905', name: 'Kimi K2 Instruct' },
    { id: 'openai/gpt-oss-120b', name: 'GPT OSS 120B' },
    { id: 'openai/gpt-oss-20b', name: 'GPT OSS 20B' },
    { id: 'openai/gpt-oss-safeguard-20b', name: 'GPT OSS Safeguard 20B' },
    { id: 'whisper-large-v3', name: 'Whisper Large V3' },
    { id: 'whisper-large-v3-turbo', name: 'Whisper Large V3 Turbo' },
    { id: 'playai-tts', name: 'PlayAI TTS' },
    { id: 'playai-tts-arabic', name: 'PlayAI TTS Arabic' },
];

export function modelName(id) {
    return models.find(m => m.id === id)?.name || (id ? id.split('/').pop() : '');
}

export const PROVIDERS = {
    groq: {
        id: 'groq',
        label: 'Groq',
        baseUrl: 'https://api.groq.com/openai/v1',
        keyPlaceholder: 'gsk_...',
        supportsAudio: true,
    },
    openrouter: {
        id: 'openrouter',
        label: 'OpenRouter',
        baseUrl: 'https://openrouter.ai/api/v1',
        keyPlaceholder: 'sk-or-...',
        supportsAudio: false,
    },
};

function getProviderHeaders(provider, apiKey) {
    const headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
    };
    if (provider === 'openrouter') {
        if (typeof window !== 'undefined' && window.location?.origin) {
            headers['HTTP-Referer'] = window.location.origin;
        }
        headers['X-Title'] = 'AetherChat';
    }
    return headers;
}

async function readErrorMessage(response) {
    const text = await response.text().catch(() => '');
    if (!text) return `HTTP Error: ${response.status}`;
    try {
        const json = JSON.parse(text);
        return json?.error?.message || json?.message || `HTTP Error: ${response.status}`;
    } catch {
        return text;
    }
}

export async function fetchProviderModels(provider, apiKey) {
    const cfg = PROVIDERS[provider];
    if (!cfg) throw new Error(`Unknown provider: ${provider}`);

    const headers = {};
    if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
    }
    if (provider === 'openrouter' && typeof window !== 'undefined' && window.location?.origin) {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'AetherChat';
    }

    const response = await fetch(`${cfg.baseUrl}/models`, { headers });
    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }
    const data = await response.json();
    return Array.isArray(data?.data) ? data.data : [];
}

/**
 * Parses an OpenAI-compatible Server-Sent Events stream, calling `onDelta`
 * with `{ content, reasoning }` fragments as chunks arrive.
 */
export async function consumeSseStream(body, onDelta) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const processLine = (rawLine) => {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') return;

        let parsed;
        try {
            parsed = JSON.parse(payload);
        } catch {
            return;
        }

        const delta = parsed?.choices?.[0]?.delta;
        if (!delta) return;

        const content = delta.content || '';
        const reasoning = delta.reasoning || delta.reasoning_content || '';
        if (content || reasoning) {
            onDelta({ content, reasoning });
        }
    };

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            for (const line of lines) {
                processLine(line);
            }
        }
        if (buffer.trim()) {
            processLine(buffer);
        }
    } finally {
        reader.releaseLock();
    }
}

export async function streamChatCompletion({
    provider = 'groq',
    apiKey,
    model,
    messages,
    temperature = 0.7,
    signal,
    onDelta,
}) {
    const cfg = PROVIDERS[provider];
    if (!cfg) throw new Error(`Unknown provider: ${provider}`);
    if (!apiKey) throw new Error(`Missing API key for ${cfg.label}`);

    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: getProviderHeaders(provider, apiKey),
        body: JSON.stringify({
            model,
            messages,
            temperature,
            stream: true,
        }),
        signal,
    });

    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }
    if (!response.body) {
        throw new Error('Streaming response body unavailable');
    }

    await consumeSseStream(response.body, onDelta);
}

export async function createChatCompletion({
    provider = 'groq',
    apiKey,
    model,
    messages,
    temperature = 0.5,
    maxTokens = 20,
}) {
    const cfg = PROVIDERS[provider];
    if (!cfg) throw new Error(`Unknown provider: ${provider}`);
    if (!apiKey) throw new Error(`Missing API key for ${cfg.label}`);

    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: getProviderHeaders(provider, apiKey),
        body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
        }),
    });

    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }
    const data = await response.json();
    return data?.choices?.[0]?.message?.content || '';
}

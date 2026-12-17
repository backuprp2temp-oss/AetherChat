import { describe, it, expect } from 'vitest';
import {
    classifyModel,
    isChatSelectable,
    isDeprecatedModel,
    isGuardModel,
    mergeModels,
    buildCatalog,
    modelName,
    getTtsConfig,
    pickTitleModel,
    resolveModelForMode,
    parseTermsAcceptanceError,
    encodeModelKey,
    decodeModelKey,
    ORPHEUS_VOICES_EN,
    ORPHEUS_VOICES_AR,
    PLAYAI_VOICES_EN,
    PLAYAI_VOICES_AR,
    DEFAULT_CHAT_MODEL,
    DEFAULT_TITLE_MODEL,
} from '../models';

describe('models helpers', () => {
    it('encodes and decodes provider-scoped keys with legacy backwards compatibility', () => {
        expect(encodeModelKey('openrouter', 'anthropic/claude-sonnet-4')).toBe('openrouter::anthropic/claude-sonnet-4');
        expect(decodeModelKey('openrouter::anthropic/claude-sonnet-4')).toEqual({
            provider: 'openrouter',
            id: 'anthropic/claude-sonnet-4',
        });
        expect(decodeModelKey('openai/gpt-oss-120b')).toEqual({
            provider: 'groq',
            id: 'openai/gpt-oss-120b',
        });
    });

    it('uses an active production model as default and flags deprecated models', () => {
        expect(isDeprecatedModel(DEFAULT_CHAT_MODEL)).toBe(false);
        expect(isDeprecatedModel('moonshotai/kimi-k2-instruct-0905')).toBe(true);
        expect(isChatSelectable('moonshotai/kimi-k2-instruct-0905')).toBe(false);
        expect(isChatSelectable('openrouter::openai/gpt-4o-mini')).toBe(true);
    });

    it('classifies model categories accurately', () => {
        expect(classifyModel('whisper-large-v3', 'groq')).toBe('transcribe');
        expect(classifyModel('canopylabs/orpheus-v1-english', 'groq')).toBe('tts');
        expect(classifyModel('openai/gpt-4o-audio-preview', 'openrouter')).toBe('chat');
        expect(classifyModel('meta-llama/llama-guard-4-12b', 'groq')).toBe('guard');
        expect(classifyModel('qwen/qwen3.8-27b', 'groq')).toBe('reasoning');
        expect(classifyModel('deepseek/deepseek-r1', 'openrouter')).toBe('reasoning');
        expect(classifyModel('llama-3.3-70b-versatile', 'groq')).toBe('chat');
    });

    it('avoids guard and audio models when picking title model and respects provider', () => {
        expect(pickTitleModel('groq::meta-llama/llama-guard-4-12b')).toBe(`groq::${DEFAULT_TITLE_MODEL}`);
        expect(pickTitleModel('groq::whisper-large-v3')).toBe(`groq::${DEFAULT_TITLE_MODEL}`);
        expect(pickTitleModel('groq::llama-3.3-70b-versatile')).toBe('groq::llama-3.3-70b-versatile');
        expect(pickTitleModel('openrouter::anthropic/claude-sonnet-4')).toBe('openrouter::anthropic/claude-sonnet-4');
    });

    it('merges live API models for Groq and OpenRouter and detects free OpenRouter models', () => {
        const groqMerged = mergeModels([
            { id: 'llama-3.3-70b-versatile', context_window: 131072, active: true },
            { id: 'whisper-large-v3-turbo', active: true },
            { id: 'deprecated/inactive-model', active: false },
        ], 'groq');

        expect(groqMerged.some(m => m.id === 'deprecated/inactive-model')).toBe(false);
        expect(groqMerged.some(m => m.key === 'groq::whisper-large-v3-turbo')).toBe(true);

        const orMerged = mergeModels([
            { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash', context_length: 1000000, pricing: { prompt: '0.0001', completion: '0.0004' } },
            { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (free)', pricing: { prompt: '0', completion: '0' } },
        ], 'openrouter');

        const freeModel = orMerged.find(m => m.id === 'deepseek/deepseek-r1:free');
        expect(freeModel?.isFree).toBe(true);
        expect(freeModel?.provider).toBe('openrouter');
        expect(freeModel?.key).toBe('openrouter::deepseek/deepseek-r1:free');
    });

    it('builds multi-provider catalog and reconciles selected models per view', () => {
        const groqLive = mergeModels([
            { id: 'llama-3.3-70b-versatile', active: true },
            { id: 'whisper-large-v3-turbo', active: true },
            { id: 'canopylabs/orpheus-arabic-saudi', active: true },
        ], 'groq');
        const orLive = mergeModels([
            { id: 'anthropic/claude-sonnet-4', name: 'Claude Sonnet 4' },
        ], 'openrouter');

        const bothCatalog = buildCatalog({
            groqModels: groqLive,
            openrouterModels: orLive,
            hasGroqKey: true,
            hasOpenRouterKey: true,
        });

        expect(resolveModelForMode('moonshotai/kimi-k2-instruct-0905', 'chat', bothCatalog)).toBe('groq::llama-3.3-70b-versatile');
        expect(resolveModelForMode('openrouter::anthropic/claude-sonnet-4', 'chat', bothCatalog)).toBe('openrouter::anthropic/claude-sonnet-4');
        expect(resolveModelForMode('whisper-large-v3', 'transcription', bothCatalog)).toBe('groq::whisper-large-v3-turbo');
        expect(resolveModelForMode('canopylabs/orpheus-v1-english', 'tts', bothCatalog)).toBe('groq::canopylabs/orpheus-arabic-saudi');

        const orOnlyCatalog = buildCatalog({
            openrouterModels: orLive,
            hasGroqKey: false,
            hasOpenRouterKey: true,
        });
        expect(resolveModelForMode('groq::llama-3.3-70b-versatile', 'chat', orOnlyCatalog)).toBe('openrouter::anthropic/claude-sonnet-4');
        expect(modelName('openrouter::anthropic/claude-sonnet-4', orOnlyCatalog)).toBe('Claude Sonnet 4');
    });

    it('returns matching TTS voices, format, and char limit per model', () => {
        expect(getTtsConfig('groq::canopylabs/orpheus-v1-english')).toEqual({
            voices: ORPHEUS_VOICES_EN,
            responseFormat: 'wav',
            maxChars: 200,
        });
        expect(getTtsConfig('canopylabs/orpheus-arabic-saudi')).toEqual({
            voices: ORPHEUS_VOICES_AR,
            responseFormat: 'wav',
            maxChars: 200,
        });
        expect(getTtsConfig('playai-tts')).toEqual({
            voices: PLAYAI_VOICES_EN,
            responseFormat: 'mp3',
            maxChars: 1000,
        });
        expect(getTtsConfig('playai-tts-arabic')).toEqual({
            voices: PLAYAI_VOICES_AR,
            responseFormat: 'mp3',
            maxChars: 1000,
        });
        expect(isGuardModel('groq::meta-llama/llama-guard-4-12b')).toBe(true);
    });

    it('extracts Groq terms-acceptance URL from error messages', () => {
        const msg = 'The model `canopylabs/orpheus-v1-english` requires terms acceptance. Please have the org admin accept the terms at https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english';
        const parsed = parseTermsAcceptanceError(msg, 'groq::canopylabs/orpheus-v1-english');
        expect(parsed?.url).toBe('https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english');
        expect(parsed?.modelId).toBe('canopylabs/orpheus-v1-english');
        expect(parseTermsAcceptanceError('Rate limit reached', 'groq::openai/gpt-oss-120b')).toBeNull();
    });
});

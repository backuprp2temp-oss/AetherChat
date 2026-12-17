import { describe, it, expect } from 'vitest';
import {
    classifyModel,
    isChatSelectable,
    isDeprecatedModel,
    isGuardModel,
    mergeModels,
    modelName,
    getTtsConfig,
    pickTitleModel,
    resolveModelForMode,
    parseTermsAcceptanceError,
    ORPHEUS_VOICES_EN,
    ORPHEUS_VOICES_AR,
    PLAYAI_VOICES_EN,
    PLAYAI_VOICES_AR,
    DEFAULT_CHAT_MODEL,
    DEFAULT_TITLE_MODEL,
} from '../models';

describe('models helpers', () => {
    it('uses an active production model as default and flags deprecated models', () => {
        expect(isDeprecatedModel(DEFAULT_CHAT_MODEL)).toBe(false);
        expect(isDeprecatedModel('moonshotai/kimi-k2-instruct-0905')).toBe(true);
        expect(isChatSelectable('moonshotai/kimi-k2-instruct-0905')).toBe(false);
    });

    it('classifies model categories accurately', () => {
        expect(classifyModel('whisper-large-v3')).toBe('transcribe');
        expect(classifyModel('canopylabs/orpheus-v1-english')).toBe('tts');
        expect(classifyModel('playai-tts')).toBe('tts');
        expect(classifyModel('meta-llama/llama-guard-4-12b')).toBe('guard');
        expect(classifyModel('openai/gpt-oss-safeguard-20b')).toBe('guard');
        expect(classifyModel('qwen/qwen3.8-27b')).toBe('reasoning');
        expect(classifyModel('openai/gpt-oss-120b')).toBe('reasoning');
        expect(classifyModel('llama-3.3-70b-versatile')).toBe('chat');
    });

    it('filters chat-selectable models properly', () => {
        expect(isChatSelectable('openai/gpt-oss-120b')).toBe(true);
        expect(isChatSelectable('whisper-large-v3-turbo')).toBe(false);
        expect(isChatSelectable('canopylabs/orpheus-arabic-saudi')).toBe(false);
        expect(isGuardModel('meta-llama/llama-guard-4-12b')).toBe(true);
    });

    it('avoids guard and audio models when picking title model', () => {
        expect(pickTitleModel('meta-llama/llama-guard-4-12b')).toBe(DEFAULT_TITLE_MODEL);
        expect(pickTitleModel('whisper-large-v3')).toBe(DEFAULT_TITLE_MODEL);
        expect(pickTitleModel('llama-3.3-70b-versatile')).toBe('llama-3.3-70b-versatile');
    });

    it('merges live API models across all modes and drops inactive entries', () => {
        const merged = mergeModels([
            { id: 'llama-3.3-70b-versatile', context_window: 131072, active: true },
            { id: 'acme/brand-new-model-8b', context_window: 32768, active: true },
            { id: 'whisper-large-v3-turbo', active: true },
            { id: 'canopylabs/orpheus-v1-english', active: true },
            { id: 'deprecated/inactive-model', active: false },
        ]);

        const curated = merged.find(m => m.id === 'llama-3.3-70b-versatile');
        expect(curated?.name).toBe('Llama 3.3 70B Versatile');
        expect(curated?.live).toBe(true);

        const custom = merged.find(m => m.id === 'acme/brand-new-model-8b');
        expect(custom?.name).toBe('Brand New Model 8b');
        expect(custom?.category).toBe('chat');

        expect(merged.some(m => m.id === 'deprecated/inactive-model')).toBe(false);
        expect(merged.some(m => m.id === 'whisper-large-v3')).toBe(false);
        expect(merged.some(m => m.id === 'whisper-large-v3-turbo')).toBe(true);
        expect(merged.some(m => m.id === 'canopylabs/orpheus-v1-english')).toBe(true);
        expect(modelName('llama-3.3-70b-versatile', merged)).toBe('Llama 3.3 70B Versatile');
    });

    it('reconciles selected models per view against live catalog', () => {
        const liveCatalog = mergeModels([
            { id: 'llama-3.3-70b-versatile', active: true },
            { id: 'whisper-large-v3-turbo', active: true },
            { id: 'canopylabs/orpheus-arabic-saudi', active: true },
        ]);

        expect(resolveModelForMode('moonshotai/kimi-k2-instruct-0905', 'chat', liveCatalog)).toBe('llama-3.3-70b-versatile');
        expect(resolveModelForMode('whisper-large-v3', 'transcription', liveCatalog)).toBe('whisper-large-v3-turbo');
        expect(resolveModelForMode('canopylabs/orpheus-v1-english', 'tts', liveCatalog)).toBe('canopylabs/orpheus-arabic-saudi');
    });

    it('returns matching TTS voices, format, and char limit per model', () => {
        expect(getTtsConfig('canopylabs/orpheus-v1-english')).toEqual({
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
    });

    it('extracts Groq terms-acceptance URL from error messages', () => {
        const msg = 'The model `canopylabs/orpheus-v1-english` requires terms acceptance. Please have the org admin accept the terms at https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english';
        const parsed = parseTermsAcceptanceError(msg, 'canopylabs/orpheus-v1-english');
        expect(parsed?.url).toBe('https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english');
        expect(parseTermsAcceptanceError('Rate limit reached', 'openai/gpt-oss-120b')).toBeNull();
    });
});

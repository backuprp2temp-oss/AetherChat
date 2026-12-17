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

    it('merges live API models with curated display names and preserves audio fallbacks', () => {
        const merged = mergeModels([
            { id: 'llama-3.3-70b-versatile', context_window: 131072 },
            { id: 'acme/brand-new-model-8b', context_window: 32768 },
        ]);

        const curated = merged.find(m => m.id === 'llama-3.3-70b-versatile');
        expect(curated?.name).toBe('Llama 3.3 70B Versatile');
        expect(curated?.live).toBe(true);

        const custom = merged.find(m => m.id === 'acme/brand-new-model-8b');
        expect(custom?.name).toBe('Brand New Model 8b');
        expect(custom?.category).toBe('chat');

        expect(merged.some(m => m.id === 'whisper-large-v3')).toBe(true);
        expect(modelName('llama-3.3-70b-versatile', merged)).toBe('Llama 3.3 70B Versatile');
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
});

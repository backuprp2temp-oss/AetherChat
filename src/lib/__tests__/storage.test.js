import { describe, it, expect, beforeEach } from 'vitest';
import {
    readJsonStorage,
    parseThinkBlocks,
    selectContextMessages,
    formatChatExport,
    slugifyFilename,
    buildWorkspaceBackup,
    parseWorkspaceBackup,
} from '../storage';

describe('storage helpers', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('recovers gracefully from malformed JSON in localStorage', () => {
        localStorage.setItem('chat_sessions', '{broken json');
        expect(readJsonStorage('chat_sessions', [])).toEqual([]);
    });

    it('parses closed and streaming <think> blocks', () => {
        expect(parseThinkBlocks('<think>step 1\nstep 2</think>\nFinal answer.')).toEqual({
            thinkContent: 'step 1\nstep 2',
            answerContent: 'Final answer.',
            isThinking: false,
        });

        expect(parseThinkBlocks('<think>still reasoning...')).toEqual({
            thinkContent: 'still reasoning...',
            answerContent: '',
            isThinking: true,
        });

        expect(parseThinkBlocks('Plain answer')).toEqual({
            thinkContent: '',
            answerContent: 'Plain answer',
            isThinking: false,
        });
    });

    it('selects context messages within message count and character budget', () => {
        const msgs = [
            { role: 'user', content: 'a'.repeat(100) },
            { role: 'assistant', content: 'b'.repeat(100) },
            { role: 'user', content: 'c'.repeat(100) },
        ];

        const byCount = selectContextMessages(msgs, { maxMessages: 2, maxChars: 10000 });
        expect(byCount.included).toHaveLength(2);
        expect(byCount.trimmedCount).toBe(1);

        const byChars = selectContextMessages(msgs, { maxMessages: 10, maxChars: 210 });
        expect(byChars.included).toHaveLength(2);
        expect(byChars.trimmedCount).toBe(1);
    });

    it('formats chat exports in md, txt, and json and slugifies filenames', () => {
        const session = {
            id: 's1',
            title: 'React Hook Tips!',
            timestamp: 1700000000000,
            messages: [
                { role: 'user', content: 'Hi' },
                { role: 'assistant', content: 'Hello!' },
            ],
        };

        expect(slugifyFilename(session.title)).toBe('react-hook-tips');
        expect(formatChatExport(session, 'md')).toContain('# React Hook Tips!');
        expect(formatChatExport(session, 'txt')).toContain('USER:\nHi');
        const parsed = JSON.parse(formatChatExport(session, 'json'));
        expect(parsed.session.messages).toHaveLength(2);
    });

    it('builds and parses workspace backups without leaking API keys', () => {
        const json = buildWorkspaceBackup({
            sessions: [{ id: '1', title: 'Test', timestamp: 123, messages: [{ role: 'user', content: 'hi' }] }],
            systemPrompt: 'Be concise.',
            theme: 'dark',
            currentModel: 'llama-3.3-70b-versatile',
            contextLimit: 20,
            temperature: 0.5,
        });

        expect(json).not.toContain('gsk_');
        const restored = parseWorkspaceBackup(json);
        expect(restored.sessions).toHaveLength(1);
        expect(restored.settings.theme).toBe('dark');
        expect(restored.settings.temperature).toBe(0.5);
    });
});

import { describe, it, expect } from 'vitest';
import { consumeSseStream } from '../aiClient';

function makeStream(chunks) {
    const encoder = new TextEncoder();
    return new ReadableStream({
        start(controller) {
            for (const c of chunks) {
                controller.enqueue(encoder.encode(c));
            }
            controller.close();
        },
    });
}

describe('aiClient SSE parsing', () => {
    it('parses split SSE chunks including content, reasoning, and reasoning_content', async () => {
        const body = makeStream([
            'data: {"choices":[{"delta":{"reasoning":"step 1"}}]}\n\n',
            'data: {"choices":[{"delta":{"reasoning_conte',
            'nt":" step 2"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"world"}}]}\n\ndata: [DONE]\n\n',
        ]);

        let content = '';
        let reasoning = '';
        await consumeSseStream(body, ({ content: c, reasoning: r }) => {
            content += c;
            reasoning += r;
        });

        expect(reasoning).toBe('step 1 step 2');
        expect(content).toBe('Hello world');
    });
});

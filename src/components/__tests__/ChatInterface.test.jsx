import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatInterface } from '../ChatInterface';

describe('ChatInterface', () => {
    it('renders starter cards when empty and fills input on click', () => {
        const setInput = vi.fn();
        render(
            <ChatInterface
                session={{ id: '1', title: 'New Chat', messages: [] }}
                messages={[]}
                isLoading={false}
                input=""
                setInput={setInput}
                onSend={vi.fn()}
                onStop={vi.fn()}
                onRegenerate={vi.fn()}
                onEdit={vi.fn()}
                apiKey="gsk_test"
            />
        );

        expect(screen.getByText('Where should we begin?')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Draft an email'));
        expect(setInput).toHaveBeenCalledWith(expect.stringContaining('Draft a professional email'));
    });

    it('renders GFM tables and collapsible reasoning blocks', () => {
        const messages = [
            { role: 'user', content: 'Compare options' },
            {
                role: 'assistant',
                content: '<think>Evaluating tradeoffs</think>\n| Option | Speed |\n| --- | --- |\n| Fast | High |',
            },
        ];

        render(
            <ChatInterface
                session={{ id: '1', title: 'Compare', messages }}
                messages={messages}
                isLoading={false}
                input=""
                setInput={vi.fn()}
                onSend={vi.fn()}
                onStop={vi.fn()}
                onRegenerate={vi.fn()}
                onEdit={vi.fn()}
                apiKey="gsk_test"
            />
        );

        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByText('Fast')).toBeInTheDocument();

        const toggle = screen.getByRole('button', { name: /Reasoning/i });
        expect(screen.queryByText('Evaluating tradeoffs')).not.toBeInTheDocument();
        fireEvent.click(toggle);
        expect(screen.getByText('Evaluating tradeoffs')).toBeInTheDocument();
    });

    it('shows Stop generating button while streaming and calls onStop', () => {
        const onStop = vi.fn();
        render(
            <ChatInterface
                session={{ id: '1', title: 'Streaming', messages: [{ role: 'user', content: 'Hello' }] }}
                messages={[{ role: 'user', content: 'Hello' }]}
                isLoading={true}
                input=""
                setInput={vi.fn()}
                onSend={vi.fn()}
                onStop={onStop}
                onRegenerate={vi.fn()}
                onEdit={vi.fn()}
                apiKey="gsk_test"
            />
        );

        const stopBtn = screen.getByRole('button', { name: 'Stop generating' });
        fireEvent.click(stopBtn);
        expect(onStop).toHaveBeenCalledTimes(1);
    });
});

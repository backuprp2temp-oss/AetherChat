import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ModelSelector } from '../ModelSelector';
import { buildCatalog, openrouterFallbackModels, models as groqModels } from '../../lib/models';

describe('ModelSelector', () => {
    it.each(['chat', 'transcribe', 'tts'])('exposes live refresh button in %s mode', (mode) => {
        const onRefreshModels = vi.fn();
        render(
            <ModelSelector
                currentModel={
                    mode === 'transcribe'
                        ? 'groq::whisper-large-v3'
                        : mode === 'tts'
                            ? 'groq::canopylabs/orpheus-v1-english'
                            : 'groq::openai/gpt-oss-120b'
                }
                onSelectModel={vi.fn()}
                isOpen={true}
                setIsOpen={vi.fn()}
                mode={mode}
                onRefreshModels={onRefreshModels}
            />
        );

        const refreshBtn = screen.getByRole('button', { name: 'Refresh live models' });
        fireEvent.click(refreshBtn);
        expect(onRefreshModels).toHaveBeenCalledTimes(1);
    });

    it('renders provider filter tabs when both Groq and OpenRouter models are present', () => {
        const catalog = buildCatalog({
            groqModels,
            openrouterModels: openrouterFallbackModels,
            hasGroqKey: true,
            hasOpenRouterKey: true,
        });

        render(
            <ModelSelector
                currentModel="groq::openai/gpt-oss-120b"
                onSelectModel={vi.fn()}
                isOpen={true}
                setIsOpen={vi.fn()}
                mode="chat"
                availableModels={catalog}
                onRefreshModels={vi.fn()}
            />
        );

        expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Groq' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'OpenRouter' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'OpenRouter' }));
        expect(screen.getByText('Claude Sonnet 4')).toBeInTheDocument();
        expect(screen.queryByText('Llama 3.3 70B Versatile')).not.toBeInTheDocument();
    });
});

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ModelSelector } from '../ModelSelector';

describe('ModelSelector', () => {
    it.each(['chat', 'transcribe', 'tts'])('exposes live refresh button in %s mode', (mode) => {
        const onRefreshModels = vi.fn();
        render(
            <ModelSelector
                currentModel={mode === 'transcribe' ? 'whisper-large-v3' : mode === 'tts' ? 'canopylabs/orpheus-v1-english' : 'openai/gpt-oss-120b'}
                onSelectModel={vi.fn()}
                isOpen={true}
                setIsOpen={vi.fn()}
                mode={mode}
                onRefreshModels={onRefreshModels}
            />
        );

        const refreshBtn = screen.getByRole('button', { name: 'Refresh live models from Groq' });
        fireEvent.click(refreshBtn);
        expect(onRefreshModels).toHaveBeenCalledTimes(1);
    });
});

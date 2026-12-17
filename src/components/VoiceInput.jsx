import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import Groq from 'groq-sdk';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { decodeModelKey } from '../lib/models';

export function VoiceInput({ apiKey, model = 'whisper-large-v3', onTranscribe, onMissingApiKey, disabled }) {
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);

    // Ensure microphone tracks are released if the component unmounts mid-recording
    useEffect(() => {
        return () => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                mediaRecorderRef.current.stop();
            }
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
        };
    }, []);

    const handleTranscribe = async (audioBlob) => {
        if (!apiKey) {
            toast.error('Please set your Groq API key first.');
            onMissingApiKey?.();
            return;
        }

        setIsTranscribing(true);
        try {
            const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });
            const file = new File([audioBlob], 'audio.webm', { type: 'audio/webm' });

            const { id: whisperModelId } = decodeModelKey(model);
            const transcription = await groq.audio.transcriptions.create({
                file,
                model: whisperModelId || 'whisper-large-v3',
            });

            if (transcription?.text) {
                onTranscribe(transcription.text);
            } else {
                toast.info('No speech detected.');
            }
        } catch (error) {
            console.error('Error transcribing audio:', error);
            toast.error(`Error transcribing audio: ${error.message}`);
        } finally {
            setIsTranscribing(false);
        }
    };

    const startRecording = async () => {
        if (!apiKey) {
            toast.error('Please set your Groq API key first.');
            onMissingApiKey?.();
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            const chunks = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'audio/webm' });
                stream.getTracks().forEach(track => track.stop());
                streamRef.current = null;
                if (blob.size > 0) {
                    await handleTranscribe(blob);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (error) {
            console.error('Error accessing microphone:', error);
            toast.error('Could not access microphone. Please check browser permissions.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    return (
        <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={disabled || isTranscribing}
            className={cn(
                'mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full transition-colors duration-150',
                isRecording
                    ? 'bg-danger-soft text-danger'
                    : 'text-faint hover:bg-teal-soft hover:text-teal',
                disabled && 'cursor-not-allowed opacity-50'
            )}
            title={isRecording ? 'Stop recording' : 'Start voice input'}
            aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
        >
            {isTranscribing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
            ) : isRecording ? (
                <Square className="h-5 w-5 fill-current" />
            ) : (
                <Mic className="h-5 w-5" />
            )}
        </button>
    );
}

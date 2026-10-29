import React, { useState, useRef, useEffect } from 'react';
import { Upload, Mic, Square, FileAudio, Copy, Trash2, Loader2, Check, Download, History } from 'lucide-react';
import { cn } from '../lib/utils';
import Groq from 'groq-sdk';
import { motion, AnimatePresence } from 'framer-motion';
import { AudioVisualizer } from './AudioVisualizer';
import { modelName } from '../lib/models';
import { toast } from 'sonner';
import { saveTranscription, getAllTranscriptions, deleteTranscription } from '../lib/transcriptionStorage';

export function TranscriptionInterface({ apiKey, model }) {
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState(null);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [audioFile, setAudioFile] = useState(null);
    const [copied, setCopied] = useState(false);
    const [stream, setStream] = useState(null);
    const [history, setHistory] = useState([]);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    // Load history on mount
    useEffect(() => {
        const loadHistory = async () => {
            try {
                const savedTranscriptions = await getAllTranscriptions();
                setHistory(savedTranscriptions);
            } catch (error) {
                console.error('Failed to load history:', error);
                toast.error('Failed to load history');
            }
        };
        loadHistory();
    }, []);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file) => {
        if (file.type.startsWith('audio/') || file.type.startsWith('video/')) {
            setAudioFile(file);
            setTranscription(null);
        } else {
            toast.error('Please upload an audio or video file.');
        }
    };

    const startRecording = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            setStream(mediaStream);
            mediaRecorderRef.current = new MediaRecorder(mediaStream);
            chunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                const file = new File([blob], 'recording.webm', { type: 'audio/webm' });
                setAudioFile(file);
                mediaStream.getTracks().forEach(track => track.stop());
                setStream(null);
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (error) {
            console.error('Error accessing microphone:', error);
            toast.error('Could not access microphone. Please check permissions.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const handleTranscribe = async () => {
        if (!audioFile || !apiKey) {
            if (!apiKey) toast.error('API Key is required');
            return;
        }

        setIsTranscribing(true);
        try {
            const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });

            const response = await groq.audio.transcriptions.create({
                file: audioFile,
                model: model || 'whisper-large-v3',
                response_format: 'verbose_json',
                language: 'en',
                temperature: 0.0,
            });

            setTranscription(response);

            // Save to history
            const newHistoryItem = {
                id: Date.now(),
                text: response.text,
                segments: response.segments,
                fileName: audioFile.name,
                timestamp: new Date(),
                model: model || 'whisper-large-v3',
                duration: response.duration
            };

            await saveTranscription(newHistoryItem);
            setHistory(prev => [newHistoryItem, ...prev]);
            toast.success('Transcription complete and saved');

        } catch (error) {
            console.error('Error transcribing audio:', error);
            toast.error(`Error: ${error.message}`);
        } finally {
            setIsTranscribing(false);
        }
    };

    const copyToClipboard = () => {
        if (!transcription) return;
        const text = transcription.text || '';
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Copied to clipboard');
    };

    const handleDownloadTranscript = () => {
        if (!transcription) return;
        const text = transcription.text || '';
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcript-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Transcript downloaded');
    };

    const clearAll = () => {
        setAudioFile(null);
        setTranscription(null);
    };

    const handleDeleteHistory = async (e, id) => {
        e.stopPropagation();
        try {
            await deleteTranscription(id);
            setHistory(prev => prev.filter(item => item.id !== id));
            if (transcription?.id === id) {
                setTranscription(null);
            }
            toast.success('Deleted from history');
        } catch (error) {
            console.error('Failed to delete history item:', error);
            toast.error('Failed to delete item');
        }
    };

    const loadFromHistory = (item) => {
        setTranscription({
            text: item.text,
            segments: item.segments,
            duration: item.duration
        });
        setAudioFile({ name: item.fileName, size: 0 }); // Mock file object for display
    };

    const formatTime = (seconds) => {
        if (!seconds) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="h-full overflow-y-auto">
            <div className="mx-auto flex h-full max-w-6xl flex-col gap-6 p-4 lg:p-8">
                {/* Page header */}
                <div className="flex shrink-0 items-start justify-between gap-4">
                    <div>
                        <h1 className="text-[22px] font-bold tracking-tight text-ink">Transcription</h1>
                        <p className="mt-0.5 text-sm text-muted">
                            Upload audio or record directly — transcribed with {modelName(model || 'whisper-large-v3')}.
                        </p>
                    </div>
                    <div className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted md:flex">
                        <History className="h-3.5 w-3.5" />
                        {history.length} saved
                    </div>
                </div>

                <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-12">
                    {/* Left column: input & history */}
                    <div className="flex min-h-0 flex-col gap-5 lg:col-span-5">
                        <div
                            className={cn(
                                "relative flex min-h-[220px] flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-8 transition-colors duration-150",
                                dragActive ? "border-teal bg-teal-soft/60" : "border-borderstrong bg-surface hover:bg-surface2/60",
                                audioFile && !isRecording && "border-teal/60 bg-teal-soft/40"
                            )}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                        >
                            <input
                                type="file"
                                id="file-upload"
                                className="hidden"
                                accept="audio/*,video/*"
                                onChange={handleChange}
                            />

                            <AnimatePresence mode="wait">
                                {isRecording ? (
                                    <motion.div
                                        key="recording"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className="flex w-full flex-col items-center justify-center gap-4"
                                    >
                                        <div className="h-24 w-full overflow-hidden rounded-xl bg-surface2">
                                            <AudioVisualizer stream={stream} />
                                        </div>
                                        <p className="flex items-center gap-2 text-sm font-semibold text-danger">
                                            <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
                                            Recording…
                                        </p>
                                    </motion.div>
                                ) : audioFile ? (
                                    <motion.div
                                        key="file"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className="flex flex-col items-center gap-3 text-center"
                                    >
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-soft text-teal">
                                            <FileAudio className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="max-w-[240px] truncate font-semibold text-ink">{audioFile.name}</p>
                                            {audioFile.size > 0 && (
                                                <p className="text-sm text-muted">{(audioFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => setAudioFile(null)}
                                            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Remove file
                                        </button>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="empty"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className="flex flex-col items-center gap-3 text-center"
                                    >
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2 text-faint">
                                            <Upload className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-ink">Drag & drop audio</p>
                                            <p className="text-sm text-muted">
                                                or <label htmlFor="file-upload" className="cursor-pointer font-semibold text-teal hover:underline">browse files</label>
                                            </p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                            <div className="h-px flex-1 bg-border" />
                            <span className="text-xs font-semibold text-faint">or</span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="flex shrink-0 flex-col gap-3">
                            <button
                                onClick={isRecording ? stopRecording : startRecording}
                                className={cn(
                                    "flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors duration-150",
                                    isRecording
                                        ? "border-danger/40 bg-danger-soft text-danger hover:bg-danger-soft/70"
                                        : "border-border bg-surface text-ink hover:bg-surface2"
                                )}
                            >
                                {isRecording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
                                {isRecording ? 'Stop recording' : 'Record audio'}
                            </button>

                            <button
                                onClick={handleTranscribe}
                                disabled={!audioFile || isTranscribing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:cursor-not-allowed disabled:bg-surface2 disabled:text-faint"
                            >
                                {isTranscribing ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Transcribing…
                                    </>
                                ) : (
                                    <>
                                        <FileAudio className="h-4 w-4" />
                                        Transcribe audio
                                    </>
                                )}
                            </button>
                        </div>

                        {/* History */}
                        <div className="flex min-h-[220px] flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
                            <div className="shrink-0 border-b border-border px-4 py-3">
                                <h3 className="text-sm font-semibold text-ink">Recent transcriptions</h3>
                            </div>
                            <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
                                {history.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center gap-2 py-10 text-faint">
                                        <History className="h-5 w-5" />
                                        <p className="text-sm">Nothing saved yet</p>
                                    </div>
                                ) : (
                                    history.map((item) => (
                                        <div
                                            key={item.id}
                                            onClick={() => loadFromHistory(item)}
                                            className="group flex cursor-pointer items-center gap-3 rounded-xl p-2.5 transition-colors duration-150 hover:bg-surface2"
                                        >
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-faint transition-colors group-hover:bg-teal-soft group-hover:text-teal">
                                                <FileAudio className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="truncate text-sm font-medium text-ink">{item.fileName}</span>
                                                    <span className="shrink-0 text-xs text-faint">
                                                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p className="truncate text-xs text-muted">{item.text}</p>
                                            </div>
                                            <button
                                                onClick={(e) => handleDeleteHistory(e, item.id)}
                                                className="rounded-lg p-1.5 text-faint opacity-0 transition-all duration-150 hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                                                title="Delete"
                                                aria-label="Delete transcription"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right column: output */}
                    <div className="flex min-h-[420px] flex-col rounded-2xl border border-border bg-surface p-5 lg:col-span-7">
                        <div className="mb-3 flex shrink-0 items-center justify-between">
                            <h3 className="text-sm font-semibold text-ink">Transcript</h3>
                            {transcription && (
                                <div className="flex gap-1">
                                    <button
                                        onClick={handleDownloadTranscript}
                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Download transcript"
                                        aria-label="Download transcript"
                                    >
                                        <Download className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={copyToClipboard}
                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Copy to clipboard"
                                        aria-label="Copy to clipboard"
                                    >
                                        {copied ? <Check className="h-4 w-4 text-teal" /> : <Copy className="h-4 w-4" />}
                                    </button>
                                    <button
                                        onClick={clearAll}
                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Clear output"
                                        aria-label="Clear output"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-bg px-4">
                            {transcription ? (
                                <div className="divide-y divide-border">
                                    {transcription.segments ? (
                                        transcription.segments.map((segment, idx) => (
                                            <div key={idx} className="py-3 first:pt-1 last:pb-1">
                                                <div className="mb-1 font-mono text-xs text-teal">
                                                    [{formatTime(segment.start)} – {formatTime(segment.end)}]
                                                </div>
                                                <p className="text-sm leading-relaxed text-ink">{segment.text}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="whitespace-pre-wrap py-3 text-sm leading-relaxed text-ink">{transcription.text}</p>
                                    )}
                                </div>
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-2 text-faint">
                                    <FileAudio className="h-6 w-6" />
                                    <p className="text-sm">Your transcript will appear here</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

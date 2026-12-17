import React, { useState, useRef, useEffect } from 'react';
import { Upload, Mic, Square, FileAudio, Copy, Trash2, Loader2, Check, Download, History } from 'lucide-react';
import { cn } from '../lib/utils';
import Groq from 'groq-sdk';
import { motion, AnimatePresence } from 'framer-motion';
import { AudioVisualizer } from './AudioVisualizer';
import { modelName, decodeModelKey } from '../lib/models';
import { toast } from 'sonner';
import { saveTranscription, getAllTranscriptions, deleteTranscription } from '../lib/transcriptionStorage';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const AUDIO_EXT_RE = /\.(mp3|mp4|mpeg|mpga|m4a|wav|webm|ogg|flac|aac|mov|mkv)$/i;

const LANGUAGES = [
    { code: '', label: 'Auto-detect' },
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Spanish' },
    { code: 'fr', label: 'French' },
    { code: 'de', label: 'German' },
    { code: 'ar', label: 'Arabic' },
    { code: 'zh', label: 'Chinese' },
    { code: 'ja', label: 'Japanese' },
    { code: 'ko', label: 'Korean' },
    { code: 'hi', label: 'Hindi' },
    { code: 'pt', label: 'Portuguese' },
    { code: 'ru', label: 'Russian' },
    { code: 'ur', label: 'Urdu' },
];

function formatSrtTimestamp(seconds = 0) {
    const msTotal = Math.max(0, Math.round(seconds * 1000));
    const hrs = Math.floor(msTotal / 3600000);
    const mins = Math.floor((msTotal % 3600000) / 60000);
    const secs = Math.floor((msTotal % 60000) / 1000);
    const ms = msTotal % 1000;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function TranscriptionInterface({ apiKey, model, onMissingApiKey }) {
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState(null);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [audioFile, setAudioFile] = useState(null);
    const [historyPreviewName, setHistoryPreviewName] = useState(null);
    const [language, setLanguage] = useState('');
    const [copied, setCopied] = useState(false);
    const [stream, setStream] = useState(null);
    const [history, setHistory] = useState([]);
    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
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

    // Cleanup active mic stream on unmount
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

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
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
        e.target.value = '';
    };

    const handleFile = (file) => {
        const validType = file.type.startsWith('audio/') || file.type.startsWith('video/') || AUDIO_EXT_RE.test(file.name);
        if (!validType) {
            toast.error('Please upload an audio or video file.');
            return;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            toast.error('File exceeds Groq’s 25 MB upload limit.');
            return;
        }
        setAudioFile(file);
        setHistoryPreviewName(null);
        setTranscription(null);
    };

    const startRecording = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = mediaStream;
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
                setHistoryPreviewName(null);
                setTranscription(null);
                mediaStream.getTracks().forEach(track => track.stop());
                streamRef.current = null;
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

    const canTranscribe = audioFile instanceof Blob;

    const handleTranscribe = async () => {
        if (!canTranscribe) return;
        if (!apiKey) {
            toast.error('API Key is required');
            onMissingApiKey?.();
            return;
        }

        setIsTranscribing(true);
        try {
            const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });
            const { id: whisperModelId } = decodeModelKey(model);
            const payload = {
                file: audioFile,
                model: whisperModelId || 'whisper-large-v3',
                response_format: 'verbose_json',
                temperature: 0.0,
            };
            if (language) {
                payload.language = language;
            }

            const response = await groq.audio.transcriptions.create(payload);

            const id = Date.now();
            setTranscription({ ...response, id });

            const newHistoryItem = {
                id,
                text: response.text,
                segments: response.segments,
                fileName: audioFile.name,
                timestamp: new Date(),
                model: whisperModelId || 'whisper-large-v3',
                duration: response.duration,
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

    const handleDownloadTranscript = (format = 'txt') => {
        if (!transcription) return;
        let content = transcription.text || '';
        let ext = 'txt';
        let mime = 'text/plain';

        if (format === 'srt' && Array.isArray(transcription.segments) && transcription.segments.length > 0) {
            content = transcription.segments
                .map((seg, i) => `${i + 1}\n${formatSrtTimestamp(seg.start)} --> ${formatSrtTimestamp(seg.end)}\n${(seg.text || '').trim()}\n`)
                .join('\n');
            ext = 'srt';
        }

        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcript-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success(`Transcript downloaded (.${ext})`);
    };

    const clearAll = () => {
        setAudioFile(null);
        setHistoryPreviewName(null);
        setTranscription(null);
    };

    const handleDeleteHistory = async (e, id) => {
        e.stopPropagation();
        try {
            await deleteTranscription(id);
            setHistory(prev => prev.filter(item => item.id !== id));
            if (transcription?.id === id) {
                setTranscription(null);
                setHistoryPreviewName(null);
            }
            toast.success('Deleted from history');
        } catch (error) {
            console.error('Failed to delete history item:', error);
            toast.error('Failed to delete item');
        }
    };

    const loadFromHistory = (item) => {
        setTranscription({
            id: item.id,
            text: item.text,
            segments: item.segments,
            duration: item.duration,
        });
        setAudioFile(null);
        setHistoryPreviewName(item.fileName);
    };

    const formatTime = (seconds) => {
        if (seconds === undefined || seconds === null) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const displayName = audioFile?.name || historyPreviewName;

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

                {!apiKey && (
                    <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs">
                        <span className="text-muted">
                            Transcription uses Groq Whisper and requires a <strong className="text-ink">Groq API key</strong>.
                        </span>
                        <button
                            type="button"
                            onClick={() => onMissingApiKey?.()}
                            className="shrink-0 rounded-lg bg-teal px-3 py-1.5 font-semibold text-teal-contrast transition-colors hover:bg-teal-dim"
                        >
                            Add Groq key
                        </button>
                    </div>
                )}

                <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-12">
                    {/* Left column: input & history */}
                    <div className="flex min-h-0 flex-col gap-5 lg:col-span-5">
                        <div
                            className={cn(
                                'relative flex min-h-[200px] flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-8 transition-colors duration-150',
                                dragActive ? 'border-teal bg-teal-soft/60' : 'border-borderstrong bg-surface hover:bg-surface2/60',
                                displayName && !isRecording && 'border-teal/60 bg-teal-soft/40'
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
                                ) : displayName ? (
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
                                            <p className="max-w-[240px] truncate font-semibold text-ink">{displayName}</p>
                                            {audioFile?.size > 0 ? (
                                                <p className="text-sm text-muted">{(audioFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                                            ) : (
                                                <p className="text-xs text-muted">Loaded from history</p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={clearAll}
                                            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            {audioFile ? 'Remove file' : 'Clear preview'}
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
                                            <p className="font-semibold text-ink">Drag &amp; drop audio</p>
                                            <p className="text-sm text-muted">
                                                or <label htmlFor="file-upload" className="cursor-pointer font-semibold text-teal hover:underline">browse files</label> (max 25 MB)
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
                            <div className="flex items-center gap-2">
                                <label htmlFor="transcribe-lang" className="text-xs font-semibold text-muted">Language</label>
                                <select
                                    id="transcribe-lang"
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
                                >
                                    {LANGUAGES.map(l => (
                                        <option key={l.code || 'auto'} value={l.code}>{l.label}</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={isRecording ? stopRecording : startRecording}
                                className={cn(
                                    'flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors duration-150',
                                    isRecording
                                        ? 'border-danger/40 bg-danger-soft text-danger hover:bg-danger-soft/70'
                                        : 'border-border bg-surface text-ink hover:bg-surface2'
                                )}
                            >
                                {isRecording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
                                {isRecording ? 'Stop recording' : 'Record audio'}
                            </button>

                            <button
                                type="button"
                                onClick={handleTranscribe}
                                disabled={!canTranscribe || isTranscribing}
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
                        <div className="flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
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
                                                type="button"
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
                                <div className="flex items-center gap-1">
                                    {Array.isArray(transcription.segments) && transcription.segments.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadTranscript('srt')}
                                            className="rounded-lg px-2 py-1.5 font-mono text-[11px] font-semibold text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                            title="Download SRT subtitles"
                                            aria-label="Download SRT subtitles"
                                        >
                                            .srt
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleDownloadTranscript('txt')}
                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Download transcript"
                                        aria-label="Download transcript"
                                    >
                                        <Download className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={copyToClipboard}
                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Copy to clipboard"
                                        aria-label="Copy to clipboard"
                                    >
                                        {copied ? <Check className="h-4 w-4 text-teal" /> : <Copy className="h-4 w-4" />}
                                    </button>
                                    <button
                                        type="button"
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

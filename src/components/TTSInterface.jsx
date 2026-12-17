import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download, Loader2, Volume2, Trash2, User, History, ExternalLink, AlertCircle, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import WaveSurfer from 'wavesurfer.js';
import { saveTrack, getAllTracks, deleteTrack } from '../lib/audioStorage';
import { getTtsConfig, modelName, DEFAULT_TTS_MODEL, parseTermsAcceptanceError, decodeModelKey } from '../lib/models';

export function TTSInterface({ apiKey, model = DEFAULT_TTS_MODEL, resolvedTheme, onMissingApiKey }) {
    const { id: rawTtsModelId } = decodeModelKey(model || DEFAULT_TTS_MODEL);
    const ttsModelId = rawTtsModelId || DEFAULT_TTS_MODEL;
    const ttsConfig = getTtsConfig(ttsModelId);
    const { voices, responseFormat, maxChars } = ttsConfig;

    const [text, setText] = useState('');
    const [voice, setVoice] = useState(voices[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [termsNotice, setTermsNotice] = useState(null);

    // History State: [{ id, text, voice, format, url, timestamp }]
    const [history, setHistory] = useState([]);
    const [currentTrack, setCurrentTrack] = useState(null);

    // WaveSurfer State
    const waveformRef = useRef(null);
    const wavesurfer = useRef(null);
    const shouldAutoPlayRef = useRef(false);
    const historyRef = useRef([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);

    useEffect(() => {
        historyRef.current = history;
    }, [history]);

    // Revoke Blob URLs when unmounting
    useEffect(() => {
        return () => {
            historyRef.current.forEach((track) => {
                if (track?.url?.startsWith('blob:')) {
                    URL.revokeObjectURL(track.url);
                }
            });
        };
    }, []);

    // Keep selected voice valid for the active TTS model
    useEffect(() => {
        if (!voices.includes(voice)) {
            setVoice(voices[0]);
        }
    }, [model, voices, voice]);

    const activeTermsNotice = termsNotice && termsNotice.modelId === ttsModelId
        ? termsNotice
        : null;

    // Load history from IndexedDB on mount (without auto-playing)
    useEffect(() => {
        const loadHistory = async () => {
            try {
                const tracks = await getAllTracks();
                setHistory(tracks);
                if (tracks.length > 0) {
                    shouldAutoPlayRef.current = false;
                    setCurrentTrack(tracks[0]);
                }
            } catch (error) {
                console.error('Failed to load history:', error);
                toast.error('Failed to load history');
            }
        };
        loadHistory();
    }, []);

    // Initialize WaveSurfer on track change
    useEffect(() => {
        if (!currentTrack || !waveformRef.current) return;

        if (wavesurfer.current) {
            wavesurfer.current.destroy();
        }

        const isDark = resolvedTheme
            ? resolvedTheme === 'dark'
            : document.documentElement.classList.contains('dark');

        const ws = WaveSurfer.create({
            container: waveformRef.current,
            waveColor: isDark ? 'rgba(231, 236, 236, 0.28)' : 'rgba(19, 52, 60, 0.28)',
            progressColor: isDark ? '#4FBFC3' : '#1B7580',
            cursorColor: isDark ? '#4FBFC3' : '#1B7580',
            barWidth: 2,
            barGap: 3,
            height: 96,
            responsive: true,
            normalize: true,
            backend: 'WebAudio',
        });
        wavesurfer.current = ws;

        ws.on('finish', () => setIsPlaying(false));
        ws.on('play', () => setIsPlaying(true));
        ws.on('pause', () => setIsPlaying(false));

        const onReady = () => {
            ws.setPlaybackRate(playbackSpeed);
            if (shouldAutoPlayRef.current) {
                shouldAutoPlayRef.current = false;
                ws.play();
            }
        };
        ws.once('ready', onReady);
        ws.load(currentTrack.url);

        return () => {
            ws.un('ready', onReady);
            ws.destroy();
            if (wavesurfer.current === ws) {
                wavesurfer.current = null;
            }
        };
        // Intentionally re-init only when track changes; theme updates are applied below
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTrack]);

    // Update WaveSurfer palette on theme toggle without restarting playback
    useEffect(() => {
        if (!wavesurfer.current) return;
        const isDark = resolvedTheme
            ? resolvedTheme === 'dark'
            : document.documentElement.classList.contains('dark');
        wavesurfer.current.setOptions({
            waveColor: isDark ? 'rgba(231, 236, 236, 0.28)' : 'rgba(19, 52, 60, 0.28)',
            progressColor: isDark ? '#4FBFC3' : '#1B7580',
            cursorColor: isDark ? '#4FBFC3' : '#1B7580',
        });
    }, [resolvedTheme]);

    const handleGenerate = async () => {
        if (!text.trim()) {
            toast.error('Please enter some text');
            return;
        }
        if (text.length > maxChars) {
            toast.error(`Text exceeds ${maxChars} characters for ${modelName(model)}`);
            return;
        }
        if (!apiKey) {
            toast.error('API Key is required');
            onMissingApiKey?.();
            return;
        }

        setIsLoading(true);
        setTermsNotice(null);

        try {
            const response = await fetch('https://api.groq.com/openai/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: ttsModelId,
                    input: text,
                    voice,
                    response_format: responseFormat,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error?.message || `HTTP Error: ${response.status}`);
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            const newTrack = {
                id: Date.now(),
                text,
                voice,
                format: responseFormat,
                model: ttsModelId,
                url,
                timestamp: new Date(),
            };

            await saveTrack(newTrack);

            shouldAutoPlayRef.current = true;
            setHistory(prev => [newTrack, ...prev]);
            setCurrentTrack(newTrack);
            toast.success('Audio generated successfully');
            setText('');
        } catch (error) {
            console.error('Error generating speech:', error);
            const termsInfo = parseTermsAcceptanceError(error.message, model || DEFAULT_TTS_MODEL);
            if (termsInfo) {
                setTermsNotice(termsInfo);
                toast.error(termsInfo.message, {
                    action: {
                        label: 'Accept terms',
                        onClick: () => window.open(termsInfo.url, '_blank', 'noopener,noreferrer'),
                    },
                });
            } else {
                toast.error(`Error: ${error.message}`);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const togglePlayPause = () => {
        if (wavesurfer.current) {
            wavesurfer.current.playPause();
        }
    };

    const toggleSpeed = () => {
        const speeds = [0.5, 1, 1.5, 2];
        const nextIndex = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
        const newSpeed = speeds[nextIndex];
        setPlaybackSpeed(newSpeed);
        if (wavesurfer.current) {
            wavesurfer.current.setPlaybackRate(newSpeed);
        }
    };

    const handleSelectTrack = (track) => {
        shouldAutoPlayRef.current = true;
        setCurrentTrack(track);
    };

    const handleDownload = (track) => {
        if (!track?.url) return;
        const ext = track.format || 'mp3';
        const a = document.createElement('a');
        a.href = track.url;
        a.download = `aetherchat-speech-${track.id}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        try {
            await deleteTrack(id);
            const track = history.find(t => t.id === id);
            if (track?.url?.startsWith('blob:')) {
                URL.revokeObjectURL(track.url);
            }
            setHistory(prev => prev.filter(t => t.id !== id));
            if (currentTrack?.id === id) {
                setCurrentTrack(null);
                if (wavesurfer.current) {
                    wavesurfer.current.empty();
                }
            }
        } catch (error) {
            console.error('Failed to delete track:', error);
            toast.error('Failed to delete track');
        }
    };

    const formatVoiceLabel = (v) => v.replace('-PlayAI', '');

    return (
        <div className="h-full overflow-y-auto">
            <div className="mx-auto flex h-full max-w-6xl flex-col gap-6 p-4 lg:p-8">
                {/* Page header */}
                <div className="flex shrink-0 items-start justify-between gap-4">
                    <div>
                        <h1 className="text-[22px] font-bold tracking-tight text-ink">Speech</h1>
                        <p className="mt-0.5 text-sm text-muted">
                            Lifelike text-to-speech with {modelName(ttsModelId)}.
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
                            Speech generation uses Groq and requires a <strong className="text-ink">Groq API key</strong>.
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
                    {/* Left column: controls */}
                    <div className="flex min-h-0 flex-col gap-5 lg:col-span-5">
                        <div className="shrink-0 space-y-1.5">
                            <label htmlFor="voice" className="text-sm font-semibold text-ink">Voice</label>
                            <div className="relative">
                                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                                <select
                                    id="voice"
                                    value={voice}
                                    onChange={(e) => setVoice(e.target.value)}
                                    className="w-full cursor-pointer appearance-none rounded-xl border border-border bg-surface py-2.5 pl-10 pr-9 text-sm capitalize text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
                                >
                                    {voices.map(v => (
                                        <option key={v} value={v}>{formatVoiceLabel(v)}</option>
                                    ))}
                                </select>
                                <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                            </div>
                        </div>

                        <div className="flex min-h-[180px] flex-1 flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                                <label htmlFor="script" className="text-sm font-semibold text-ink">Script</label>
                                <span className={cn(
                                    'font-mono text-xs',
                                    text.length > maxChars ? 'font-bold text-danger' : 'text-faint'
                                )}>
                                    {text.length} / {maxChars}
                                </span>
                            </div>
                            <div className="relative min-h-0 flex-1">
                                <textarea
                                    id="script"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder={
                                        ttsModelId.includes('orpheus-v1-english')
                                            ? 'Type text to speak (supports cues like [cheerful] or [whisper])…'
                                            : 'Type or paste the text you want spoken…'
                                    }
                                    className={cn(
                                        'h-full w-full resize-none rounded-2xl border bg-surface p-4 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-teal/25',
                                        text.length > maxChars
                                            ? 'border-danger focus:border-danger'
                                            : 'border-border focus:border-teal'
                                    )}
                                />
                                {text && (
                                    <button
                                        type="button"
                                        onClick={() => setText('')}
                                        className="absolute right-3 top-3 rounded-lg p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
                                        title="Clear text"
                                        aria-label="Clear text"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={!text.trim() || text.length > maxChars || isLoading}
                            className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-teal-contrast transition-colors duration-150 hover:bg-teal-dim disabled:cursor-not-allowed disabled:bg-surface2 disabled:text-faint"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Generating…
                                </>
                            ) : (
                                <>
                                    <Volume2 className="h-4 w-4" />
                                    Generate speech
                                </>
                            )}
                        </button>

                        {activeTermsNotice && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft p-3 text-xs text-ink">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <p className="font-medium text-danger">{activeTermsNotice.message}</p>
                                    <a
                                        href={activeTermsNotice.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                                    >
                                        Accept terms in Groq Console
                                        <ExternalLink className="h-3 w-3" />
                                    </a>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setTermsNotice(null)}
                                    aria-label="Dismiss notice"
                                    className="rounded p-0.5 text-muted hover:text-ink"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right column: player & history */}
                    <div className="flex min-h-0 flex-col gap-6 lg:col-span-7">
                        <div className="shrink-0 rounded-2xl border border-border bg-surface p-5 shadow-soft">
                            {currentTrack ? (
                                <div className="space-y-5">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <h3 className="flex flex-wrap items-center gap-2 font-semibold capitalize text-ink">
                                                {formatVoiceLabel(currentTrack.voice)}
                                                <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted">
                                                    {new Date(currentTrack.timestamp).toLocaleTimeString()}
                                                </span>
                                            </h3>
                                            <p className="mt-1 max-w-md truncate text-sm text-muted">
                                                {currentTrack.text}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDownload(currentTrack)}
                                            className="shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                            title={`Download ${(currentTrack.format || 'mp3').toUpperCase()}`}
                                            aria-label={`Download ${(currentTrack.format || 'mp3').toUpperCase()}`}
                                        >
                                            <Download className="h-4 w-4" />
                                        </button>
                                    </div>

                                    <div ref={waveformRef} className="w-full" />

                                    <div className="flex items-center justify-center gap-8">
                                        <button
                                            type="button"
                                            onClick={toggleSpeed}
                                            className="w-12 rounded-lg border border-border py-1.5 font-mono text-xs font-semibold text-muted transition-colors hover:bg-surface2 hover:text-ink"
                                            title="Playback speed"
                                        >
                                            {playbackSpeed}x
                                        </button>

                                        <button
                                            type="button"
                                            onClick={togglePlayPause}
                                            className="flex h-12 w-12 items-center justify-center rounded-full bg-teal text-teal-contrast transition-colors duration-150 hover:bg-teal-dim"
                                            aria-label={isPlaying ? 'Pause' : 'Play'}
                                        >
                                            {isPlaying ? (
                                                <Pause className="h-5 w-5 fill-current" />
                                            ) : (
                                                <Play className="ml-0.5 h-5 w-5 fill-current" />
                                            )}
                                        </button>

                                        <div className="w-12" />
                                    </div>
                                </div>
                            ) : (
                                <div className="flex h-[220px] flex-col items-center justify-center gap-3 text-faint">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface2">
                                        <Volume2 className="h-6 w-6" />
                                    </div>
                                    <p className="text-sm font-medium">Generate speech to hear it here</p>
                                </div>
                            )}
                        </div>

                        {/* History playlist */}
                        <div className="flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
                            <div className="shrink-0 border-b border-border px-4 py-3">
                                <h3 className="text-sm font-semibold text-ink">Recent generations</h3>
                            </div>
                            <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
                                {history.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center gap-2 py-10 text-faint">
                                        <History className="h-5 w-5" />
                                        <p className="text-sm">Nothing saved yet</p>
                                    </div>
                                ) : (
                                    history.map((track) => (
                                        <div
                                            key={track.id}
                                            onClick={() => handleSelectTrack(track)}
                                            className={cn(
                                                'group flex cursor-pointer items-center gap-3 rounded-xl p-2.5 transition-colors duration-150',
                                                currentTrack?.id === track.id
                                                    ? 'bg-teal-soft'
                                                    : 'hover:bg-surface2'
                                            )}
                                        >
                                            <div className={cn(
                                                'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
                                                currentTrack?.id === track.id ? 'bg-teal text-teal-contrast' : 'bg-surface2 text-faint'
                                            )}>
                                                {currentTrack?.id === track.id && isPlaying ? (
                                                    <div className="flex h-3 items-end gap-0.5">
                                                        <div className="dot-wave h-2 w-1 bg-current [animation-delay:-0.2s]" />
                                                        <div className="dot-wave h-3 w-1 bg-current [animation-delay:-0.1s]" />
                                                        <div className="dot-wave h-1.5 w-1 bg-current" />
                                                    </div>
                                                ) : (
                                                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={cn(
                                                        'truncate text-sm font-medium capitalize',
                                                        currentTrack?.id === track.id ? 'text-teal' : 'text-ink'
                                                    )}>
                                                        {formatVoiceLabel(track.voice)}
                                                    </span>
                                                    <span className="shrink-0 text-xs text-faint">
                                                        {new Date(track.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p className="truncate text-xs text-muted">{track.text}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => handleDelete(e, track.id)}
                                                className="rounded-lg p-1.5 text-faint opacity-0 transition-all duration-150 hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                                                title="Delete"
                                                aria-label="Delete generation"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

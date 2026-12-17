import React, { useState, useEffect, useRef, useCallback } from 'react';
import Groq from 'groq-sdk';
import { Layout } from './components/Layout';
import { ChatInterface } from './components/ChatInterface';
import { TranscriptionInterface } from './components/TranscriptionInterface';
import { TTSInterface } from './components/TTSInterface';
import { ApiKeyModal } from './components/ApiKeyModal';
import { v4 as uuidv4 } from 'uuid';
import { Toaster, toast } from 'sonner';
import {
  models as curatedModels,
  DEFAULT_CHAT_MODEL,
  DEFAULT_TRANSCRIBE_MODEL,
  DEFAULT_TTS_MODEL,
  isChatSelectable,
  mergeModels,
  pickTitleModel,
  resolveModelForMode,
  parseTermsAcceptanceError,
} from './lib/models';
import {
  STORAGE_KEYS,
  DEFAULT_CONTEXT_LIMIT,
  DEFAULT_TEMPERATURE,
  readStorage,
  writeStorage,
  readJsonStorage,
  writeJsonStorage,
  selectContextMessages,
  buildWorkspaceBackup,
  parseWorkspaceBackup,
} from './lib/storage';
import { clearAllTracks } from './lib/audioStorage';
import { clearAllTranscriptions } from './lib/transcriptionStorage';

function makeSession(model = DEFAULT_CHAT_MODEL) {
  return {
    id: uuidv4(),
    title: 'New Chat',
    messages: [],
    timestamp: Date.now(),
    model,
  };
}

function App() {
  const [apiKey, setApiKey] = useState(() => readStorage(STORAGE_KEYS.API_KEY, ''));
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(() => !readStorage(STORAGE_KEYS.API_KEY, ''));
  const [selectedModels, setSelectedModels] = useState(() => ({
    chat: resolveModelForMode(readStorage(STORAGE_KEYS.CURRENT_MODEL, DEFAULT_CHAT_MODEL), 'chat', curatedModels),
    transcription: resolveModelForMode(readStorage(STORAGE_KEYS.TRANSCRIBE_MODEL, DEFAULT_TRANSCRIBE_MODEL), 'transcription', curatedModels),
    tts: resolveModelForMode(readStorage(STORAGE_KEYS.TTS_MODEL, DEFAULT_TTS_MODEL), 'tts', curatedModels),
  }));
  const [currentView, setCurrentView] = useState('chat'); // 'chat', 'transcription', or 'tts'
  const currentModel = selectedModels[currentView];
  const [systemPrompt, setSystemPrompt] = useState(() => readStorage(STORAGE_KEYS.SYSTEM_PROMPT, ''));
  const [temperature, setTemperature] = useState(() => {
    const raw = parseFloat(readStorage(STORAGE_KEYS.TEMPERATURE, String(DEFAULT_TEMPERATURE)));
    return Number.isFinite(raw) ? raw : DEFAULT_TEMPERATURE;
  });
  const [contextLimit, setContextLimit] = useState(() => {
    const raw = parseInt(readStorage(STORAGE_KEYS.CONTEXT_LIMIT, String(DEFAULT_CONTEXT_LIMIT)), 10);
    return Number.isFinite(raw) ? raw : DEFAULT_CONTEXT_LIMIT;
  });

  const [availableModels, setAvailableModels] = useState(curatedModels);
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);

  // Theme: 'system' | 'light' | 'dark'
  const [theme, setTheme] = useState(() => readStorage(STORAGE_KEYS.THEME, 'system'));
  const [resolvedTheme, setResolvedTheme] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  // Session Management — guarantee at least one session safely without mount effects
  const [sessions, setSessions] = useState(() => {
    const saved = readJsonStorage(STORAGE_KEYS.SESSIONS, []);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
    return [makeSession(DEFAULT_CHAT_MODEL)];
  });

  const [currentSessionId, setCurrentSessionId] = useState(() => {
    const savedId = readStorage(STORAGE_KEYS.CURRENT_SESSION_ID, '');
    const savedSessions = readJsonStorage(STORAGE_KEYS.SESSIONS, []);
    if (savedId && Array.isArray(savedSessions) && savedSessions.some(s => s.id === savedId)) {
      return savedId;
    }
    return null;
  });

  // Resolve currentSession cleanly (falling back to first session)
  const activeSession = sessions.find(s => s.id === currentSessionId) || sessions[0];
  const activeSessionId = activeSession?.id || null;
  const messages = activeSession ? activeSession.messages : [];

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const abortControllerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Sync currentSessionId when fallback was chosen
  useEffect(() => {
    if (activeSessionId && activeSessionId !== currentSessionId) {
      setCurrentSessionId(activeSessionId);
    }
  }, [activeSessionId, currentSessionId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.THEME, theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.classList.toggle('dark', resolved === 'dark');
      setResolvedTheme(resolved);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    if (apiKey) {
      writeStorage(STORAGE_KEYS.API_KEY, apiKey);
    } else {
      writeStorage(STORAGE_KEYS.API_KEY, null);
    }
  }, [apiKey]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.SYSTEM_PROMPT, systemPrompt);
  }, [systemPrompt]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.TEMPERATURE, temperature);
  }, [temperature]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CONTEXT_LIMIT, contextLimit);
  }, [contextLimit]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CURRENT_MODEL, selectedModels.chat);
    writeStorage(STORAGE_KEYS.TRANSCRIBE_MODEL, selectedModels.transcription);
    writeStorage(STORAGE_KEYS.TTS_MODEL, selectedModels.tts);
  }, [selectedModels]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.SESSIONS, sessions);
  }, [sessions]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CURRENT_SESSION_ID, activeSessionId);
  }, [activeSessionId]);

  const isRefreshingModelsRef = useRef(false);

  const refreshModels = useCallback(async ({ silent = false } = {}) => {
    if (!apiKey || apiKey.startsWith('gsk_demo_') || isRefreshingModelsRef.current) return;
    isRefreshingModelsRef.current = true;
    setIsRefreshingModels(true);
    try {
      const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });
      const res = await groq.models.list();
      if (Array.isArray(res?.data) && res.data.length > 0) {
        const merged = mergeModels(res.data);
        setAvailableModels(merged);
        // Reconcile selected models across Chat, Transcription, and Speech against live Groq models
        setSelectedModels(prev => ({
          chat: resolveModelForMode(prev.chat, 'chat', merged),
          transcription: resolveModelForMode(prev.transcription, 'transcription', merged),
          tts: resolveModelForMode(prev.tts, 'tts', merged),
        }));
        if (!silent) toast.success('Model list refreshed from Groq');
      }
    } catch (error) {
      if (!silent) {
        toast.error(`Could not refresh models: ${error.message}`);
      }
    } finally {
      isRefreshingModelsRef.current = false;
      setIsRefreshingModels(false);
    }
  }, [apiKey]);

  // Fetch live Groq models on every page load/refresh and whenever API key changes
  useEffect(() => {
    if (apiKey && !apiKey.startsWith('gsk_demo_')) {
      refreshModels({ silent: true });
    }
  }, [apiKey, refreshModels]);

  const createNewSession = useCallback(() => {
    const chatModel = selectedModels.chat || DEFAULT_CHAT_MODEL;
    const newSession = makeSession(chatModel);
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setInput('');
    setCurrentView('chat');
    return newSession.id;
  }, [selectedModels.chat]);

  // Global keyboard shortcuts: Cmd/Ctrl+K (focus search), Cmd/Ctrl+Shift+O (new chat)
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        if (!isLoading) createNewSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNewSession, isLoading]);

  const updateSessionMessages = useCallback((sessionId, updater) => {
    setSessions(prev => prev.map(session => {
      if (session.id !== sessionId) return session;
      const nextMessages = typeof updater === 'function' ? updater(session.messages) : updater;
      return { ...session, messages: nextMessages, timestamp: Date.now() };
    }));
  }, []);

  const deleteSession = (e, sessionId) => {
    e.stopPropagation();
    if (isLoading && sessionId === activeSessionId) {
      abortControllerRef.current?.abort();
    }
    const remaining = sessions.filter(s => s.id !== sessionId);
    if (remaining.length === 0) {
      const fresh = makeSession(selectedModels.chat || DEFAULT_CHAT_MODEL);
      setSessions([fresh]);
      setCurrentSessionId(fresh.id);
    } else {
      setSessions(remaining);
      if (activeSessionId === sessionId) {
        setCurrentSessionId(remaining[0].id);
        if (currentView === 'chat' && remaining[0].model && isChatSelectable(remaining[0].model)) {
          const resolved = resolveModelForMode(remaining[0].model, 'chat', availableModels);
          setSelectedModels(prev => ({ ...prev, chat: resolved }));
        }
      }
    }
    toast.success('Chat deleted');
  };

  const renameSession = (sessionId, newTitle) => {
    setSessions(prev => prev.map(session => {
      if (session.id === sessionId) {
        return { ...session, title: newTitle };
      }
      return session;
    }));
    toast.success('Chat renamed');
  };

  const handleSelectModel = (modelId) => {
    setSelectedModels(prev => ({ ...prev, [currentView]: modelId }));
    if (currentView === 'chat' && activeSessionId && isChatSelectable(modelId)) {
      setSessions(prev => prev.map(s => (s.id === activeSessionId ? { ...s, model: modelId } : s)));
    }
  };

  const setSessionSystemPrompt = (promptText) => {
    if (!activeSessionId) return;
    setSessions(prev => prev.map(s => (
      s.id === activeSessionId
        ? { ...s, systemPrompt: promptText }
        : s
    )));
  };

  const generateTitle = async (userMessage, sessionId, chatModel) => {
    try {
      const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });
      const titleModel = pickTitleModel(chatModel, availableModels);
      const completion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant. Generate a short, concise title (max 5 words) for the chat based on the user message provided. Do not use quotes or punctuation.',
          },
          { role: 'user', content: userMessage },
        ],
        model: titleModel,
        temperature: 0.5,
        max_tokens: 20,
      });

      const title = completion.choices[0]?.message?.content?.trim();
      if (title) {
        setSessions(prev => prev.map(s => (s.id === sessionId ? { ...s, title } : s)));
      }
    } catch (error) {
      console.error('Error generating title:', error);
    }
  };

  const streamChatCompletion = async ({ sessionId, conversationMessages, sessionPromptOverride, modelToUse }) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsLoading(true);

    // Append empty assistant placeholder so streaming updates render smoothly in place
    const withPlaceholder = [
      ...conversationMessages,
      { role: 'assistant', content: '', reasoning: '', model: modelToUse },
    ];
    updateSessionMessages(sessionId, withPlaceholder);

    const { included } = selectContextMessages(conversationMessages, {
      maxMessages: contextLimit,
    });

    const effectivePrompt = (sessionPromptOverride ?? '').trim() || systemPrompt.trim();
    const apiMessages = effectivePrompt
      ? [{ role: 'system', content: effectivePrompt }, ...included]
      : included;

    let accumulatedContent = '';
    let accumulatedReasoning = '';

    try {
      const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });
      const stream = await groq.chat.completions.create(
        {
          messages: apiMessages,
          model: modelToUse,
          temperature,
          stream: true,
        },
        { signal: controller.signal }
      );

      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta;
        if (!delta) continue;
        if (delta.content) accumulatedContent += delta.content;
        if (delta.reasoning) accumulatedReasoning += delta.reasoning;

        updateSessionMessages(sessionId, (msgs) => {
          if (msgs.length === 0) return msgs;
          const next = [...msgs];
          const lastIdx = next.length - 1;
          if (next[lastIdx]?.role === 'assistant') {
            next[lastIdx] = {
              ...next[lastIdx],
              content: accumulatedContent,
              ...(accumulatedReasoning ? { reasoning: accumulatedReasoning } : {}),
            };
          }
          return next;
        });
      }

      if (!accumulatedContent && !accumulatedReasoning) {
        updateSessionMessages(sessionId, (msgs) => {
          const next = [...msgs];
          const lastIdx = next.length - 1;
          if (next[lastIdx]?.role === 'assistant') {
            next[lastIdx] = { ...next[lastIdx], content: 'No response from model.' };
          }
          return next;
        });
      }
    } catch (error) {
      const isAborted = error?.name === 'AbortError' || controller.signal.aborted;
      if (isAborted) {
        if (!accumulatedContent && !accumulatedReasoning) {
          // Remove empty placeholder if aborted before any tokens arrived
          updateSessionMessages(sessionId, conversationMessages);
        }
        toast.info('Generation stopped');
      } else {
        console.error('Error calling Groq API:', error);
        const termsInfo = parseTermsAcceptanceError(error.message, modelToUse);
        if (termsInfo) {
          toast.error(termsInfo.message, {
            action: {
              label: 'Accept terms',
              onClick: () => window.open(termsInfo.url, '_blank', 'noopener,noreferrer'),
            },
          });
        } else {
          toast.error(`Error: ${error.message}`);
        }
        if (!accumulatedContent && !accumulatedReasoning) {
          updateSessionMessages(sessionId, conversationMessages);
        }
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const handleSend = async (textInput) => {
    if (isLoading) return;
    const messageContent = typeof textInput === 'string' ? textInput : input;
    if (!messageContent.trim()) {
      toast.error('Please enter a message');
      return;
    }
    if (!apiKey) {
      setIsApiKeyModalOpen(true);
      toast.error('Please enter your API key');
      return;
    }

    const targetSessionId = activeSessionId || createNewSession();
    const targetSession = sessions.find(s => s.id === targetSessionId);
    const existingMessages = targetSession ? targetSession.messages : [];
    const modelToUse = selectedModels.chat || DEFAULT_CHAT_MODEL;

    const userMessage = { role: 'user', content: messageContent };
    const updatedMessages = [...existingMessages, userMessage];
    const isFirstMessage = existingMessages.length === 0;

    setSessions(prev => prev.map(session => (
      session.id === targetSessionId
        ? { ...session, messages: updatedMessages, model: modelToUse, timestamp: Date.now() }
        : session
    )));
    setInput('');

    if (isFirstMessage) {
      generateTitle(messageContent, targetSessionId, modelToUse);
    }

    await streamChatCompletion({
      sessionId: targetSessionId,
      conversationMessages: updatedMessages,
      sessionPromptOverride: targetSession?.systemPrompt,
      modelToUse,
    });
  };

  const handleRegenerate = async () => {
    if (isLoading || !apiKey || !activeSessionId || messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') return;

    const messagesToKeep = messages.slice(0, -1);
    const lastUserMessage = messagesToKeep[messagesToKeep.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== 'user') return;

    const modelToUse = selectedModels.chat || DEFAULT_CHAT_MODEL;
    await streamChatCompletion({
      sessionId: activeSessionId,
      conversationMessages: messagesToKeep,
      sessionPromptOverride: activeSession?.systemPrompt,
      modelToUse,
    });
  };

  const handleEdit = async (index, newContent) => {
    if (isLoading || !apiKey || !activeSessionId) return;

    const messagesToKeep = messages.slice(0, index);
    const userMessage = { role: 'user', content: newContent, edited: true };
    const updatedMessages = [...messagesToKeep, userMessage];
    const modelToUse = selectedModels.chat || DEFAULT_CHAT_MODEL;

    await streamChatCompletion({
      sessionId: activeSessionId,
      conversationMessages: updatedMessages,
      sessionPromptOverride: activeSession?.systemPrompt,
      modelToUse,
    });
  };

  const handleExportBackup = () => {
    const json = buildWorkspaceBackup({
      sessions,
      systemPrompt,
      theme,
      currentModel: selectedModels.chat,
      contextLimit,
      temperature,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aetherchat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Backup exported (API key excluded)');
  };

  const handleImportBackup = async (rawText) => {
    try {
      const { sessions: importedSessions, settings } = parseWorkspaceBackup(rawText);
      if (importedSessions.length === 0) {
        toast.info('No valid sessions found in backup');
        return;
      }

      setSessions(prev => {
        const byId = new Map(prev.map(s => [s.id, s]));
        for (const s of importedSessions) {
          byId.set(s.id, s);
        }
        return Array.from(byId.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      });

      if (typeof settings.systemPrompt === 'string') setSystemPrompt(settings.systemPrompt);
      if (typeof settings.theme === 'string') setTheme(settings.theme);
      if (typeof settings.currentModel === 'string' && isChatSelectable(settings.currentModel)) {
        const resolved = resolveModelForMode(settings.currentModel, 'chat', availableModels);
        setSelectedModels(prev => ({ ...prev, chat: resolved }));
      }
      if (typeof settings.contextLimit === 'number') setContextLimit(settings.contextLimit);
      if (typeof settings.temperature === 'number') setTemperature(settings.temperature);

      setCurrentSessionId(importedSessions[0].id);
      toast.success(`Imported ${importedSessions.length} conversation${importedSessions.length === 1 ? '' : 's'}`);
    } catch (error) {
      toast.error(`Import failed: ${error.message}`);
    }
  };

  const handleClearLocalData = async () => {
    if (isLoading) {
      abortControllerRef.current?.abort();
    }
    try {
      await Promise.all([clearAllTracks(), clearAllTranscriptions()]);
    } catch (error) {
      console.error('Failed clearing IndexedDB:', error);
    }
    const fresh = makeSession(selectedModels.chat || DEFAULT_CHAT_MODEL);
    setSessions([fresh]);
    setCurrentSessionId(fresh.id);
    toast.success('All local chats, transcriptions, and speech cleared');
  };

  const { trimmedCount } = selectContextMessages(messages, { maxMessages: contextLimit });

  return (
    <Layout
      currentModel={currentModel}
      onSelectModel={handleSelectModel}
      availableModels={availableModels}
      onRefreshModels={() => refreshModels({ silent: false })}
      isRefreshingModels={isRefreshingModels}
      onNewChat={createNewSession}
      onOpenSettings={() => setIsApiKeyModalOpen(true)}
      sessions={sessions}
      currentSessionId={activeSessionId}
      onSelectSession={(id) => {
        setCurrentSessionId(id);
        setCurrentView('chat');
        const target = sessions.find(s => s.id === id);
        if (target?.model && isChatSelectable(target.model)) {
          const resolved = resolveModelForMode(target.model, 'chat', availableModels);
          setSelectedModels(prev => ({ ...prev, chat: resolved }));
        }
      }}
      onDeleteSession={deleteSession}
      onRenameSession={renameSession}
      currentView={currentView}
      onViewChange={(view) => {
        setCurrentView(view);
        if (view === 'chat') {
          const sessionModel = activeSession?.model;
          if (sessionModel && isChatSelectable(sessionModel)) {
            const resolved = resolveModelForMode(sessionModel, 'chat', availableModels);
            setSelectedModels(prev => ({ ...prev, chat: resolved }));
          }
        }
        refreshModels({ silent: true });
      }}
      theme={theme}
      setTheme={setTheme}
      searchInputRef={searchInputRef}
    >
      <Toaster position="top-center" theme={resolvedTheme} />
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        apiKey={apiKey}
        setApiKey={setApiKey}
        systemPrompt={systemPrompt}
        setSystemPrompt={setSystemPrompt}
        sessionSystemPrompt={activeSession?.systemPrompt || ''}
        onSetSessionSystemPrompt={setSessionSystemPrompt}
        temperature={temperature}
        setTemperature={setTemperature}
        contextLimit={contextLimit}
        setContextLimit={setContextLimit}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onClearLocalData={handleClearLocalData}
      />

      {currentView === 'chat' ? (
        <ChatInterface
          session={activeSession}
          messages={messages}
          isLoading={isLoading}
          input={input}
          setInput={setInput}
          onSend={() => handleSend(input)}
          onStop={handleStopGeneration}
          onRegenerate={handleRegenerate}
          onEdit={handleEdit}
          onOpenSettings={() => setIsApiKeyModalOpen(true)}
          trimmedCount={trimmedCount}
          apiKey={apiKey}
          transcribeModel={selectedModels.transcription}
        />
      ) : currentView === 'transcription' ? (
        <TranscriptionInterface
          apiKey={apiKey}
          model={selectedModels.transcription}
          onMissingApiKey={() => setIsApiKeyModalOpen(true)}
        />
      ) : (
        <TTSInterface
          apiKey={apiKey}
          model={selectedModels.tts}
          resolvedTheme={resolvedTheme}
          onMissingApiKey={() => setIsApiKeyModalOpen(true)}
        />
      )}
    </Layout>
  );
}

export default App;

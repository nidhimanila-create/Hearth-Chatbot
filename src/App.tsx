import { useCallback, useEffect, useRef, useState } from 'react';
import { BreathingModal } from './components/BreathingModal';
import { ChatWorkspace } from './components/ChatWorkspace';
import { SanctuaryHome } from './components/SanctuaryHome';
import { SupportResourcesModal } from './components/SupportResourcesModal';
import { COMPANION_MAP } from './data/companions';
import type { ChatMessage, CompanionRoleId, ConversationThread, SupportStyle } from './types';
import {
  createId,
  createNewThread,
  deriveThreadTitle,
  loadTheme,
  loadThreads,
  loadUserName,
  saveTheme,
  saveThreads,
  saveUserName,
} from './utils/storage';

export default function App() {
  const [threads, setThreads] = useState<ConversationThread[]>(() => loadThreads());
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>(() => loadUserName());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const threadsRef = useRef<ConversationThread[]>(threads);

  useEffect(() => {
    threadsRef.current = threads;
    saveThreads(threads);
  }, [threads]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const activeThread = activeThreadId
    ? threads.find((t) => t.id === activeThreadId) ?? null
    : null;

  const stopActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleUpdateUserName = (name: string) => {
    const cleaned = name.trim().slice(0, 40);
    setUserName(cleaned);
    saveUserName(cleaned);
  };

  const handleSelectCompanion = (companionId: CompanionRoleId) => {
    stopActiveStream();
    setErrorMessage(null);
    const existing = threadsRef.current.find((t) => t.companionId === companionId);
    if (existing) {
      setActiveThreadId(existing.id);
      return;
    }
    const created = createNewThread(companionId);
    setThreads((prev) => [created, ...prev]);
    setActiveThreadId(created.id);
  };

  const handleNewThread = (companionId: CompanionRoleId) => {
    stopActiveStream();
    setErrorMessage(null);
    const currentStyle = activeThread?.supportStyle ?? 'comfort';
    const created = createNewThread(companionId, currentStyle);
    setThreads((prev) => [created, ...prev]);
    setActiveThreadId(created.id);
  };

  const handleOpenThread = (threadId: string) => {
    stopActiveStream();
    setErrorMessage(null);
    setActiveThreadId(threadId);
  };

  const handleDeleteThread = (threadId: string) => {
    if (activeThreadId === threadId) {
      stopActiveStream();
    }
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== threadId);
      if (activeThreadId === threadId) {
        const currentRole = prev.find((t) => t.id === threadId)?.companionId;
        const fallback =
          next.find((t) => t.companionId === currentRole) ?? next[0] ?? null;
        setActiveThreadId(fallback ? fallback.id : null);
      }
      return next;
    });
  };

  const handleClearAllThreads = () => {
    stopActiveStream();
    setErrorMessage(null);
    setThreads([]);
    setActiveThreadId(null);
  };

  const handleChangeSupportStyle = (style: SupportStyle) => {
    if (!activeThreadId) return;
    setThreads((prev) =>
      prev.map((t) => (t.id === activeThreadId ? { ...t, supportStyle: style } : t))
    );
  };

  const streamReply = useCallback(
    async (
      targetThreadId: string,
      companionId: CompanionRoleId,
      supportStyle: SupportStyle,
      apiHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
      assistantMessageId: string
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsStreaming(true);
      setErrorMessage(null);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: companionId,
            supportStyle,
            userName: userName || undefined,
            messages: apiHistory,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let message = 'Unable to reach your companion right now. Please try again.';
          try {
            const payload = await response.json();
            if (payload && typeof payload.error === 'string') {
              message = payload.error;
            }
          } catch {
            // Keep default message
          }
          throw new Error(message);
        }

        if (!response.body) {
          throw new Error('The response stream was unavailable. Please try again.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let receivedError: string | null = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const line = rawEvent.trim();
            if (!line.startsWith('data:')) continue;
            const jsonText = line.slice(5).trim();
            if (!jsonText) continue;

            try {
              const parsed = JSON.parse(jsonText) as {
                type: 'delta' | 'done' | 'error';
                text?: string;
                message?: string;
              };

              if (parsed.type === 'delta' && typeof parsed.text === 'string') {
                accumulated += parsed.text;
                const snapshot = accumulated;
                setThreads((prev) =>
                  prev.map((t) => {
                    if (t.id !== targetThreadId) return t;
                    return {
                      ...t,
                      updatedAt: new Date().toISOString(),
                      messages: t.messages.map((m) =>
                        m.id === assistantMessageId ? { ...m, content: snapshot } : m
                      ),
                    };
                  })
                );
              } else if (parsed.type === 'error') {
                receivedError =
                  parsed.message ?? 'Something went wrong while replying. Please try again.';
              }
            } catch {
              // Ignore malformed chunk
            }
          }
        }

        if (receivedError) {
          setErrorMessage(receivedError);
          if (accumulated.length === 0) {
            setThreads((prev) =>
              prev.map((t) =>
                t.id === targetThreadId
                  ? {
                      ...t,
                      messages: t.messages.filter((m) => m.id !== assistantMessageId),
                    }
                  : t
              )
            );
          }
        }
      } catch (err) {
        if (controller.signal.aborted) {
          // Keep whatever text already arrived, or remove empty placeholder
          setThreads((prev) =>
            prev.map((t) => {
              if (t.id !== targetThreadId) return t;
              return {
                ...t,
                messages: t.messages.filter(
                  (m) => !(m.id === assistantMessageId && m.content.trim().length === 0)
                ),
              };
            })
          );
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach your companion right now. Please try again.';
        setErrorMessage(msg);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.filter(
                    (m) => !(m.id === assistantMessageId && m.content.trim().length === 0)
                  ),
                }
              : t
          )
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [userName]
  );

  const handleSendMessage = (content: string) => {
    if (!activeThread) return;
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: createId(),
      role: 'user',
      content,
      timestamp: now,
    };
    const assistantMsg: ChatMessage = {
      id: createId(),
      role: 'assistant',
      content: '',
      timestamp: now,
    };

    const companion = COMPANION_MAP[activeThread.companionId];
    const priorMessages = activeThread.messages;
    const nextMessagesWithUser = [...priorMessages, userMsg];
    const nextTitle = deriveThreadTitle(nextMessagesWithUser, companion.name);

    const apiHistory = nextMessagesWithUser.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setThreads((prev) =>
      prev
        .map((t) => {
          if (t.id !== activeThread.id) return t;
          return {
            ...t,
            title: nextTitle,
            updatedAt: now,
            messages: [...nextMessagesWithUser, assistantMsg],
          };
        })
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    );

    void streamReply(
      activeThread.id,
      activeThread.companionId,
      activeThread.supportStyle,
      apiHistory,
      assistantMsg.id
    );
  };

  const handleRetryLast = () => {
    if (!activeThread || isStreaming) return;
    const messages = activeThread.messages;
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex === -1) return;

    const historyUpToUser = messages.slice(0, lastUserIndex + 1);
    const assistantMsg: ChatMessage = {
      id: createId(),
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: [...historyUpToUser, assistantMsg],
            }
          : t
      )
    );

    void streamReply(
      activeThread.id,
      activeThread.companionId,
      activeThread.supportStyle,
      historyUpToUser.map((m) => ({ role: m.role, content: m.content })),
      assistantMsg.id
    );
  };

  return (
    <>
      {activeThread ? (
        <ChatWorkspace
          thread={activeThread}
          threads={threads}
          userName={userName}
          theme={theme}
          isStreaming={isStreaming}
          errorMessage={errorMessage}
          onGoHome={() => {
            stopActiveStream();
            setActiveThreadId(null);
          }}
          onSelectCompanion={handleSelectCompanion}
          onNewThread={handleNewThread}
          onOpenThread={handleOpenThread}
          onDeleteThread={handleDeleteThread}
          onClearAllThreads={handleClearAllThreads}
          onChangeSupportStyle={handleChangeSupportStyle}
          onSendMessage={handleSendMessage}
          onStopStreaming={stopActiveStream}
          onRetryLast={handleRetryLast}
          onOpenBreathing={() => setBreathingOpen(true)}
          onOpenSupport={() => setSupportOpen(true)}
          onToggleTheme={handleToggleTheme}
        />
      ) : (
        <SanctuaryHome
          threads={threads}
          userName={userName}
          theme={theme}
          onUpdateUserName={handleUpdateUserName}
          onSelectCompanion={handleSelectCompanion}
          onOpenThread={handleOpenThread}
          onDeleteThread={handleDeleteThread}
          onOpenBreathing={() => setBreathingOpen(true)}
          onOpenSupport={() => setSupportOpen(true)}
          onToggleTheme={handleToggleTheme}
        />
      )}

      <BreathingModal isOpen={breathingOpen} onClose={() => setBreathingOpen(false)} />
      <SupportResourcesModal isOpen={supportOpen} onClose={() => setSupportOpen(false)} />
    </>
  );
}

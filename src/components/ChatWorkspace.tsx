import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Download,
  HeartHandshake,
  Menu,
  Mic,
  MicOff,
  Moon,
  Plus,
  RotateCcw,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { COMPANIONS, COMPANION_MAP, SUPPORT_STYLES } from '../data/companions';
import type { CompanionRoleId, ConversationThread, SupportStyle } from '../types';
import { exportThreadAsText, formatRelativeDate, formatTime } from '../utils/storage';
import { CompanionAvatar } from './CompanionAvatar';

interface ChatWorkspaceProps {
  thread: ConversationThread;
  threads: ConversationThread[];
  userName: string;
  theme: 'light' | 'dark';
  isStreaming: boolean;
  errorMessage: string | null;
  onGoHome: () => void;
  onSelectCompanion: (companionId: CompanionRoleId) => void;
  onNewThread: (companionId: CompanionRoleId) => void;
  onOpenThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onClearAllThreads: () => void;
  onChangeSupportStyle: (style: SupportStyle) => void;
  onSendMessage: (content: string) => void;
  onStopStreaming: () => void;
  onRetryLast: () => void;
  onOpenBreathing: () => void;
  onOpenSupport: () => void;
  onToggleTheme: () => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    [index: number]: { transcript: string };
  }>;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function ChatWorkspace({
  thread,
  threads,
  userName,
  theme,
  isStreaming,
  errorMessage,
  onGoHome,
  onSelectCompanion,
  onNewThread,
  onOpenThread,
  onDeleteThread,
  onClearAllThreads,
  onChangeSupportStyle,
  onSendMessage,
  onStopStreaming,
  onRetryLast,
  onOpenBreathing,
  onOpenSupport,
  onToggleTheme,
}: ChatWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';
  const dictationSupported = getSpeechRecognitionConstructor() !== null;

  const companion = COMPANION_MAP[thread.companionId];
  const hasUserMessages = thread.messages.some((m) => m.role === 'user');
  const activeStyleInfo = SUPPORT_STYLES.find((s) => s.id === thread.supportStyle);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [thread.messages, isStreaming]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  const handleSubmit = (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || isStreaming) return;
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    setDraft('');
    onSendMessage(text);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleSpeak = (messageId: string, content: string) => {
    if (!speechSupported) return;
    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.rate = 0.94;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleDictation = () => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const baseDraft = draft.trim() ? `${draft.trim()} ` : '';
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setDraft(`${baseDraft}${transcript}`);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const sidebarThreads = threads.filter(
    (t) => t.id === thread.id || t.messages.some((m) => m.role === 'user')
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#ECEFE9] dark:bg-[#161B18] border-r border-[#DCE1D8] dark:border-[#28312C]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#DCE1D8] dark:border-[#28312C] shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 text-[#1D241E] dark:text-[#EEF2EE] hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 text-[#556157] dark:text-[#9AA69D]" />
          <span className="font-display text-lg font-medium">Hearth</span>
        </button>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#556157] dark:text-[#9AA69D] hover:bg-white/60 dark:hover:bg-[#232B27]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* New Conversation button */}
        <button
          type="button"
          onClick={() => {
            onNewThread(companion.id);
            setSidebarOpen(false);
          }}
          className="w-full h-10 px-3.5 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium bg-white dark:bg-[#1E2622] border border-[#DCE1D8] dark:border-[#2C3731] text-[#1D241E] dark:text-[#EEF2EE] hover:border-[#9EB0A3] dark:hover:border-[#496154] transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New chat with {companion.name}
        </button>

        {/* Companions switcher */}
        <div>
          <p className="px-2 mb-2 text-xs font-medium text-[#556157] dark:text-[#9AA69D]">
            Companions
          </p>
          <div className="space-y-1">
            {COMPANIONS.map((item) => {
              const active = item.id === companion.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectCompanion(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-3 text-left transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#232C27] text-[#1D241E] dark:text-[#EEF2EE] shadow-xs'
                      : 'text-[#3F4A41] dark:text-[#B4C0B7] hover:bg-white/60 dark:hover:bg-[#1E2622]'
                  }`}
                >
                  <CompanionAvatar companion={item} sizeClass="w-8 h-8" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight truncate">{item.name}</p>
                    <p className="text-xs text-[#556157] dark:text-[#9AA69D] truncate">
                      {item.roleLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Threads */}
        {sidebarThreads.length > 0 && (
          <div>
            <div className="px-2 mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-[#556157] dark:text-[#9AA69D]">
                Conversations
              </p>
              {sidebarThreads.length > 1 && !confirmClear && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs text-[#7E8980] hover:text-[#9B3B3B] dark:hover:text-[#E58A8A] transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>

            {confirmClear && (
              <div className="mx-1 mb-2 p-3 rounded-lg bg-white dark:bg-[#1E2622] border border-[#DCE1D8] dark:border-[#2C3731] text-xs">
                <p className="text-[#1D241E] dark:text-[#EEF2EE]">
                  Remove all saved conversations from this device?
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClear(false);
                      onClearAllThreads();
                    }}
                    className="px-2.5 py-1.5 rounded-md bg-[#9B3B3B] text-white font-medium hover:bg-[#843131]"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1.5 rounded-md text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#28312C]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-0.5">
              {sidebarThreads.map((t) => {
                const c = COMPANION_MAP[t.companionId];
                const active = t.id === thread.id;
                return (
                  <div
                    key={t.id}
                    className={`group flex items-center gap-1 rounded-lg transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#232C27]'
                        : 'hover:bg-white/60 dark:hover:bg-[#1E2622]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onOpenThread(t.id);
                        setSidebarOpen(false);
                      }}
                      className="flex-1 min-w-0 px-2.5 py-2 text-left"
                    >
                      <p className="text-sm text-[#1D241E] dark:text-[#EEF2EE] truncate">
                        {t.title}
                      </p>
                      <p className="text-xs text-[#556157] dark:text-[#9AA69D] truncate tabular-nums">
                        {c.roleLabel} · {formatRelativeDate(t.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteThread(t.id)}
                      aria-label={`Delete ${t.title}`}
                      className="w-8 h-8 mr-1 rounded-md flex items-center justify-center text-[#7E8980] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#9B3B3B] dark:hover:text-[#E58A8A] transition-all shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom utilities */}
      <div className="px-3 py-3 border-t border-[#DCE1D8] dark:border-[#28312C] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenBreathing();
            setSidebarOpen(false);
          }}
          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-sm text-[#3F4A41] dark:text-[#B4C0B7] hover:bg-white/60 dark:hover:bg-[#1E2622] transition-colors"
        >
          <Wind className="w-4 h-4" />
          Take a breath
        </button>
        <button
          type="button"
          onClick={() => {
            onOpenSupport();
            setSidebarOpen(false);
          }}
          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-sm text-[#3F4A41] dark:text-[#B4C0B7] hover:bg-white/60 dark:hover:bg-[#1E2622] transition-colors"
        >
          <HeartHandshake className="w-4 h-4" />
          Support resources
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-sm text-[#3F4A41] dark:text-[#B4C0B7] hover:bg-white/60 dark:hover:bg-[#1E2622] transition-colors"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" />
              Daylight mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              Evening mode
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-dvh flex overflow-hidden bg-[#F6F7F4] dark:bg-[#121614] text-[#1D241E] dark:text-[#EEF2EE]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex bg-[#141915]/50 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Chat Pane */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Workspace Toolbar */}
        <header className="min-h-16 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE1D8] dark:border-[#28312C] bg-[#F6F7F4]/95 dark:bg-[#121614]/95 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open conversations menu"
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#1E2622] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <CompanionAvatar companion={companion} sizeClass="w-10 h-10" />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 min-w-0">
                <h1 className="font-display text-lg font-medium text-[#1D241E] dark:text-[#EEF2EE] truncate">
                  {companion.name}
                </h1>
                <span className="text-xs text-[#556157] dark:text-[#9AA69D] whitespace-nowrap shrink-0">
                  {companion.roleLabel}
                </span>
              </div>
              <p className="text-xs text-[#556157] dark:text-[#9AA69D] truncate hidden sm:block">
                {activeStyleInfo?.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Functional Support Style Segmented Control */}
            <div
              className="hidden sm:flex items-center gap-0.5 p-1 rounded-lg bg-[#ECEFE9] dark:bg-[#1A201D]"
              role="group"
              aria-label="Support style"
            >
              {SUPPORT_STYLES.map((style) => {
                const active = thread.supportStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onChangeSupportStyle(style.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-[#28332D] text-[#1D241E] dark:text-[#EEF2EE] shadow-xs'
                        : 'text-[#556157] dark:text-[#9AA69D] hover:text-[#1D241E] dark:hover:text-[#EEF2EE]'
                    }`}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>

            {hasUserMessages && (
              <button
                type="button"
                onClick={() => exportThreadAsText(thread)}
                title="Save conversation as text file"
                aria-label="Save conversation as text file"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#1E2622] transition-colors shrink-0"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Mobile Support Style Control */}
        <div className="sm:hidden px-4 py-2 border-b border-[#DCE1D8] dark:border-[#28312C] bg-[#F6F7F4] dark:bg-[#121614] shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#ECEFE9] dark:bg-[#1A201D]">
            {SUPPORT_STYLES.map((style) => {
              const active = thread.supportStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onChangeSupportStyle(style.id)}
                  className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-white dark:bg-[#28332D] text-[#1D241E] dark:text-[#EEF2EE] shadow-xs'
                      : 'text-[#556157] dark:text-[#9AA69D]'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Message History */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            {userName && !hasUserMessages && (
              <p className="text-center text-xs text-[#556157] dark:text-[#9AA69D]">
                Welcome back, {userName}
              </p>
            )}

            {thread.messages.map((message, idx) => {
              const isUser = message.role === 'user';
              const isLast = idx === thread.messages.length - 1;
              const isSpeaking = speakingMessageId === message.id;

              if (isUser) {
                return (
                  <div key={message.id} className="flex flex-col items-end animate-hearth-in">
                    <div className="max-w-[85%] sm:max-w-[78%] rounded-2xl rounded-br-sm bg-[#355E4B] dark:bg-[#2C4639] text-white dark:text-[#EEF2EE] px-4 py-3 text-[15px] leading-[1.62] whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                    <span className="mt-1.5 px-1 text-[11px] text-[#6B776D] dark:text-[#869489] tabular-nums">
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                );
              }

              const showTypingDots = isStreaming && isLast && message.content.length === 0;

              return (
                <div key={message.id} className="flex items-start gap-3 sm:gap-3.5 animate-hearth-in">
                  <CompanionAvatar companion={companion} sizeClass="w-8 h-8 mt-0.5" />
                  <div className="min-w-0 max-w-[88%] sm:max-w-[82%]">
                    <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] px-4 sm:px-5 py-3.5 text-[15px] leading-[1.7] text-[#1D241E] dark:text-[#E8EDE9] whitespace-pre-wrap break-words">
                      {showTypingDots ? (
                        <div className="flex items-center gap-1.5 py-1.5" aria-label={`${companion.name} is replying`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#556157] dark:bg-[#9AA69D] typing-dot" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#556157] dark:bg-[#9AA69D] typing-dot" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#556157] dark:bg-[#9AA69D] typing-dot" />
                        </div>
                      ) : (
                        message.content
                      )}
                    </div>

                    {!showTypingDots && message.content.length > 0 && (
                      <div className="mt-1.5 px-1 flex items-center gap-3 text-[11px] text-[#6B776D] dark:text-[#869489]">
                        <span className="tabular-nums">
                          {companion.name} · {formatTime(message.timestamp)}
                        </span>
                        {speechSupported && !(isStreaming && isLast) && (
                          <button
                            type="button"
                            onClick={() => toggleSpeak(message.id, message.content)}
                            className="inline-flex items-center gap-1 hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors"
                          >
                            {isSpeaking ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5" />
                                Stop reading
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                Listen
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Gentle starters when beginning a fresh chat */}
            {!hasUserMessages && !isStreaming && (
              <div className="pt-2 pl-11 sm:pl-[46px]">
                <p className="text-xs text-[#556157] dark:text-[#9AA69D] mb-2.5">
                  If it&apos;s hard to start, you can tap one of these:
                </p>
                <div className="flex flex-wrap gap-2">
                  {companion.starters.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => handleSubmit(starter)}
                      className="px-3.5 py-2 rounded-lg text-left text-sm bg-[#ECEFE9] dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] text-[#2C372E] dark:text-[#DCE5DE] hover:bg-white dark:hover:bg-[#232C27] hover:border-[#9EB0A3] dark:hover:border-[#496154] transition-colors"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Real API error state */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-[#F9F0F0] dark:bg-[#291E1E] border border-[#E6CACA] dark:border-[#4E3131] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#7A2D2D] dark:text-[#EBB2B2]"
              >
                <p>{errorMessage}</p>
                <button
                  type="button"
                  onClick={onRetryLast}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#3A2929] border border-[#E6CACA] dark:border-[#5D3A3A] text-[#7A2D2D] dark:text-[#F2CECE] hover:bg-[#FDF7F7] dark:hover:bg-[#473232] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Try again
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="px-4 sm:px-6 pt-2 pb-4 bg-[#F6F7F4] dark:bg-[#121614] shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-2 rounded-2xl bg-white dark:bg-[#1A201D] border border-[#CFD6CA] dark:border-[#2C3731] focus-within:border-[#355E4B] dark:focus-within:border-[#73A98F] p-2 transition-colors">
              {dictationSupported && (
                <button
                  type="button"
                  onClick={toggleDictation}
                  aria-label={isListening ? 'Stop voice input' : 'Speak your message'}
                  title={isListening ? 'Stop voice input' : 'Speak your message'}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    isListening
                      ? 'bg-[#9B3B3B] text-white'
                      : 'text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#242C28]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={4000}
                placeholder={`Tell ${companion.name} what's on your mind…`}
                className="flex-1 min-h-[40px] max-h-40 py-2 px-2 bg-transparent text-[15px] leading-relaxed text-[#1D241E] dark:text-[#EEF2EE] placeholder:text-[#7E8980] dark:placeholder:text-[#6D7970] resize-none focus:outline-none"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  aria-label="Stop response"
                  className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#ECEFE9] dark:bg-[#28332D] text-[#1D241E] dark:text-[#EEF2EE] hover:bg-[#DFE4DB] dark:hover:bg-[#324039] transition-colors shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  disabled={!draft.trim()}
                  aria-label="Send message"
                  className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#355E4B] dark:bg-[#73A98F] text-white dark:text-[#111714] hover:bg-[#294A3B] dark:hover:bg-[#82B79D] disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="mt-2 px-1 flex items-center justify-between gap-2 text-[11px] text-[#6B776D] dark:text-[#869489]">
              <span>
                {isListening
                  ? 'Listening… tap the microphone again to pause.'
                  : 'Private on this device · Shift+Enter for a new line'}
              </span>
              <button
                type="button"
                onClick={onOpenSupport}
                className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap shrink-0"
              >
                Need immediate help?
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

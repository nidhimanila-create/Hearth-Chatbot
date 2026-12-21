import { COMPANION_MAP } from '../data/companions';
import type { ChatMessage, CompanionRoleId, ConversationThread, SupportStyle } from '../types';

const THREADS_KEY = 'hearth_threads_v1';
const USER_NAME_KEY = 'hearth_user_name_v1';
const THEME_KEY = 'hearth_theme_v1';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createNewThread(
  companionId: CompanionRoleId,
  supportStyle: SupportStyle = 'comfort'
): ConversationThread {
  const companion = COMPANION_MAP[companionId];
  const now = new Date().toISOString();
  const opening: ChatMessage = {
    id: createId(),
    role: 'assistant',
    content: companion.openingMessage,
    timestamp: now,
  };
  return {
    id: createId(),
    companionId,
    supportStyle,
    title: `Talk with ${companion.name}`,
    messages: [opening],
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveThreadTitle(messages: ChatMessage[], companionName: string): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.content.trim().length > 0);
  if (!firstUser) return `Talk with ${companionName}`;
  const clean = firstUser.content.replace(/\s+/g, ' ').trim();
  if (clean.length <= 44) return clean;
  return `${clean.slice(0, 42).trimEnd()}…`;
}

export function loadThreads(): ConversationThread[] {
  try {
    const raw = window.localStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is ConversationThread => {
        return (
          t &&
          typeof t.id === 'string' &&
          typeof t.companionId === 'string' &&
          t.companionId in COMPANION_MAP &&
          Array.isArray(t.messages)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch {
    return [];
  }
}

export function saveThreads(threads: ConversationThread[]): void {
  try {
    window.localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadUserName(): string {
  try {
    return window.localStorage.getItem(USER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveUserName(name: string): void {
  try {
    const cleaned = name.trim().slice(0, 40);
    if (cleaned) {
      window.localStorage.setItem(USER_NAME_KEY, cleaned);
    } else {
      window.localStorage.removeItem(USER_NAME_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function formatTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function exportThreadAsText(thread: ConversationThread): void {
  const companion = COMPANION_MAP[thread.companionId];
  const header = [
    `Hearth — Conversation with ${companion.name} (${companion.roleLabel})`,
    `Date: ${new Date(thread.createdAt).toLocaleString()}`,
    '------------------------------------------------------------',
    '',
  ].join('\n');

  const body = thread.messages
    .map((m) => {
      const speaker = m.role === 'user' ? 'You' : companion.name;
      return `${speaker} (${formatTime(m.timestamp)}):\n${m.content}\n`;
    })
    .join('\n');

  const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hearth-${companion.id}-${thread.createdAt.slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type CompanionRoleId = 'sister' | 'brother' | 'mother' | 'father' | 'friend';

export type SupportStyle = 'listen' | 'comfort' | 'reflect';

export interface CompanionProfile {
  id: CompanionRoleId;
  roleLabel: string;
  name: string;
  tagline: string;
  presence: string;
  description: string;
  avatarUrl: string;
  initials: string;
  accentFallbackBg: string;
  openingMessage: string;
  starters: string[];
  goodFor: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ConversationThread {
  id: string;
  companionId: CompanionRoleId;
  supportStyle: SupportStyle;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

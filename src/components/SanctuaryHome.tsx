import { useState } from 'react';
import { ArrowRight, Moon, Sun, Trash2, Wind } from 'lucide-react';
import { COMPANIONS, COMPANION_MAP } from '../data/companions';
import type { CompanionRoleId, ConversationThread } from '../types';
import { formatRelativeDate } from '../utils/storage';
import { CompanionAvatar } from './CompanionAvatar';

interface SanctuaryHomeProps {
  threads: ConversationThread[];
  userName: string;
  theme: 'light' | 'dark';
  onUpdateUserName: (name: string) => void;
  onSelectCompanion: (companionId: CompanionRoleId) => void;
  onOpenThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onOpenBreathing: () => void;
  onOpenSupport: () => void;
  onToggleTheme: () => void;
}

export function SanctuaryHome({
  threads,
  userName,
  theme,
  onUpdateUserName,
  onSelectCompanion,
  onOpenThread,
  onDeleteThread,
  onOpenBreathing,
  onOpenSupport,
  onToggleTheme,
}: SanctuaryHomeProps) {
  const [nameDraft, setNameDraft] = useState(userName);

  const handleStartTalking = () => {
    if (threads.length > 0) {
      onOpenThread(threads[0].id);
    } else {
      const section = document.getElementById('companions');
      if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleNameBlur = () => {
    onUpdateUserName(nameDraft);
  };

  const savedThreadsWithMessages = threads.filter(
    (t) => t.messages.some((m) => m.role === 'user')
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] dark:bg-[#121614] text-[#1D241E] dark:text-[#EEF2EE] transition-colors duration-200">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#F6F7F4]/90 dark:bg-[#121614]/90 backdrop-blur-md border-b border-[#DCE1D8]/80 dark:border-[#28312C]/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-medium tracking-tight text-[#1D241E] dark:text-[#EEF2EE] whitespace-nowrap shrink-0"
          >
            Hearth
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#556157] dark:text-[#9AA69D]">
            <a
              href="#companions"
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap shrink-0"
            >
              Companions
            </a>
            <a
              href="#history"
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap shrink-0"
            >
              Conversations
            </a>
            <button
              type="button"
              onClick={onOpenBreathing}
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap shrink-0"
            >
              Breathe
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap shrink-0"
            >
              Support
            </button>
          </nav>

          <button
            type="button"
            onClick={handleStartTalking}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#355E4B] dark:bg-[#73A98F] text-white dark:text-[#111714] hover:bg-[#294A3B] dark:hover:bg-[#82B79D] transition-colors whitespace-nowrap shrink-0"
          >
            {savedThreadsWithMessages.length > 0 ? 'Continue talking' : 'Start talking'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
          <div className="max-w-3xl">
            <p className="text-sm text-[#556157] dark:text-[#9AA69D]">
              A quiet space to talk · Private on your device
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4.4vw,3.6rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[#1D241E] dark:text-[#EEF2EE] text-balance">
              You don&apos;t have to sit with heavy feelings alone.
            </h1>
            <p className="mt-5 text-base sm:text-lg leading-[1.68] text-[#4C584E] dark:text-[#A8B4AA] max-w-2xl">
              When you feel sad, lonely, or simply don&apos;t have anyone to turn to right now,
              choose the voice that feels safest—a sister, brother, mother, father, or close
              friend—and say whatever is on your heart.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-end gap-4 max-w-lg">
              <div className="flex-1">
                <label
                  htmlFor="user-name-input"
                  className="block text-xs font-medium text-[#556157] dark:text-[#9AA69D] mb-1.5"
                >
                  What should they call you? (optional)
                </label>
                <input
                  id="user-name-input"
                  type="text"
                  maxLength={40}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={handleNameBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onUpdateUserName(nameDraft);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="First name, nickname, or leave blank"
                  className="w-full h-11 px-3.5 rounded-lg bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] text-sm text-[#1D241E] dark:text-[#EEF2EE] placeholder:text-[#7E8980] dark:placeholder:text-[#6C776F] focus:border-[#355E4B] dark:focus:border-[#73A98F] focus:outline-none transition-colors"
                />
              </div>
              <a
                href="#companions"
                className="h-11 px-5 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium bg-[#355E4B] dark:bg-[#73A98F] text-white dark:text-[#111714] hover:bg-[#294A3B] dark:hover:bg-[#82B79D] transition-colors whitespace-nowrap shrink-0"
              >
                Choose who to talk to
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* Companions Grid (harmonious 3x2 grid) */}
        <section id="companions" className="max-w-6xl mx-auto px-5 sm:px-8 pb-16 sm:pb-20 scroll-mt-20">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-t border-[#DCE1D8] dark:border-[#28312C] pt-10 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1D241E] dark:text-[#EEF2EE]">
                Who would you like beside you?
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#556157] dark:text-[#9AA69D]">
                Every companion listens differently. You can switch roles anytime.
              </p>
            </div>
            <span className="text-xs text-[#556157] dark:text-[#9AA69D]">
              5 companions · Available anytime
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {COMPANIONS.map((companion) => (
              <article
                key={companion.id}
                className="group flex flex-col justify-between rounded-2xl bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] p-6 transition-colors duration-200 hover:border-[#9EB0A3] dark:hover:border-[#496154]"
              >
                <div>
                  <div className="flex items-center gap-4">
                    <CompanionAvatar companion={companion} sizeClass="w-16 h-16" />
                    <div className="min-w-0">
                      <p className="text-xs text-[#556157] dark:text-[#9AA69D]">
                        {companion.roleLabel}
                        <span aria-hidden="true" className="mx-1.5">
                          ·
                        </span>
                        {companion.presence.split(',')[0]}
                      </p>
                      <h3 className="mt-0.5 font-display text-2xl font-medium text-[#1D241E] dark:text-[#EEF2EE] truncate">
                        {companion.name}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-4 text-sm font-medium text-[#2F4337] dark:text-[#C5D8CD]">
                    {companion.tagline}
                  </p>
                  <p className="mt-2 text-sm leading-[1.65] text-[#556157] dark:text-[#9AA69D]">
                    {companion.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#ECEFE9] dark:border-[#242C28] flex flex-col gap-3">
                  <p className="text-xs text-[#556157] dark:text-[#9AA69D]">
                    Helpful for: {companion.goodFor}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectCompanion(companion.id)}
                    className="w-full h-11 px-4 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium bg-[#ECEFE9] dark:bg-[#242C28] text-[#1D241E] dark:text-[#EEF2EE] hover:bg-[#355E4B] hover:text-white dark:hover:bg-[#73A98F] dark:hover:text-[#111714] transition-colors whitespace-nowrap"
                  >
                    Talk with {companion.name}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </article>
            ))}

            {/* 6th Balanced Calm Utility Card */}
            <article className="flex flex-col justify-between rounded-2xl bg-[#ECEFE9]/75 dark:bg-[#161B18] border border-[#DCE1D8] dark:border-[#28312C] p-6">
              <div>
                <div className="w-12 h-12 rounded-full bg-white dark:bg-[#1E2622] border border-[#DCE1D8] dark:border-[#2C3731] flex items-center justify-center text-[#355E4B] dark:text-[#73A98F]">
                  <Wind className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-medium text-[#1D241E] dark:text-[#EEF2EE]">
                  Not ready to type yet?
                </h3>
                <p className="mt-2.5 text-sm leading-[1.65] text-[#556157] dark:text-[#9AA69D]">
                  Sometimes finding words is the hardest part. You can slow down with a quiet
                  breathing pause first, or reach out to free, confidential human support anytime.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#DCE1D8] dark:border-[#28312C] flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onOpenBreathing}
                  className="w-full h-11 px-4 rounded-lg text-sm font-medium bg-white dark:bg-[#1E2622] border border-[#DCE1D8] dark:border-[#2C3731] text-[#1D241E] dark:text-[#EEF2EE] hover:border-[#9EB0A3] dark:hover:border-[#496154] transition-colors whitespace-nowrap"
                >
                  Take a quiet breath
                </button>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="w-full h-10 px-4 rounded-lg text-sm font-medium text-[#355E4B] dark:text-[#73A98F] hover:bg-white/60 dark:hover:bg-[#1E2622]/70 transition-colors whitespace-nowrap"
                >
                  View real-world helplines
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Recent Conversations */}
        <section id="history" className="max-w-6xl mx-auto px-5 sm:px-8 pb-20 scroll-mt-20">
          <div className="border-t border-[#DCE1D8] dark:border-[#28312C] pt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1D241E] dark:text-[#EEF2EE]">
                Your past conversations
              </h2>
              <p className="text-xs text-[#556157] dark:text-[#9AA69D]">
                Stored privately in this browser
              </p>
            </div>

            {savedThreadsWithMessages.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] px-6 py-10 text-center">
                <p className="text-sm text-[#556157] dark:text-[#9AA69D]">
                  When you start talking with a companion, your conversations will stay quietly
                  saved here so you can return to them anytime.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] divide-y divide-[#ECEFE9] dark:divide-[#242C28]">
                {savedThreadsWithMessages.slice(0, 6).map((thread) => {
                  const companion = COMPANION_MAP[thread.companionId];
                  const userMsgCount = thread.messages.filter((m) => m.role === 'user').length;
                  return (
                    <div
                      key={thread.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F9FAF8] dark:hover:bg-[#1F2622] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenThread(thread.id)}
                        className="flex items-center gap-4 min-w-0 flex-1 text-left"
                      >
                        <CompanionAvatar companion={companion} sizeClass="w-11 h-11" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1D241E] dark:text-[#EEF2EE] truncate">
                            {thread.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#556157] dark:text-[#9AA69D] tabular-nums">
                            {companion.roleLabel} · {companion.name}
                            <span aria-hidden="true" className="mx-1.5">
                              ·
                            </span>
                            {userMsgCount} {userMsgCount === 1 ? 'note' : 'notes'}
                            <span aria-hidden="true" className="mx-1.5">
                              ·
                            </span>
                            {formatRelativeDate(thread.updatedAt)}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteThread(thread.id)}
                        aria-label={`Delete conversation ${thread.title}`}
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-[#7E8980] hover:text-[#9B3B3B] dark:hover:text-[#E58A8A] hover:bg-[#F3ECEC] dark:hover:bg-[#2F2121] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE1D8] dark:border-[#28312C] bg-[#F6F7F4] dark:bg-[#121614]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#556157] dark:text-[#9AA69D]">
          <p>Hearth · Conversations stay privately on this device</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenBreathing}
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap"
            >
              Take a breath
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap"
            >
              Support resources
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#1D241E] dark:hover:text-[#EEF2EE] transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Daylight
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Evening
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

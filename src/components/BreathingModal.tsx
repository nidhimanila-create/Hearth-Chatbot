import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface BreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PHASES = [
  { label: 'Breathe in', hint: 'Softly through your nose', seconds: 4, scale: 1.24 },
  { label: 'Hold', hint: 'Let your shoulders drop', seconds: 4, scale: 1.24 },
  { label: 'Breathe out', hint: 'Slowly through your mouth', seconds: 6, scale: 0.84 },
];

interface BreathState {
  phaseIndex: number;
  secondsLeft: number;
  completedCycles: number;
}

const INITIAL_STATE: BreathState = {
  phaseIndex: 0,
  secondsLeft: PHASES[0].seconds,
  completedCycles: 0,
};

export function BreathingModal({ isOpen, onClose }: BreathingModalProps) {
  const [breath, setBreath] = useState<BreathState>(INITIAL_STATE);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setBreath(INITIAL_STATE);
    setIsRunning(true);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const timer = window.setInterval(() => {
      setBreath((prev) => {
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }
        const nextIndex = (prev.phaseIndex + 1) % PHASES.length;
        return {
          phaseIndex: nextIndex,
          secondsLeft: PHASES[nextIndex].seconds,
          completedCycles: nextIndex === 0 ? prev.completedCycles + 1 : prev.completedCycles,
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, isRunning]);

  if (!isOpen) return null;

  const currentPhase = PHASES[breath.phaseIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141915]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="breathing-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] p-6 sm:p-8 shadow-xl animate-hearth-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="breathing-modal-title"
              className="font-display text-2xl font-medium text-[#1D241E] dark:text-[#EEF2EE]"
            >
              Take a quiet breath
            </h2>
            <p className="mt-1 text-sm text-[#556157] dark:text-[#9AA69D]">
              Follow the gentle circle for a moment whenever things feel heavy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close breathing exercise"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#242C28] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="my-10 flex flex-col items-center justify-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <div
              className="w-36 h-36 rounded-full bg-[#355E4B]/12 dark:bg-[#73A98F]/16 flex items-center justify-center"
              style={{
                transform: `scale(${currentPhase.scale})`,
                transition: `transform ${currentPhase.seconds}s cubic-bezier(0.37, 0, 0.63, 1)`,
              }}
            >
              <div className="w-24 h-24 rounded-full bg-[#355E4B]/18 dark:bg-[#73A98F]/24 flex items-center justify-center">
                <span className="font-display text-3xl tabular-nums text-[#1D241E] dark:text-[#EEF2EE]">
                  {breath.secondsLeft}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="font-display text-xl text-[#1D241E] dark:text-[#EEF2EE]">
              {currentPhase.label}
            </p>
            <p className="mt-1 text-sm text-[#556157] dark:text-[#9AA69D]">
              {currentPhase.hint}
            </p>
            {breath.completedCycles > 0 && (
              <p className="mt-3 text-xs text-[#556157] dark:text-[#9AA69D] tabular-nums">
                {breath.completedCycles} {breath.completedCycles === 1 ? 'cycle' : 'cycles'} completed
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            className="px-5 py-2.5 rounded-lg text-sm font-medium bg-[#ECEFE9] dark:bg-[#242C28] text-[#1D241E] dark:text-[#EEF2EE] hover:bg-[#E1E6DC] dark:hover:bg-[#2E3833] transition-colors whitespace-nowrap shrink-0"
          >
            {isRunning ? 'Pause' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg text-sm font-medium bg-[#355E4B] dark:bg-[#73A98F] text-white dark:text-[#111714] hover:bg-[#294A3B] dark:hover:bg-[#82B79D] transition-colors whitespace-nowrap shrink-0"
          >
            Back to conversation
          </button>
        </div>
      </div>
    </div>
  );
}

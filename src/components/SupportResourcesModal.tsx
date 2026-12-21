import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { CRISIS_RESOURCES } from '../data/companions';

interface SupportResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SupportResourcesModal({ isOpen, onClose }: SupportResourcesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141915]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-resources-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#1A201D] border border-[#DCE1D8] dark:border-[#28312C] p-6 sm:p-8 shadow-xl animate-hearth-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="support-resources-title"
              className="font-display text-2xl font-medium text-[#1D241E] dark:text-[#EEF2EE]"
            >
              Support helplines in India
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#556157] dark:text-[#9AA69D]">
              Hearth is here to keep you company whenever you feel lonely, though it isn&apos;t a
              substitute for professional care or emergency support. If things feel unsafe or too
              heavy to carry alone, caring people across India are ready to listen right now.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support resources"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#556157] dark:text-[#9AA69D] hover:bg-[#ECEFE9] dark:hover:bg-[#242C28] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 divide-y divide-[#DCE1D8] dark:divide-[#28312C]">
          {CRISIS_RESOURCES.map((item) => (
            <div key={item.service} className="py-4 first:pt-2 last:pb-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-base font-semibold text-[#1D241E] dark:text-[#EEF2EE]">
                  {item.service}
                </p>
                <span className="text-xs text-[#556157] dark:text-[#9AA69D]">{item.region}</span>
              </div>
              <p className="mt-1 text-sm font-medium text-[#355E4B] dark:text-[#73A98F] tabular-nums">
                {item.contact}
              </p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="text-sm text-[#556157] dark:text-[#9AA69D]">{item.detail}</p>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#355E4B] dark:text-[#73A98F] hover:underline whitespace-nowrap shrink-0"
                >
                  Visit
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg text-sm font-medium bg-[#355E4B] dark:bg-[#73A98F] text-white dark:text-[#111714] hover:bg-[#294A3B] dark:hover:bg-[#82B79D] transition-colors whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Volume2, Check, X, Code2, Sparkles } from 'lucide-react';
import type { PendingConfirmation } from '../types/shop';
import { speakText } from '../utils/mediaAndAudio';

interface ConfirmationBoardProps {
  pending: PendingConfirmation;
  isCommitting: boolean;
  onConfirm: () => void;
  onReject: () => void;
  onDismiss: () => void;
}

export function ConfirmationBoard({
  pending,
  isCommitting,
  onConfirm,
  onReject,
  onDismiss,
}: ConfirmationBoardProps) {
  const [showJson, setShowJson] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handlePlayVoice = async () => {
    setIsSpeaking(true);
    try {
      await speakText(pending.simpleText);
    } finally {
      setIsSpeaking(false);
    }
  };

  return (
    <section
      aria-label="HisabSnap Manager Response"
      className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm transition-all"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="text-stone-900 font-semibold">{pending.agentName}</span>
          <span aria-hidden="true">·</span>
          <span>Agent #{pending.agentId}</span>
          <span aria-hidden="true">·</span>
          <span>{pending.detectedLanguage}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayVoice}
            disabled={isSpeaking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5 text-amber-600" />
            <span>{isSpeaking ? 'Bol raha hai...' : 'Suno'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5 text-stone-500" />
            <span>{showJson ? 'JSON Chhupao' : 'JSON Dekho'}</span>
          </button>

          {!pending.needsConfirmation && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close response"
              className="p-2 min-h-[38px] min-w-[38px] rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-start">
        {pending.imagePreviewUrl && (
          <img
            src={pending.imagePreviewUrl}
            alt="Scanned shop photo"
            referrerPolicy="no-referrer"
            className="w-full md:w-44 h-32 object-cover rounded-xl border border-stone-200 shrink-0"
          />
        )}

        <div className="flex-1 min-w-0 space-y-3">
          <p className="text-base md:text-lg font-medium text-stone-900 leading-relaxed">
            {pending.simpleText}
          </p>

          {showJson && (
            <pre className="bg-stone-950 text-amber-100 rounded-xl p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
              {JSON.stringify(pending.jsonPayload, null, 2)}
            </pre>
          )}
        </div>
      </div>

      {pending.needsConfirmation && (
        <div className="mt-4 pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <span className="text-sm font-medium text-stone-600">
            One-Tap Confirm — Bina typing ke pakka karein:
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onConfirm}
              disabled={isCommitting}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{isCommitting ? 'Save ho raha hai...' : 'Haan, Sahi Hai'}</span>
            </button>

            <button
              type="button"
              onClick={onReject}
              disabled={isCommitting}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <X className="w-4 h-4" />
              <span>Nahi, Galat Hai</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

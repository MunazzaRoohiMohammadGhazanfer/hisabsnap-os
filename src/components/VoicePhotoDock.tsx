import { useRef, useState } from 'react';
import { Mic, MicOff, Camera, BookOpenCheck, PackageSearch, Loader2, Globe2 } from 'lucide-react';
import type { SupportedLanguage } from '../types/shop';
import { blobToBase64 } from '../utils/mediaAndAudio';

const LANGUAGES: SupportedLanguage[] = [
  'Hindi',
  'Marathi',
  'English',
  'Tamil',
  'Telugu',
  'Bengali',
  'Gujarati',
  'Punjabi',
  'Odia',
  'Assamese',
  'Urdu',
  'Malayalam',
  'Kannada',
];

const QUICK_VOICE_CHIPS = [
  {
    label: 'Ramesh ne 500 ka chawal liya, udhaar pe likh de',
    tag: 'Voice Hisaab',
  },
  {
    label: 'PhonePe pe 500 aaya hai. Ye Ramesh ka udhaar tha? Kaat du?',
    tag: 'UPI Match',
  },
  {
    label: '2 Maggi plus 1 Chai plus 1 Dudh ka bill banao',
    tag: 'Bill Maker',
  },
  {
    label: 'Raju aaj nahi aaya, chutti likh de',
    tag: 'Chutti Agent',
  },
  {
    label: 'Ramesh, Suresh aur Raju ka sabse chhota delivery route batao',
    tag: 'Delivery Route',
  },
  {
    label: 'HisabSnap Suno, kal light bill aur parso rent batao',
    tag: 'Bill Alarm',
  },
];

interface VoicePhotoDockProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  isBusy: boolean;
  onVoiceUtterance: (utterance: string) => void;
  onVoiceAudio: (audioBase64: string, mimeType: string) => void;
  onDiaryPhoto: (imageBase64: string, mimeType: string, previewUrl: string) => void;
  onShelfPhoto: (imageBase64: string, mimeType: string, previewUrl: string) => void;
  onUseSampleDiary: () => void;
  onUseSampleShelf: () => void;
}

export function VoicePhotoDock({
  language,
  onLanguageChange,
  isBusy,
  onVoiceUtterance,
  onVoiceAudio,
  onDiaryPhoto,
  onShelfPhoto,
  onUseSampleDiary,
  onUseSampleShelf,
}: VoicePhotoDockProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const diaryInputRef = useRef<HTMLInputElement | null>(null);
  const shelfInputRef = useRef<HTMLInputElement | null>(null);

  const startVoiceRecording = async () => {
    setMicError(null);
    setLiveTranscript('');

    // Start browser speech recognition if available for instant visual transcript
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    let capturedSpeech = '';
    if (typeof SpeechRec === 'function') {
      try {
        const rec = new (SpeechRec as new () => {
          lang: string;
          interimResults: boolean;
          continuous: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        })();
        rec.lang = language === 'English' ? 'en-IN' : 'hi-IN';
        rec.interimResults = true;
        rec.continuous = true;
        rec.onresult = (event) => {
          const text = Array.from(event.results)
            .map((r) => r[0]?.transcript || '')
            .join(' ')
            .trim();
          capturedSpeech = text;
          setLiveTranscript(text);
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // Fallback solely to MediaRecorder
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (capturedSpeech.trim()) {
          onVoiceUtterance(capturedSpeech.trim());
          return;
        }
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size > 0) {
          const { base64, mimeType } = await blobToBase64(audioBlob);
          onVoiceAudio(base64, mimeType);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      if (recognitionRef.current) {
        setIsRecording(true);
      } else {
        setMicError('Mic permission nahi mila. Neeche bole hue quick voice buttons dabao, Seth ji.');
      }
    }
  };

  const stopVoiceRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (liveTranscript.trim()) {
      onVoiceUtterance(liveTranscript.trim());
    }
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'diary' | 'shelf'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    const { base64, mimeType } = await blobToBase64(file);
    if (kind === 'diary') {
      onDiaryPhoto(base64, mimeType, previewUrl);
    } else {
      onShelfPhoto(base64, mimeType, previewUrl);
    }
    e.target.value = '';
  };

  return (
    <section
      aria-label="Photo and Voice Command Dock"
      className="bg-white border border-stone-200 rounded-2xl p-4 md:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <span className="font-semibold text-stone-900">Sirf Photo + Voice</span>
          <span aria-hidden="true">·</span>
          <span>No Typing Needed</span>
          <span aria-hidden="true">·</span>
          <span>13 Indian Languages</span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
          <Globe2 className="w-4 h-4 text-amber-600" />
          <span className="sr-only">Language</span>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
            className="bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 cursor-pointer"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Primary Photo + Voice Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
          disabled={isBusy}
          className={`flex items-center justify-center gap-3 px-5 py-4 min-h-[56px] rounded-xl font-semibold text-sm transition-all cursor-pointer whitespace-nowrap ${
            isRecording
              ? 'bg-red-600 hover:bg-red-700 text-white shadow-md'
              : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
          } disabled:opacity-60`}
        >
          {isBusy ? (
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
          ) : isRecording ? (
            <MicOff className="w-5 h-5 shrink-0" />
          ) : (
            <Mic className="w-5 h-5 shrink-0" />
          )}
          <span>
            {isBusy
              ? 'HisabSnap sun raha hai...'
              : isRecording
                ? 'Bolna Band Karein (Send)'
                : 'HisabSnap, Suno (Bolo)'}
          </span>
        </button>

        <div className="flex items-stretch gap-2">
          <input
            ref={diaryInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e, 'diary')}
          />
          <button
            type="button"
            onClick={() => diaryInputRef.current?.click()}
            disabled={isBusy}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[56px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Diary Photo</span>
          </button>
          <button
            type="button"
            onClick={onUseSampleDiary}
            disabled={isBusy}
            title="Scan Sample Diary Photo"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-3 min-h-[56px] rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <BookOpenCheck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Sample</span>
          </button>
        </div>

        <div className="flex items-stretch gap-2">
          <input
            ref={shelfInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e, 'shelf')}
          />
          <button
            type="button"
            onClick={() => shelfInputRef.current?.click()}
            disabled={isBusy}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[56px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <PackageSearch className="w-4 h-4 shrink-0" />
            <span>Shelf Scan</span>
          </button>
          <button
            type="button"
            onClick={onUseSampleShelf}
            disabled={isBusy}
            title="Scan Sample Kirana Shelf"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-3 min-h-[56px] rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <span>Sample</span>
          </button>
        </div>
      </div>

      {liveTranscript && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-sm text-amber-950">
          <span className="font-semibold">Aapne bola:</span> {liveTranscript}
        </div>
      )}

      {micError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs text-red-700">
          {micError}
        </div>
      )}

      {/* One-Tap Voice Triggers (Zero Typing!) */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-stone-500">
          Ek Tap me Voice Command Try Karein (Bina Typing):
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_VOICE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isBusy}
              onClick={() => onVoiceUtterance(chip.label)}
              className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg bg-stone-50 hover:bg-amber-50 border border-stone-200 hover:border-amber-300 text-left text-xs text-stone-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Mic className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="font-medium truncate max-w-[260px] sm:max-w-none">"{chip.label}"</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

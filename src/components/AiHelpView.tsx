import { useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Camera,
  Send,
  Volume2,
  Check,
  X,
  Lock,
  BellRing,
  MapPin,
  Calculator,
  Loader2,
  Headset,
  Globe2,
} from 'lucide-react';
import type { AiHelpMessage, PendingConfirmation, ShopState, SupportedLanguage } from '../types/shop';
import { blobToBase64, speakText } from '../utils/mediaAndAudio';

const LANGUAGES: SupportedLanguage[] = [
  'Hindi',
  'Marathi',
  'English',
  'Tamil',
  'Telugu',
  'Bengali',
  'Gujarati',
  'Punjabi',
  'Kannada',
  'Odia',
  'Assamese',
  'Urdu',
  'Malayalam',
];

const HELP_CARDS = [
  'Ramesh ka udhaar kitna bacha hai?',
  'Aaj ka hisaab batao',
  'Maggi khatam hai, kya mangau?',
  'Kal ka bill / rent kab hai?',
  'Raju ki chutti kitni hui?',
];

interface AiHelpViewProps {
  shopState: ShopState;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onCommitAction: (actionType: string, proposedData: Record<string, unknown>) => Promise<void>;
}

export function AiHelpView({
  shopState,
  onLanguageChange,
  onCommitAction,
}: AiHelpViewProps) {
  const [languageLock, setLanguageLock] = useState(true);
  const [textInput, setTextInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const totalUdhaarBaki = shopState.customers.reduce((sum, c) => sum + c.udhaarBalance, 0);
  const netProfit = shopState.todaySale - shopState.dukaanKharcha;
  const totalStaffPayable = shopState.staff.reduce(
    (sum, st) => sum + Math.max(0, st.baseSalary - st.chuttiDays * st.perDayDeduction - st.advanceTaken),
    0
  );

  const [messages, setMessages] = useState<AiHelpMessage[]>([
    {
      id: 'help-welcome',
      sender: 'manager',
      language: shopState.language,
      agentId: 38,
      agentName: 'AI Customer Care Agent',
      text: `Namaste Seth ji! Main HisabSnap AI Help hoon. Aaj ki bikri ₹${shopState.todaySale.toLocaleString('en-IN')} hai aur kul udhaar ₹${totalUdhaarBaki.toLocaleString('en-IN')} baki hai. Bolo ya photo bhejo — main turant hisaab, stock, alarm ya map bataunga.`,
      jsonPayload: {
        agent: 'AI Customer Care Agent',
        wake_word: 'HisabSnap, Suno',
        os: 'Shop OS',
        language_lock: true,
        language: shopState.language,
        summary: {
          daily_sale: shopState.todaySale,
          udhaar_total: totalUdhaarBaki,
          profit: netProfit,
          worker_salary_total: totalStaffPayable,
        },
      },
      timestamp: 'Now',
    },
  ]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const sendHelpRequest = async (payload: {
    utterance?: string;
    audioBase64?: string;
    audioMimeType?: string;
    imageBase64?: string;
    imageMimeType?: string;
    previewUrl?: string;
  }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/agent/ai-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          utterance: payload.utterance,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          imageBase64: payload.imageBase64,
          imageMimeType: payload.imageMimeType,
          preferredLanguage: shopState.language,
          languageLock,
        }),
      });
      const data = (await res.json()) as {
        transcript?: string;
        agentId?: number;
        agentName?: string;
        detectedLanguage?: string;
        simpleText?: string;
        needsConfirmation?: boolean;
        actionType?: PendingConfirmation['actionType'];
        proposedData?: Record<string, unknown>;
        jsonPayload?: Record<string, unknown>;
        error?: string;
      };

      if (!res.ok || data.error) {
        throw new Error(data.error || 'AI Help request failed');
      }

      const now = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const userMsgText =
        payload.utterance ||
        data.transcript ||
        (payload.imageBase64 ? 'Photo bheja hai — padh ke hisaab batao' : 'Voice message');

      const replyText = data.simpleText || 'Samajh nahi aaya, ek baar phir bolo, Seth ji.';

      setMessages((prev) => [
        ...prev,
        {
          id: `sk-${Date.now()}`,
          sender: 'shopkeeper',
          text: userMsgText,
          language: shopState.language,
          imagePreviewUrl: payload.previewUrl,
          timestamp: now,
        },
        {
          id: `mgr-${Date.now() + 1}`,
          sender: 'manager',
          text: replyText,
          language: data.detectedLanguage || shopState.language,
          agentId: data.agentId || 38,
          agentName: data.agentName || 'AI Customer Care Agent',
          needsConfirmation: Boolean(data.needsConfirmation),
          actionType: data.actionType || 'info_only',
          proposedData: data.proposedData || {},
          jsonPayload: data.jsonPayload || {},
          timestamp: now,
        },
      ]);

      speakText(replyText);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'manager',
          text:
            err instanceof Error
              ? err.message
              : 'Samajh nahi aaya, ek baar phir bolo, Seth ji.',
          language: shopState.language,
          agentId: 38,
          agentName: 'AI Customer Care Agent',
          timestamp: 'Now',
        },
      ]);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleVoice = async () => {
    if (isRecording) {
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
      }
      return;
    }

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
        rec.lang = shopState.language === 'English' ? 'en-IN' : 'hi-IN';
        rec.interimResults = true;
        rec.continuous = true;
        rec.onresult = (event) => {
          capturedSpeech = Array.from(event.results)
            .map((r) => r[0]?.transcript || '')
            .join(' ')
            .trim();
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // fallback to audio blob
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (capturedSpeech.trim()) {
          sendHelpRequest({ utterance: capturedSpeech.trim() });
          return;
        }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          const { base64, mimeType } = await blobToBase64(blob);
          sendHelpRequest({ audioBase64: base64, audioMimeType: mimeType });
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      sendHelpRequest({ utterance: 'Aaj ka hisaab batao' });
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    const { base64, mimeType } = await blobToBase64(file);
    await sendHelpRequest({
      imageBase64: base64,
      imageMimeType: mimeType,
      previewUrl,
    });
    e.target.value = '';
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = textInput.trim();
    if (!cleaned || isBusy) return;
    setTextInput('');
    sendHelpRequest({ utterance: cleaned });
  };

  const handleConfirmMessage = async (msg: AiHelpMessage) => {
    if (!msg.actionType || !msg.proposedData) return;
    setIsBusy(true);
    try {
      await onCommitAction(msg.actionType, msg.proposedData);
      const okText = 'Bilkul sahi, Seth ji! Entry pakka save ho gayi hai.';
      setMessages((prev): AiHelpMessage[] => [
        ...prev.map((m) =>
          m.id === msg.id
            ? { ...m, confirmedStatus: 'confirmed' as const, needsConfirmation: false }
            : m
        ),
        {
          id: `ok-${Date.now()}`,
          sender: 'manager',
          text: okText,
          language: shopState.language,
          agentId: 38,
          agentName: 'AI Customer Care Agent',
          jsonPayload: { status: 'saved', action: msg.actionType },
          timestamp: 'Now',
        },
      ]);
      speakText(okText);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRejectMessage = (msg: AiHelpMessage) => {
    const retryText = 'Samajh nahi aaya, ek baar phir bolo, Seth ji.';
    setMessages((prev): AiHelpMessage[] => [
      ...prev.map((m) =>
        m.id === msg.id
          ? { ...m, confirmedStatus: 'rejected' as const, needsConfirmation: false }
          : m
      ),
      {
        id: `rej-${Date.now()}`,
        sender: 'manager',
        text: retryText,
        language: shopState.language,
        agentId: 38,
        agentName: 'AI Customer Care Agent',
        jsonPayload: { status: 'rejected', unclear: true },
        timestamp: 'Now',
      },
    ]);
    speakText(retryText);
  };

  const latestConfirmable = [...messages]
    .reverse()
    .find((m) => m.sender === 'manager' && m.needsConfirmation);

  return (
    <div className="space-y-6">
      {/* HEADER + LANGUAGE LOCK */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500">
              <Headset className="w-4 h-4 text-amber-600" />
              <span className="font-semibold text-stone-900">
                Agent #38 AI Customer Care · Agent #39 Hisab Voice
              </span>
              <span aria-hidden="true">·</span>
              <span>For Shopkeeper</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
              HisabSnap AI Help - Aapka Dukaan Manager
            </h1>
            <p className="text-sm sm:text-base text-stone-600">
              Bolo, Photo Bhejo, Hisab Ho Jayega - No Typing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLanguageLock((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                languageLock
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-stone-100 border-stone-200 text-stone-700'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Language Lock: {languageLock ? 'ON' : 'OFF'}</span>
            </button>

            <label className="inline-flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 min-h-[44px] text-xs font-semibold text-stone-800">
              <Globe2 className="w-4 h-4 text-amber-600" />
              <span className="sr-only">Language</span>
              <select
                value={shopState.language}
                onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* AUTO-CALCULATE LIVE SNAPSHOT */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-100">
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Daily Sale</div>
            <div className="text-lg font-bold text-stone-900 tabular-nums">
              ₹{shopState.todaySale.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Udhaar Total</div>
            <div className="text-lg font-bold text-red-700 tabular-nums">
              ₹{totalUdhaarBaki.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Profit (Sale − Kharcha)</div>
            <div className="text-lg font-bold text-emerald-700 tabular-nums">
              ₹{netProfit.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Worker Salary Payable</div>
            <div className="text-lg font-bold text-stone-900 tabular-nums">
              ₹{totalStaffPayable.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </section>

      {/* QUICK BUTTONS + VOICE + PHOTO + TEXT INPUT */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (latestConfirmable) {
                handleConfirmMessage(latestConfirmable);
              } else {
                const okReply = 'Sab hisaab pakka aur sahi hai, Seth ji! Koi naya hisaab likhna ho toh bolo ya photo bhejo.';
                setMessages((prev): AiHelpMessage[] => [
                  ...prev,
                  {
                    id: `quick-ok-${Date.now()}`,
                    sender: 'manager',
                    text: okReply,
                    language: shopState.language,
                    agentId: 38,
                    agentName: 'AI Customer Care Agent',
                    jsonPayload: { status: 'confirmed', os: 'Shop OS' },
                    timestamp: 'Now',
                  },
                ]);
                speakText(okReply);
              }
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>Haan, Sahi Hai</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (latestConfirmable) {
                handleRejectMessage(latestConfirmable);
              } else {
                const retryReply = 'Samajh nahi aaya, ek baar phir bolo, Seth ji. Kya sudhar karna hai?';
                setMessages((prev): AiHelpMessage[] => [
                  ...prev,
                  {
                    id: `quick-no-${Date.now()}`,
                    sender: 'manager',
                    text: retryReply,
                    language: shopState.language,
                    agentId: 39,
                    agentName: 'Hisab Voice Agent',
                    jsonPayload: { status: 'retry', unclear: true },
                    timestamp: 'Now',
                  },
                ]);
                speakText(retryReply);
              }
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>Nahi, Galat Hai</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleToggleVoice}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-amber-600 hover:bg-amber-700'
            } disabled:opacity-60`}
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isRecording ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
            <span>{isRecording ? 'Band Karein' : 'Voice Se Bolo'}</span>
          </button>

          <div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => photoInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>Photo Bhejo</span>
            </button>
          </div>
        </div>

        {/* Optional Text Ask Input (Voice + Photo + Text) */}
        <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Bolo ya likho (Hindi, Marathi, Tamil, English...): jaise Ramesh ne 500 ka chawal liya"
            className="flex-1 min-h-[46px] px-4 rounded-xl border border-stone-200 bg-stone-50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
          />
          <button
            type="submit"
            disabled={isBusy || !textInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Poochho</span>
          </button>
        </form>
      </section>

      {/* HELP CARDS + SMART ALARM & MAPS SHORTCUTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <Calculator className="w-4 h-4 text-amber-600" />
              <span>Help Cards — Ek Tap Me Poochho</span>
            </div>
            <div className="space-y-2">
              {HELP_CARDS.map((cardPrompt) => (
                <button
                  key={cardPrompt}
                  type="button"
                  disabled={isBusy}
                  onClick={() => sendHelpRequest({ utterance: cardPrompt })}
                  className="w-full p-3.5 min-h-[46px] rounded-xl bg-stone-50 hover:bg-amber-50 border border-stone-200 hover:border-amber-300 text-left text-sm font-semibold text-stone-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  &ldquo;{cardPrompt}&rdquo;
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>Smart Alarm & Maps Help</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  sendHelpRequest({
                    utterance: 'Light bill, rent, khatam stock aur purana udhaar reminder batao',
                  })
                }
                className="p-3 min-h-[44px] rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-left text-xs font-semibold text-stone-800 cursor-pointer flex items-center gap-2"
              >
                <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Smart Alarm: Light Bill, Rent, Stock & Udhaar</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  sendHelpRequest({
                    utterance: 'Customer address, Akola Market supplier address aur delivery route batao',
                  })
                }
                className="p-3 min-h-[44px] rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-left text-xs font-semibold text-stone-800 cursor-pointer flex items-center gap-2"
              >
                <MapPin className="w-4 h-4 text-red-600 shrink-0" />
                <span>Maps: Customer, Supplier & Delivery Route</span>
              </button>
            </div>
          </section>
        </div>

        {/* AI CUSTOMER CARE CONVERSATION & DUAL OUTPUT */}
        <section className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900">
              Dukaan Manager Conversation (Text + JSON)
            </h2>
            <span className="text-xs text-stone-500 font-medium">
              {languageLock ? `Locked to ${shopState.language}` : 'Auto-detect language'}
            </span>
          </div>

          <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  msg.sender === 'manager'
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-stone-50 border-stone-200 ml-4 sm:ml-10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-stone-600">
                    {msg.sender === 'manager'
                      ? `${msg.agentName || 'AI Customer Care Agent'} · ${msg.language}`
                      : `Seth ji · ${msg.language}`}
                  </div>

                  {msg.sender === 'manager' && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                      <span>Suno</span>
                    </button>
                  )}
                </div>

                {msg.imagePreviewUrl && (
                  <img
                    src={msg.imagePreviewUrl}
                    alt="Uploaded shop photo"
                    referrerPolicy="no-referrer"
                    className="w-40 h-28 object-cover rounded-lg border border-stone-200"
                  />
                )}

                <p className="text-sm sm:text-base font-medium text-stone-900 leading-relaxed">
                  {msg.text}
                </p>

                {msg.jsonPayload && (
                  <pre className="bg-stone-950 text-amber-100 rounded-lg p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                    {JSON.stringify(msg.jsonPayload, null, 2)}
                  </pre>
                )}

                {msg.sender === 'manager' && msg.needsConfirmation && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleConfirmMessage(msg)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Haan, Sahi Hai</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRejectMessage(msg)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Nahi, Galat Hai</span>
                    </button>
                  </div>
                )}

                {msg.confirmedStatus && (
                  <div
                    className={`text-xs font-semibold ${
                      msg.confirmedStatus === 'confirmed' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {msg.confirmedStatus === 'confirmed'
                      ? 'Confirmed & Saved'
                      : 'Rejected — Dobara Bolo'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

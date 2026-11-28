import { useEffect, useState } from 'react';
import {
  Store,
  PackageSearch,
  CalendarDays,
  MapPin,
  Headset,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { INITIAL_SHOP_STATE } from './data/initialShopState';
import type { AgentMeta } from './data/agentsCatalog';
import type { PendingConfirmation, ShopState, SupportedLanguage } from './types/shop';
import { urlToBase64, speakText } from './utils/mediaAndAudio';
import { VoicePhotoDock } from './components/VoicePhotoDock';
import { ConfirmationBoard } from './components/ConfirmationBoard';
import { HomeDukaanView } from './components/HomeDukaanView';
import { ShelfScannerView } from './components/ShelfScannerView';
import { CalendarView } from './components/CalendarView';
import { MapView } from './components/MapView';
import { AiHelpView } from './components/AiHelpView';
import { AgentsDrawer } from './components/AgentsDrawer';

type ActiveTab = 'dukaan' | 'shelf' | 'calendar' | 'map' | 'ai_help';

export default function App() {
  const [shopState, setShopState] = useState<ShopState>(INITIAL_SHOP_STATE);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dukaan');
  const [isBusy, setIsBusy] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [mascotSpeech, setMascotSpeech] = useState('Seth ji, aaj sab badhiya hai!');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [agentsDrawerOpen, setAgentsDrawerOpen] = useState(false);

  useEffect(() => {
    fetch('/api/shop')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ShopState | null) => {
        if (data && typeof data.todaySale === 'number') {
          setShopState(data);
        }
      })
      .catch(() => {
        // Initial baseline state already loaded
      });
  }, []);

  const handleLanguageChange = async (language: SupportedLanguage) => {
    setShopState((prev) => ({ ...prev, language }));
    try {
      await fetch('/api/shop/language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      });
    } catch {
      // ignore persistence error
    }
  };

  const commitShopAction = async (
    actionType: string,
    proposedData: Record<string, unknown>
  ) => {
    const res = await fetch('/api/shop/commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionType, proposedData }),
    });
    if (!res.ok) {
      throw new Error('Save nahi ho paya');
    }
    const updated = (await res.json()) as ShopState;
    setShopState(updated);
  };

  const runVoiceCommand = async (payload: {
    utterance?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    setIsBusy(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/agent/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          preferredLanguage: shopState.language,
        }),
      });
      const data = (await res.json()) as {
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
        throw new Error(data.error || 'Voice command failed');
      }

      const nextPending: PendingConfirmation = {
        id: `p-${Date.now()}`,
        agentId: data.agentId || 40,
        agentName: data.agentName || 'HisabSnap Manager',
        detectedLanguage: data.detectedLanguage || shopState.language,
        simpleText: data.simpleText || 'Samajh nahi aaya, ek baar phir bolo.',
        needsConfirmation: Boolean(data.needsConfirmation),
        actionType: data.actionType || 'info_only',
        proposedData: data.proposedData || {},
        jsonPayload: data.jsonPayload || {},
      };
      setPending(nextPending);
      setMascotSpeech(nextPending.simpleText);
      speakText(nextPending.simpleText);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Server se baat nahi ho payi, Seth ji.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const runDiaryPhotoScan = async (
    imageBase64: string,
    mimeType: string,
    previewUrl: string
  ) => {
    setIsBusy(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/agent/photo-diary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language: shopState.language,
        }),
      });
      const data = (await res.json()) as {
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
        throw new Error(data.error || 'Diary photo scan failed');
      }
      const nextPending: PendingConfirmation = {
        id: `diary-${Date.now()}`,
        agentId: data.agentId || 1,
        agentName: data.agentName || 'Photo Hisaab Agent',
        detectedLanguage: data.detectedLanguage || shopState.language,
        simpleText: data.simpleText || '',
        needsConfirmation: Boolean(data.needsConfirmation),
        actionType: data.actionType || 'info_only',
        proposedData: data.proposedData || {},
        jsonPayload: data.jsonPayload || {},
        imagePreviewUrl: previewUrl,
      };
      setPending(nextPending);
      setMascotSpeech(nextPending.simpleText);
      speakText(nextPending.simpleText);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Diary photo read karne me dikkat aayi.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const runShelfPhotoScan = async (
    imageBase64: string,
    mimeType: string,
    previewUrl: string
  ) => {
    setIsBusy(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/agent/photo-shelf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language: shopState.language,
        }),
      });
      const data = (await res.json()) as {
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
        throw new Error(data.error || 'Shelf photo scan failed');
      }
      const nextPending: PendingConfirmation = {
        id: `shelf-${Date.now()}`,
        agentId: data.agentId || 9,
        agentName: data.agentName || 'Shelf Scanner Agent',
        detectedLanguage: data.detectedLanguage || shopState.language,
        simpleText: data.simpleText || '',
        needsConfirmation: Boolean(data.needsConfirmation),
        actionType: data.actionType || 'info_only',
        proposedData: data.proposedData || {},
        jsonPayload: data.jsonPayload || {},
        imagePreviewUrl: previewUrl,
      };
      setPending(nextPending);
      setMascotSpeech(nextPending.simpleText);
      speakText(nextPending.simpleText);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Shelf photo scan karne me dikkat aayi.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleUseSampleDiary = async () => {
    const sampleUrl = '/src/assets/images/sample_diary_hisaab_1795881051995.jpg';
    const { base64, mimeType } = await urlToBase64(sampleUrl);
    await runDiaryPhotoScan(base64, mimeType, sampleUrl);
  };

  const handleUseSampleShelf = async () => {
    const sampleUrl = '/src/assets/images/sample_kirana_shelf_1795881053203.jpg';
    const { base64, mimeType } = await urlToBase64(sampleUrl);
    await runShelfPhotoScan(base64, mimeType, sampleUrl);
  };

  const handleConfirmPending = async () => {
    if (!pending) return;
    setIsCommitting(true);
    try {
      await commitShopAction(pending.actionType, pending.proposedData);
      const confirmMsg = 'Bilkul sahi, Seth ji! Hisaab pakka save ho gaya hai.';
      setMascotSpeech(confirmMsg);
      speakText(confirmMsg);
      setPending(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setIsCommitting(false);
    }
  };

  const handleRejectPending = () => {
    const retryMsg = 'Samajh nahi aaya, ek baar phir bolo, Seth ji.';
    setMascotSpeech(retryMsg);
    speakText(retryMsg);
    setPending({
      id: `retry-${Date.now()}`,
      agentId: 40,
      agentName: 'HisabSnap Manager',
      detectedLanguage: shopState.language,
      simpleText: retryMsg,
      needsConfirmation: false,
      actionType: 'info_only',
      proposedData: {},
      jsonPayload: { confirmed: false, action: 'retry_voice_or_photo' },
    });
  };

  const handleTriggerAgentFromDrawer = (agent: AgentMeta) => {
    if (agent.id === 1) {
      setActiveTab('dukaan');
      handleUseSampleDiary();
      return;
    }
    if (agent.id === 9) {
      setActiveTab('shelf');
      handleUseSampleShelf();
      return;
    }
    if (agent.id === 38 || agent.id === 39) {
      setActiveTab('ai_help');
      return;
    }
    if (agent.id === 15) setActiveTab('calendar');
    if (agent.id >= 21 && agent.id <= 25) setActiveTab('map');
    runVoiceCommand({ utterance: agent.samplePrompt });
  };

  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/shop/reset', { method: 'POST' });
      if (res.ok) {
        const fresh = (await res.json()) as ShopState;
        setShopState(fresh);
        setPending(null);
        setMascotSpeech('Seth ji, aaj sab badhiya hai!');
      }
    } catch {
      // ignore
    }
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Store }> = [
    { id: 'dukaan', label: 'Dukaan', icon: Store },
    { id: 'shelf', label: 'Shelf', icon: PackageSearch },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'map', label: 'Map', icon: MapPin },
    { id: 'ai_help', label: 'AI Help', icon: Headset },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-stone-900 pb-20 md:pb-8">
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dukaan')}
            className="text-xl font-extrabold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            HisabSnap 3.0
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-amber-600 text-stone-900'
                      : 'border-transparent text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAgentsDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>40 Agents</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {errorBanner && (
          <div
            role="alert"
            className="bg-red-50 border border-red-300 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm text-red-800"
          >
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-bold underline shrink-0 cursor-pointer"
            >
              Band Karein
            </button>
          </div>
        )}

        {/* PHOTO + VOICE DOCK (Shown on Store OS tabs; AI Help has its own Voice+Photo+Text desk) */}
        {activeTab !== 'ai_help' && (
          <VoicePhotoDock
            language={shopState.language}
            onLanguageChange={handleLanguageChange}
            isBusy={isBusy}
            onVoiceUtterance={(utterance) => runVoiceCommand({ utterance })}
            onVoiceAudio={(audioBase64, audioMimeType) =>
              runVoiceCommand({ audioBase64, audioMimeType })
            }
            onDiaryPhoto={runDiaryPhotoScan}
            onShelfPhoto={runShelfPhotoScan}
            onUseSampleDiary={handleUseSampleDiary}
            onUseSampleShelf={handleUseSampleShelf}
          />
        )}

        {/* ONE-TAP CONFIRMATION BOARD */}
        {activeTab !== 'ai_help' && pending && (
          <ConfirmationBoard
            pending={pending}
            isCommitting={isCommitting}
            onConfirm={handleConfirmPending}
            onReject={handleRejectPending}
            onDismiss={() => setPending(null)}
          />
        )}

        {/* ACTIVE VIEWPORT */}
        {activeTab === 'dukaan' && (
          <HomeDukaanView
            shopState={shopState}
            mascotSpeech={mascotSpeech}
            onTriggerVoiceCommand={(utterance) => runVoiceCommand({ utterance })}
            onOpen40Agents={() => setAgentsDrawerOpen(true)}
          />
        )}

        {activeTab === 'shelf' && (
          <ShelfScannerView
            shopState={shopState}
            isBusy={isBusy}
            onShelfPhoto={runShelfPhotoScan}
            onUseSampleShelf={handleUseSampleShelf}
            onTriggerVoiceCommand={(utterance) => runVoiceCommand({ utterance })}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            shopState={shopState}
            onTriggerVoiceCommand={(utterance) => runVoiceCommand({ utterance })}
          />
        )}

        {activeTab === 'map' && (
          <MapView
            shopState={shopState}
            onTriggerVoiceCommand={(utterance) => runVoiceCommand({ utterance })}
          />
        )}

        {activeTab === 'ai_help' && (
          <AiHelpView
            shopState={shopState}
            onLanguageChange={handleLanguageChange}
            onCommitAction={commitShopAction}
          />
        )}
      </main>

      {/* QUIET FOOTER */}
      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
        <span>HisabSnap 3.0 · Shop OS for Indian Kirana & Small Shops</span>
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900 font-medium cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Hisaab</span>
        </button>
      </footer>

      {/* MOBILE BOTTOM THUMB-ZONE TAB BAR (<= 15% mobile height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
                isActive ? 'text-amber-700 font-bold' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AgentsDrawer
        isOpen={agentsDrawerOpen}
        onClose={() => setAgentsDrawerOpen(false)}
        onTriggerAgent={handleTriggerAgentFromDrawer}
      />
    </div>
  );
}

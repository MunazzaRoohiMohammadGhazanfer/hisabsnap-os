import { useState } from 'react';
import { X, Play, Sparkles } from 'lucide-react';
import { ALL_40_AGENTS, type AgentMeta } from '../data/agentsCatalog';

interface AgentsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerAgent: (agent: AgentMeta) => void;
}

const CATEGORIES: Array<'All' | AgentMeta['category']> = [
  'All',
  'Hisab & Tax',
  'Shelf & Stock',
  'Calendar & Alarms',
  'Bazaar Map',
  'Staff & Customers',
  'Finance & Ghar',
  'AI Help & Voice',
];

export function AgentsDrawer({ isOpen, onClose, onTriggerAgent }: AgentsDrawerProps) {
  const [category, setCategory] = useState<'All' | AgentMeta['category']>('All');

  if (!isOpen) return null;

  const visibleAgents =
    category === 'All'
      ? ALL_40_AGENTS
      : ALL_40_AGENTS.filter((a) => a.category === category);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="40 AI Agents Directory"
    >
      <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        <div className="p-5 border-b border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                HisabSnap 3.0 — Sabhi 40 AI Agents
              </h2>
              <p className="text-xs text-stone-500">
                Kisi bhi agent par tap karein — &quot;HisabSnap, Suno&quot; turant chalayega
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close 40 Agents modal"
            className="p-2 min-h-[40px] min-w-[40px] rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-stone-100 flex items-center gap-2 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleAgents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                onTriggerAgent(agent);
                onClose();
              }}
              className="p-4 rounded-xl border border-stone-200 hover:border-amber-400 hover:bg-amber-50/40 text-left transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-800">
                  #{agent.id} · {agent.category}
                </div>
                <div className="font-bold text-sm text-stone-900">{agent.name}</div>
                <div className="text-xs text-stone-600">{agent.summary}</div>
              </div>
              <Play className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

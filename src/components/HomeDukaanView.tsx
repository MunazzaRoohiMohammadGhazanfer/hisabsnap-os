import { useState } from 'react';
import {
  BellRing,
  IndianRupee,
  MessageCircle,
  TrendingUp,
  UserCheck,
  Volume2,
  Receipt,
  Landmark,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { ShopState } from '../types/shop';
import { speakText } from '../utils/mediaAndAudio';

interface HomeDukaanViewProps {
  shopState: ShopState;
  mascotSpeech: string;
  onTriggerVoiceCommand: (utterance: string) => void;
  onOpen40Agents: () => void;
}

export function HomeDukaanView({
  shopState,
  mascotSpeech,
  onTriggerVoiceCommand,
  onOpen40Agents,
}: HomeDukaanViewProps) {
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'udhaar' | 'sale' | 'kharcha'>('all');

  const netProfit = shopState.todaySale - shopState.dukaanKharcha;
  const cashDifference = shopState.expectedCash - shopState.cashInDrawer;
  const totalUdhaarBaki = shopState.customers.reduce((acc, c) => acc + c.udhaarBalance, 0);

  const filteredEntries = shopState.entries.filter((entry) => {
    if (ledgerFilter === 'all') return true;
    if (ledgerFilter === 'udhaar') return entry.type === 'udhaar' || entry.type === 'udhaar_paid';
    if (ledgerFilter === 'sale') return entry.type === 'sale';
    return entry.type === 'dukaan_kharcha' || entry.type === 'ghar_kharcha';
  });

  return (
    <div className="space-y-6">
      {/* HERO BIG BOARD + CARTOON MASCOT */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 md:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-medium">
              <span className="text-stone-900 font-semibold">{shopState.shopName}</span>
              <span aria-hidden="true">·</span>
              <span>Digital Munim & Dukaan OS</span>
              <span aria-hidden="true">·</span>
              <span>40 AI Agents Active</span>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-stone-500">Aaj Ki Bikri Board</p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-stone-900 tabular-nums leading-none">
                Aaj Ki Bikri - {shopState.todaySale.toLocaleString('en-IN')} Rs
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-stone-700 tabular-nums">
              <span>
                Udhaar Aaj: <strong className="text-red-700">₹{shopState.todayUdhaar.toLocaleString('en-IN')}</strong>
              </span>
              <span aria-hidden="true" className="text-stone-300">|</span>
              <span>
                Net Profit: <strong className="text-emerald-700">₹{netProfit.toLocaleString('en-IN')}</strong>
              </span>
              <span aria-hidden="true" className="text-stone-300">|</span>
              <span>
                UPI Aaya: <strong className="text-stone-900">₹{shopState.upiCollected.toLocaleString('en-IN')}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onTriggerVoiceCommand('Raat 9 baje wala aaj ka pura summary sunao')}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>Raat 9 Baje Summary</span>
              </button>

              <button
                type="button"
                onClick={onOpen40Agents}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-900 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>40 AI Agents Dekho</span>
              </button>
            </div>
          </div>

          {/* CARTOON MASCOT + SPEECH BUBBLE */}
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-row items-center gap-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4">
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 rounded-2xl overflow-hidden border border-amber-200 bg-white">
              <img
                src="/src/assets/images/kirana_manager_mascot_1795881051678.jpg"
                alt="HisabSnap Manager Mascot"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2.5 text-center sm:text-left">
              <div className="text-xs font-semibold text-amber-800">
                Munim Ji · HisabSnap Manager
              </div>
              <p className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                "{mascotSpeech}"
              </p>
              <button
                type="button"
                onClick={() => speakText(mascotSpeech)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-xs font-semibold text-amber-900 transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Awaaz Suno</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-COLUMN AUTO-CALCULATE KPI STRIP */}
      <section aria-label="Auto Calculate Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Udhaar Agent #4</span>
            <IndianRupee className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-red-700 tabular-nums">
            ₹{totalUdhaarBaki.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-stone-600">
            Kul baki udhaar ({shopState.customers.filter((c) => c.udhaarBalance > 0).length} grahak)
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Cash Match Agent #6</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-stone-900 tabular-nums">
            {cashDifference > 0 ? `₹${cashDifference} Kam` : 'Cash Sahi Hai'}
          </div>
          <p className="text-xs text-stone-600 tabular-nums">
            Galla ₹{shopState.cashInDrawer.toLocaleString('en-IN')} / Expected ₹{shopState.expectedCash.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Kharcha Agent #36 & #37</span>
            <Receipt className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-2xl font-bold text-stone-900 tabular-nums">
            ₹{shopState.dukaanKharcha.toLocaleString('en-IN')} <span className="text-sm font-medium text-stone-500">Dukaan</span>
          </div>
          <p className="text-xs text-stone-600 tabular-nums">
            Ghar Kharcha alag: ₹{shopState.gharKharcha.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Saving & GST #35 & #8</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            ₹{shopState.monthlySaving.toLocaleString('en-IN')} Bachat
          </div>
          <p className="text-xs text-stone-600 tabular-nums">
            Rent alag: ₹{shopState.rentReserve.toLocaleString('en-IN')} · GST: ₹{shopState.gstEstimateMonthly.toLocaleString('en-IN')}
          </p>
        </div>
      </section>

      {/* SMART ALARMS + PROACTIVE BRIEFING */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-stone-900">Smart Alarms & Din Bhar Ke Alerts</h2>
          </div>
          <button
            type="button"
            onClick={() => onTriggerVoiceCommand('Is mahine ka GST aur 50000 loan report summary batao')}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
          >
            <Landmark className="w-4 h-4 text-amber-700" />
            <span>GST & Loan Report</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {shopState.alarms.map((alarm) => (
            <div
              key={alarm.id}
              className="flex flex-col justify-between gap-2 p-3.5 rounded-xl bg-stone-50 border border-stone-200"
            >
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-800">{alarm.timeLabel}</div>
                <p className="text-sm text-stone-800 leading-snug">{alarm.message}</p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => speakText(alarm.message)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Suno</span>
                </button>
                {alarm.kind === 'udhaar' && (
                  <button
                    type="button"
                    onClick={() => onTriggerVoiceCommand('Ramesh ko udhaar ka pyara WhatsApp message banao')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Bheju?</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MAIN TWO-COLUMN WORKSPACE: CUSTOMERS/UDHAAR + LIVE HISAAB LEDGER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: UDHAAR CUSTOMERS + STAFF CHUTTI */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">Grahak Udhaar & Loyalty</h2>
              <button
                type="button"
                onClick={() => onTriggerVoiceCommand('PhonePe pe 500 aaya hai. Ye Ramesh ka udhaar tha? Kaat du?')}
                className="px-3 py-1.5 min-h-[38px] rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-900 cursor-pointer whitespace-nowrap"
              >
                UPI Match ₹500
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {shopState.customers.map((customer) => (
                <div key={customer.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900 truncate">{customer.name}</span>
                      {customer.isBirthdayToday && (
                        <span className="text-xs font-medium text-amber-700">· Birthday Today</span>
                      )}
                    </div>
                    <div className="text-xs text-stone-500">
                      {customer.landmark} · {customer.distanceLabel} ({customer.etaLabel})
                      {customer.lastVisitDaysAgo >= 3 && ` · ${customer.lastVisitDaysAgo} din se nahi aaya`}
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <div
                      className={`text-sm font-bold tabular-nums ${
                        customer.udhaarBalance > 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {customer.udhaarBalance > 0
                        ? `₹${customer.udhaarBalance.toLocaleString('en-IN')} Baki`
                        : 'Paid'}
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      {customer.udhaarBalance > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onTriggerVoiceCommand(
                              `${customer.name} ko udhaar ka pyara WhatsApp message banao`
                            )
                          }
                          className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          WhatsApp
                        </button>
                      )}
                      {customer.visitsThisMonth >= 15 && (
                        <button
                          type="button"
                          onClick={() =>
                            onTriggerVoiceCommand(
                              `${customer.name} roz aata hai. Aaj 10 Rs discount du?`
                            )
                          }
                          className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                        >
                          ₹10 Off
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* STAFF ATTENDANCE, CHUTTI, SALARY, ADVANCE */}
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-stone-700" />
                <h2 className="text-lg font-bold text-stone-900">Staff Chutti & Salary</h2>
              </div>
              <button
                type="button"
                onClick={() => onTriggerVoiceCommand('Raju aur Shyam ki is mahine ki salary batao')}
                className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
              >
                Salary Hisaab Suno
              </button>
            </div>

            <div className="space-y-3">
              {shopState.staff.map((st) => {
                const cut = st.chuttiDays * st.perDayDeduction;
                const payable = Math.max(0, st.baseSalary - cut - st.advanceTaken);
                return (
                  <div
                    key={st.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-stone-900">{st.name}</span>
                        <span className="text-xs text-stone-500 ml-2">· {st.role}</span>
                      </div>
                      <span className="text-sm font-bold text-stone-900 tabular-nums">
                        Pay: ₹{payable.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums">
                      <span>Base: ₹{st.baseSalary.toLocaleString('en-IN')}</span>
                      <span aria-hidden="true">·</span>
                      <span className={st.chuttiDays > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                        {st.chuttiDays} chutti (−₹{cut})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Advance: ₹{st.advanceTaken.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onTriggerVoiceCommand(`${st.name} aaj nahi aaya, chutti likh de`)}
                        className="px-3 py-1.5 min-h-[36px] rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-xs font-semibold text-stone-800 cursor-pointer"
                      >
                        Chutti Likho
                      </button>
                      <button
                        type="button"
                        onClick={() => onTriggerVoiceCommand(`${st.name} ko 500 advance diya hai, likh le`)}
                        className="px-3 py-1.5 min-h-[36px] rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-xs font-semibold text-stone-800 cursor-pointer"
                      >
                        Advance +₹500
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT: LIVE HISAAB LEDGER TABLE */}
        <section className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-stone-900">Aaj Ka Live Hisaab Register</h2>

            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
              {(['all', 'udhaar', 'sale', 'kharcha'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLedgerFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    ledgerFilter === tab
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {tab === 'all' ? 'Sab' : tab === 'udhaar' ? 'Udhaar' : tab === 'sale' ? 'Bikri' : 'Kharcha'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-semibold text-stone-500">
                  <th className="py-2.5 pr-3">Naam / Khata</th>
                  <th className="py-2.5 px-3">Samaan</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 pl-3 text-right">Rakam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredEntries.map((entry) => {
                  const isNegative =
                    entry.type === 'dukaan_kharcha' || entry.type === 'ghar_kharcha';
                  const isUdhaar = entry.type === 'udhaar';
                  return (
                    <tr key={entry.id} className="hover:bg-stone-50/70">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-stone-900">{entry.customerName}</div>
                        <div className="text-xs text-stone-500">
                          {entry.time} · {entry.source}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-stone-700">{entry.item}</td>
                      <td className="py-3 px-3 text-xs font-medium text-stone-600 capitalize">
                        {entry.type.replace('_', ' ')}
                      </td>
                      <td
                        className={`py-3 pl-3 text-right font-bold tabular-nums whitespace-nowrap ${
                          isUdhaar
                            ? 'text-red-700'
                            : isNegative
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {isNegative ? '−' : '+'}₹{entry.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

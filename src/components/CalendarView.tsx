import { useState } from 'react';
import { CalendarDays, BellRing, Sparkles } from 'lucide-react';
import type { ShopState, CalendarEvent } from '../types/shop';

interface CalendarViewProps {
  shopState: ShopState;
  onTriggerVoiceCommand: (utterance: string) => void;
}

export function CalendarView({ shopState, onTriggerVoiceCommand }: CalendarViewProps) {
  const [selectedDay, setSelectedDay] = useState<number>(28);

  const days = Array.from({ length: 30 }, (_, idx) => idx + 1);
  const eventByDay = new Map<number, CalendarEvent>();
  for (const ev of shopState.calendarEvents) {
    eventByDay.set(ev.day, ev);
  }

  const activeEvent = eventByDay.get(selectedDay);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-stone-200 rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
            <CalendarDays className="w-4 h-4 text-amber-600" />
            <span>Agents #15, #16, #18, #20</span>
            <span aria-hidden="true">·</span>
            <span>November 2026</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            Dukaan Calendar — Rent, Bills, Munafa & Udhaar
          </h1>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" aria-hidden="true" />
              <span>Green Dot = Profit</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block" aria-hidden="true" />
              <span>Red Dot = Udhaar Zyada</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" aria-hidden="true" />
              <span>Yellow Dot = Bill Hai</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onTriggerVoiceCommand(
              'Is mahine ka rent, fees, light bill aur aane wale tyohar ka stock tip batao'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
        >
          <BellRing className="w-4 h-4 text-amber-400" />
          <span>Bill & Festival Alarm Suno</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* MONTH CALENDAR GRID */}
        <section className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-stone-500 pb-3">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => {
              const ev = eventByDay.get(day);
              const isSelected = selectedDay === day;
              const dotColor =
                ev?.dotType === 'profit'
                  ? 'bg-emerald-600'
                  : ev?.dotType === 'udhaar'
                    ? 'bg-red-600'
                    : ev?.dotType === 'bill'
                      ? 'bg-amber-400'
                      : '';
              const dotLabel =
                ev?.dotType === 'profit'
                  ? 'Profit'
                  : ev?.dotType === 'udhaar'
                    ? 'Udhaar'
                    : ev?.dotType === 'bill'
                      ? 'Bill'
                      : '';

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[68px] p-2 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-900 border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-bold tabular-nums">{day}</span>
                    {ev && (
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${dotColor}`}
                        title={dotLabel}
                      />
                    )}
                  </div>
                  {ev ? (
                    <span
                      className={`text-[11px] font-medium truncate w-full ${
                        isSelected ? 'text-amber-300' : 'text-stone-600'
                      }`}
                    >
                      {dotLabel} · ₹{ev.amount.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="text-[11px] opacity-40">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* SELECTED DAY + FIXED MONTHLY SCHEDULE + FESTIVAL AGENT */}
        <div className="lg:col-span-4 space-y-4">
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <div className="text-xs font-semibold text-stone-500">
              {selectedDay} November 2026
            </div>
            {activeEvent ? (
              <>
                <h2 className="text-xl font-bold text-stone-900">{activeEvent.title}</h2>
                <div className="text-2xl font-extrabold text-amber-700 tabular-nums">
                  ₹{activeEvent.amount.toLocaleString('en-IN')}
                </div>
                <p className="text-sm text-stone-700 leading-relaxed">{activeEvent.detail}</p>
              </>
            ) : (
              <p className="text-sm text-stone-600">
                Is din koi bada bill ya udhaar alert nahi hai. Saamanya bikri din.
              </p>
            )}
          </section>

          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-stone-900">Har Mahine Ke Pakke Kharche</h3>
            <ul className="divide-y divide-stone-100 text-sm">
              <li className="py-2.5 flex justify-between">
                <span className="text-stone-700">1 Tarikh · Dukaan Rent</span>
                <strong className="tabular-nums text-stone-900">₹8,000</strong>
              </li>
              <li className="py-2.5 flex justify-between">
                <span className="text-stone-700">5 Tarikh · School Fees</span>
                <strong className="tabular-nums text-stone-900">₹2,000</strong>
              </li>
              <li className="py-2.5 flex justify-between">
                <span className="text-stone-700">10 Tarikh · Light Bill</span>
                <strong className="tabular-nums text-stone-900">₹1,200</strong>
              </li>
            </ul>
          </section>

          <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <Sparkles className="w-4 h-4 text-amber-700" />
              <span>Festival Agent #18</span>
            </div>
            <p className="text-sm text-stone-800 leading-relaxed">
              Tyohar aa raha hai! Pichli Diwali pe <strong>Desi Ghee</strong> sabse zyada bika tha. 20 dabbe zyada mangao, Seth ji.
            </p>
            <button
              type="button"
              onClick={() =>
                onTriggerVoiceCommand('Desi Cow Ghee ke 20 dabbe Akola wale se order list me daal do')
              }
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              20 Dabbe Ghee Order Karo
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { MapPin, Navigation, Store, Truck, UserPlus } from 'lucide-react';
import type { ShopState, CustomerProfile } from '../types/shop';

interface MapViewProps {
  shopState: ShopState;
  onTriggerVoiceCommand: (utterance: string) => void;
}

export function MapView({ shopState, onTriggerVoiceCommand }: MapViewProps) {
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(
    shopState.customers[0] || null
  );
  const [showOptimalRoute, setShowOptimalRoute] = useState(true);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-stone-200 rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
            <MapPin className="w-4 h-4 text-red-600" />
            <span>Agents #21, #22, #23, #24, #25, #32</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            Bazaar & Grahak Map — Udhaar Pins & Delivery Route
          </h1>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block" aria-hidden="true" />
              <span>Red Pin = Udhaar Baki</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" aria-hidden="true" />
              <span>Green Pin = Paise De Diye</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" aria-hidden="true" />
              <span>Aapki Dukaan / Supplier / Nearest Shop</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowOptimalRoute((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              showOptimalRoute
                ? 'bg-emerald-700 text-white'
                : 'bg-stone-100 text-stone-800 border border-stone-200'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>{showOptimalRoute ? 'Route Chalu Hai' : 'Route Dikhao'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onTriggerVoiceCommand(
                'Naya customer Mohan, Station Road, phone 9876543210 voice se save karo'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-amber-400" />
            <span>Naya Customer (Voice)</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* INTERACTIVE BAZAAR MAP CANVAS */}
        <section className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="relative w-full h-[380px] sm:h-[430px] rounded-xl overflow-hidden bg-[#F3EFE6] border border-stone-200">
            {/* Clean street & mohalla grid */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              {/* Parks / blocks */}
              <rect x="6" y="8" width="22" height="18" rx="2" fill="#E8E3D5" />
              <rect x="34" y="10" width="24" height="16" rx="2" fill="#EAE5D9" />
              <rect x="64" y="8" width="28" height="22" rx="2" fill="#E8E3D5" />
              <rect x="8" y="54" width="26" height="32" rx="2" fill="#EAE5D9" />
              <rect x="40" y="58" width="25" height="28" rx="2" fill="#E8E3D5" />

              {/* Roads */}
              <line x1="0" y1="45" x2="100" y2="45" stroke="#D6CFC0" strokeWidth="3.2" />
              <line x1="50" y1="0" x2="50" y2="100" stroke="#D6CFC0" strokeWidth="2.8" />
              <line x1="18" y1="0" x2="82" y2="100" stroke="#DFD9CB" strokeWidth="1.6" strokeDasharray="2 2" />

              {/* Optimal Delivery Route Line: Shop (50,45) -> Ramesh (28,36) -> Suresh (68,29) -> Raju (78,64) */}
              {showOptimalRoute && (
                <polyline
                  points="50,45 28,36 68,29 78,64"
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="1.4"
                  strokeDasharray="2.5 1.5"
                />
              )}
            </svg>

            {/* Road labels */}
            <div className="absolute top-3 left-4 text-[11px] font-semibold text-stone-500">
              Gandhi Chowk Marg
            </div>
            <div className="absolute bottom-3 right-4 text-[11px] font-semibold text-stone-500">
              Akola Wholesale Highway (5 km)
            </div>

            {/* Center Shop Pin */}
            <div
              style={{ left: '50%', top: '45%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white border-2 border-white shadow-md flex items-center justify-center">
                <Store className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-stone-900 text-white text-[10px] font-bold whitespace-nowrap">
                Sharma Kirana
              </span>
            </div>

            {/* Nearest Shop Pin (200m) */}
            <button
              type="button"
              onClick={() =>
                onTriggerVoiceCommand(
                  'Maggi mere paas nahi hai, paas wali dukaan kitni door hai?'
                )
              }
              style={{ left: '61%', top: '53%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group"
            >
              <div className="px-2 py-1 rounded-lg bg-white border border-amber-400 text-[10px] font-bold text-stone-800 shadow-sm group-hover:bg-amber-50 whitespace-nowrap">
                Gupta Kirana · 200m
              </div>
            </button>

            {/* Supplier Pin (Akola Market Shop #12) */}
            <button
              type="button"
              onClick={() =>
                onTriggerVoiceCommand('Akola Market supplier dukaan kitni door hai?')
              }
              style={{ left: '16%', top: '82%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group"
            >
              <div className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[10px] font-bold shadow-sm whitespace-nowrap">
                Supplier: Akola Market #12 · 5 km
              </div>
            </button>

            {/* Customer Pins: RED = Udhaar Baki, GREEN = Paid */}
            {shopState.customers.map((customer) => {
              const isUdhaar = customer.udhaarBalance > 0;
              const isSelected = selectedCustomer?.id === customer.id;
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => setSelectedCustomer(customer)}
                  style={{ left: `${customer.mapX}%`, top: `${customer.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${
                    isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full border-2 border-white shadow-md flex items-center justify-center text-white font-bold text-xs ${
                      isUdhaar ? 'bg-red-600' : 'bg-emerald-600'
                    }`}
                  >
                    {customer.name[0]}
                  </div>
                  <span
                    className={`mt-1 px-2 py-0.5 rounded text-[11px] font-bold shadow-sm whitespace-nowrap ${
                      isUdhaar
                        ? 'bg-red-700 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {customer.name} ·{' '}
                    {isUdhaar
                      ? `₹${customer.udhaarBalance.toLocaleString('en-IN')}`
                      : 'Paid'}
                  </span>
                </button>
              );
            })}
          </div>

          {showOptimalRoute && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div className="text-emerald-950">
                <strong>Delivery Route Agent #23:</strong> Pehle Ramesh → phir Suresh → phir Raju ·{' '}
                <span className="font-semibold">Total 4 km, 15 min · Petrol ₹40 bachega</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onTriggerVoiceCommand(
                    'Ramesh, Suresh aur Raju ka sabse chhota delivery route batao'
                  )
                }
                className="text-xs font-bold text-emerald-800 hover:underline shrink-0 cursor-pointer"
              >
                Voice Route Suno
              </button>
            </div>
          )}
        </section>

        {/* RIGHT: SELECTED PIN & MAP AGENTS */}
        <div className="lg:col-span-4 space-y-4">
          {selectedCustomer && (
            <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    selectedCustomer.udhaarBalance > 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {selectedCustomer.udhaarBalance > 0
                    ? 'RED PIN · Udhaar Baki'
                    : 'GREEN PIN · Paise De Diye'}
                </span>
                <span className="text-xs text-stone-500">
                  {selectedCustomer.distanceLabel} · {selectedCustomer.etaLabel}
                </span>
              </div>

              <h2 className="text-xl font-bold text-stone-900">{selectedCustomer.name}</h2>
              <p className="text-sm text-stone-600">
                Pata: <strong>{selectedCustomer.landmark}</strong> · {selectedCustomer.phone}
              </p>

              <div className="text-2xl font-extrabold tabular-nums text-stone-900">
                {selectedCustomer.udhaarBalance > 0
                  ? `₹${selectedCustomer.udhaarBalance.toLocaleString('en-IN')} Baki`
                  : 'Hisaab Clear (₹0)'}
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onTriggerVoiceCommand(
                      `${selectedCustomer.name} ko samaan bhejna hai. Kitni door hai? Delivery boy ko bheju?`
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Truck className="w-4 h-4" />
                  <span>Delivery Boy Bhejo</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onTriggerVoiceCommand(`${selectedCustomer.name} ka ghar map pe kitni door hai?`)
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Distance & ETA Suno</span>
                </button>
              </div>
            </section>
          )}

          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-stone-900">Supplier & Nearest Shop</h3>
            <div className="space-y-2.5 text-sm text-stone-700">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <div className="font-semibold text-stone-900">Akola Market, Shop No. 12</div>
                <div className="text-xs text-stone-500">5 km door · 15 min · Sabse sasta rate</div>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <div className="font-semibold text-stone-900">Gupta Kirana (Nearest Shop)</div>
                <div className="text-xs text-stone-500">200 meter door · Urgent stock backup</div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

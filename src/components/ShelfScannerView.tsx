import { useRef } from 'react';
import {
  Camera,
  AlertTriangle,
  ScanBarcode,
  ShoppingCart,
  Scale,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import type { ShopState } from '../types/shop';
import { blobToBase64 } from '../utils/mediaAndAudio';

interface ShelfScannerViewProps {
  shopState: ShopState;
  isBusy: boolean;
  onShelfPhoto: (imageBase64: string, mimeType: string, previewUrl: string) => void;
  onUseSampleShelf: () => void;
  onTriggerVoiceCommand: (utterance: string) => void;
}

export function ShelfScannerView({
  shopState,
  isBusy,
  onShelfPhoto,
  onUseSampleShelf,
  onTriggerVoiceCommand,
}: ShelfScannerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const finishedCount = shopState.shelf.filter((s) => s.stock === 0).length;
  const expiringCount = shopState.shelf.filter((s) => s.expiryDaysLeft <= 10).length;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    const { base64, mimeType } = await blobToBase64(file);
    onShelfPhoto(base64, mimeType, previewUrl);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* SHELF SCANNER HEADER */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
            <span className="font-semibold text-stone-900">Visual Shelf AI</span>
            <span aria-hidden="true">·</span>
            <span>Agents #9, #10, #11, #12, #13, #14</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            Shelf Scanner — Khatam Samaan Lal Chamakta Hai
          </h1>
          <p className="text-sm text-stone-600">
            {finishedCount} samaan bilkul khatam (RED alert) · {expiringCount} samaan jaldi expire hoga · Sharma vs Akola rate check.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Camera className="w-4 h-4" />
            <span>Shelf Ki Photo Lo</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onUseSampleShelf}
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-900 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <span>Sample Shelf Scan</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onTriggerVoiceCommand('Barcode 8901058001150 scan karke rate aur stock batao')
            }
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4 text-amber-400" />
            <span>Barcode Scan</span>
          </button>
        </div>
      </section>

      {/* VISUAL SHELF GRID — FINISHED ITEMS GLOW RED */}
      <section aria-label="Shop Shelf Visual Grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shopState.shelf.map((item) => {
          const isFinished = item.stock === 0;
          const isLow = item.stock > 0 && item.stock <= 5;
          const isExpiring = item.expiryDaysLeft <= 10;
          const savingPerUnit = item.sharmaRate - item.akolaRate;

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-5 border transition-all space-y-3 ${
                isFinished
                  ? 'bg-red-50 border-red-600 shelf-glow-red'
                  : isLow
                    ? 'bg-amber-50/70 border-amber-400'
                    : 'bg-white border-stone-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-stone-500">
                    {item.shelfRow} Shelf · {item.brand}
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mt-0.5">{item.name}</h3>
                </div>

                <div
                  className={`text-right font-mono text-sm font-bold tabular-nums ${
                    isFinished ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-emerald-700'
                  }`}
                >
                  {isFinished ? '0 Bacha (KHATAM)' : `${item.stock} ${item.unit}`}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-stone-700 tabular-nums">
                <span>MRP: ₹{item.mrp}</span>
                <span aria-hidden="true">·</span>
                <span>Barcode: {item.barcode.slice(-6)}</span>
              </div>

              {isFinished && (
                <div className="flex items-center gap-2 text-xs font-bold text-red-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Khatam hai! {item.reorderQty} {item.unit} mangana hai.</span>
                </div>
              )}

              {isExpiring && (
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{item.expiryDaysLeft} din me expire hoga — Aage rakh do!</span>
                </div>
              )}

              {item.theftMismatch && item.theftMismatch > 0 ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Chori Pakdo: {item.theftMismatch} packet bina bikri kam hain</span>
                </div>
              ) : null}

              <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between text-xs text-stone-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5 text-stone-400" />
                  Sharma ₹{item.sharmaRate} vs Akola ₹{item.akolaRate}
                </span>
                <span className="font-semibold text-emerald-700">
                  Save ₹{savingPerUnit.toFixed(1)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {item.reorderQty > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerVoiceCommand(
                        `${item.name} ke ${item.reorderQty} ${item.unit} Akola wale se order list me daal do`
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Order {item.reorderQty} {item.unit}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerVoiceCommand(`${item.name} ka stock aur expiry check karke batao`)
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold cursor-pointer"
                  >
                    <span>Mat Mangana (Stock OK)</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* AUTO ORDER LIST & SUPPLIER RATE COMPARE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900">Auto Order List (Agent #12)</h2>
            <button
              type="button"
              onClick={() => onTriggerVoiceCommand('Khatam samaan ki order list bana do')}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Voice se Update Karo
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {shopState.orderList.map((ord) => (
              <div key={ord.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold text-stone-900">{ord.item}</div>
                  <div className="text-xs text-stone-500">{ord.supplier}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-bold text-stone-900">{ord.qty} pcs</div>
                  <div className="text-xs text-emerald-700">₹{ord.rate}/pc</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-bold text-stone-900">Sample Shelf Photo Reference</h2>
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <img
              src="/src/assets/images/sample_kirana_shelf_1795881053203.jpg"
              alt="Kirana store shelf sample"
              referrerPolicy="no-referrer"
              className="w-full sm:w-48 h-32 object-cover rounded-xl border border-stone-200 shrink-0"
            />
            <div className="space-y-2">
              <p className="text-sm text-stone-700">
                Shelf photo scan se HisabSnap khud batata hai: <strong>Maggi khatam hai (20 packet mangao)</strong> aur <strong>Parle-G biscuit pehle se pada hai, mat mangana</strong>.
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={onUseSampleShelf}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Abhi Sample Shelf Scan Karo
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

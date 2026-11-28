import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { INITIAL_SHOP_STATE } from './src/data/initialShopState.ts';
import type { ShopState } from './src/types/shop.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'shop-state.json');

function getAiClient(apiVersion?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function loadShopState(): ShopState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      return JSON.parse(raw) as ShopState;
    }
  } catch (err) {
    console.error('Failed to read persisted shop state:', err);
  }
  return JSON.parse(JSON.stringify(INITIAL_SHOP_STATE)) as ShopState;
}

function saveShopState(state: ShopState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save shop state:', err);
  }
}

let shopState: ShopState = loadShopState();

app.get('/api/shop', (_req, res) => {
  res.json(shopState);
});

app.post('/api/shop/reset', (_req, res) => {
  shopState = JSON.parse(JSON.stringify(INITIAL_SHOP_STATE)) as ShopState;
  saveShopState(shopState);
  res.json(shopState);
});

app.post('/api/shop/language', (req, res) => {
  const { language } = req.body as { language?: ShopState['language'] };
  if (language) {
    shopState.language = language;
    saveShopState(shopState);
  }
  res.json(shopState);
});

app.post('/api/shop/commit', (req, res) => {
  const { actionType, proposedData } = req.body as {
    actionType: string;
    proposedData: Record<string, unknown>;
  };

  const nowTime = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const todayDate = new Date().toISOString().slice(0, 10);

  if (actionType === 'add_udhaar' || actionType === 'add_sale' || actionType === 'make_bill') {
    const amount = Number(proposedData.amount || 0);
    const customerName = String(proposedData.name || proposedData.customerName || 'Walk-in Grahak');
    const item = String(proposedData.item || proposedData.itemsSummary || 'Kirana Samaan');
    const isUdhaar = actionType === 'add_udhaar' || proposedData.paymentMode === 'udhaar';
    const paymentMode: 'cash' | 'upi' | 'udhaar' = isUdhaar
      ? 'udhaar'
      : proposedData.paymentMode === 'upi'
        ? 'upi'
        : 'cash';

    if (amount > 0) {
      shopState.entries.unshift({
        id: `e-${Date.now()}`,
        customerName,
        item,
        amount,
        type: isUdhaar ? 'udhaar' : 'sale',
        paymentMode,
        date: String(proposedData.date || todayDate),
        time: nowTime,
        source: String(proposedData.source || 'voice') as 'voice' | 'photo' | 'bill',
        confirmed: true,
      });
      shopState.todaySale += amount;
      if (isUdhaar) {
        shopState.todayUdhaar += amount;
        const existingCustomer = shopState.customers.find(
          (c) => c.name.toLowerCase() === customerName.toLowerCase()
        );
        if (existingCustomer) {
          existingCustomer.udhaarBalance += amount;
          existingCustomer.status = 'udhaar_baki';
          existingCustomer.lastVisitDaysAgo = 0;
        } else if (customerName !== 'Walk-in Grahak') {
          shopState.customers.push({
            id: `c-${Date.now()}`,
            name: customerName,
            phone: '+91 98000 00000',
            landmark: 'Paas ka Mohalla',
            distanceLabel: '400 meter',
            etaLabel: '2 min',
            udhaarBalance: amount,
            daysPending: 0,
            lastVisitDaysAgo: 0,
            visitsThisMonth: 1,
            mapX: 35 + ((shopState.customers.length * 17) % 45),
            mapY: 30 + ((shopState.customers.length * 19) % 45),
            status: 'udhaar_baki',
          });
        }
      } else if (paymentMode === 'upi') {
        shopState.upiCollected += amount;
      } else {
        shopState.cashInDrawer += amount;
        shopState.expectedCash += amount;
      }
    }
  } else if (actionType === 'add_diary_batch' && Array.isArray(proposedData.entries)) {
    for (const row of proposedData.entries as Array<Record<string, unknown>>) {
      const amount = Number(row.amount || 0);
      const customerName = String(row.name || 'Grahak');
      const item = String(row.item || 'Samaan');
      const isUdhaar = row.type !== 'sale';
      if (amount > 0) {
        shopState.entries.unshift({
          id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          customerName,
          item,
          amount,
          type: isUdhaar ? 'udhaar' : 'sale',
          paymentMode: isUdhaar ? 'udhaar' : 'cash',
          date: String(row.date || todayDate),
          time: nowTime,
          source: 'photo',
          confirmed: true,
        });
        shopState.todaySale += amount;
        if (isUdhaar) {
          shopState.todayUdhaar += amount;
          const existing = shopState.customers.find(
            (c) => c.name.toLowerCase() === customerName.toLowerCase()
          );
          if (existing) {
            existing.udhaarBalance += amount;
            existing.status = 'udhaar_baki';
          }
        }
      }
    }
  } else if (actionType === 'settle_udhaar') {
    const amount = Number(proposedData.amount || 0);
    const customerName = String(proposedData.name || 'Ramesh');
    const existing = shopState.customers.find(
      (c) => c.name.toLowerCase().includes(customerName.toLowerCase())
    );
    if (existing && amount > 0) {
      existing.udhaarBalance = Math.max(0, existing.udhaarBalance - amount);
      if (existing.udhaarBalance === 0) {
        existing.status = 'paid';
        existing.daysPending = 0;
      }
      shopState.upiCollected += amount;
      shopState.entries.unshift({
        id: `e-${Date.now()}`,
        customerName: existing.name,
        item: 'Udhaar Wapasi (UPI Match)',
        amount,
        type: 'udhaar_paid',
        paymentMode: 'upi',
        date: todayDate,
        time: nowTime,
        source: 'upi_match',
        confirmed: true,
      });
    }
  } else if (actionType === 'add_kharcha') {
    const amount = Number(proposedData.amount || 0);
    const item = String(proposedData.item || 'Kharcha');
    const isGhar = proposedData.category === 'ghar_kharcha';
    if (amount > 0) {
      if (isGhar) {
        shopState.gharKharcha += amount;
      } else {
        shopState.dukaanKharcha += amount;
      }
      shopState.entries.unshift({
        id: `e-${Date.now()}`,
        customerName: isGhar ? 'Ghar Kharcha' : 'Dukaan Kharcha',
        item,
        amount,
        type: isGhar ? 'ghar_kharcha' : 'dukaan_kharcha',
        paymentMode: 'cash',
        date: todayDate,
        time: nowTime,
        source: 'voice',
        confirmed: true,
      });
    }
  } else if (actionType === 'create_order') {
    const items = Array.isArray(proposedData.items)
      ? (proposedData.items as Array<Record<string, unknown>>)
      : [proposedData];
    for (const ord of items) {
      const itemName = String(ord.item || ord.name || '');
      const qty = Number(ord.qty || ord.reorderQty || 20);
      if (itemName) {
        const exists = shopState.orderList.find(
          (o) => o.item.toLowerCase() === itemName.toLowerCase()
        );
        if (!exists) {
          shopState.orderList.push({
            id: `o-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            item: itemName,
            qty,
            supplier: String(ord.supplier || 'Akola Market Shop #12'),
            rate: Number(ord.rate || 12),
          });
        }
      }
    }
  } else if (actionType === 'mark_chutti') {
    const staffName = String(proposedData.name || 'Raju');
    const staff = shopState.staff.find((s) =>
      s.name.toLowerCase().includes(staffName.toLowerCase())
    );
    if (staff) {
      staff.chuttiDays += Number(proposedData.days || 1);
      staff.presentToday = false;
    }
  } else if (actionType === 'give_advance') {
    const staffName = String(proposedData.name || 'Raju');
    const amount = Number(proposedData.amount || 0);
    const staff = shopState.staff.find((s) =>
      s.name.toLowerCase().includes(staffName.toLowerCase())
    );
    if (staff && amount > 0) {
      staff.advanceTaken += amount;
    }
  } else if (actionType === 'add_customer') {
    const name = String(proposedData.name || '').trim();
    if (name) {
      shopState.customers.push({
        id: `c-${Date.now()}`,
        name,
        phone: String(proposedData.phone || '+91 98765 43210'),
        landmark: String(proposedData.landmark || 'Gandhi Chowk'),
        distanceLabel: '600 meter',
        etaLabel: '3 min',
        udhaarBalance: 0,
        daysPending: 0,
        lastVisitDaysAgo: 0,
        visitsThisMonth: 1,
        mapX: 30 + ((shopState.customers.length * 19) % 50),
        mapY: 25 + ((shopState.customers.length * 23) % 55),
        status: 'paid',
      });
    }
  } else if (actionType === 'update_shelf' && Array.isArray(proposedData.shelfUpdates)) {
    for (const upd of proposedData.shelfUpdates as Array<Record<string, unknown>>) {
      const name = String(upd.name || '').toLowerCase();
      const target = shopState.shelf.find((s) =>
        s.name.toLowerCase().includes(name) || name.includes(s.name.toLowerCase().split(' ')[0])
      );
      if (target && typeof upd.stock === 'number') {
        target.stock = upd.stock;
      }
    }
  }

  // Update today's calendar entry
  const todayCal = shopState.calendarEvents.find((c) => c.day === 28);
  if (todayCal) {
    todayCal.amount = shopState.todaySale;
    todayCal.saleAmount = shopState.todaySale;
    todayCal.udhaarAmount = shopState.todayUdhaar;
    todayCal.detail = `Aaj Ki Bikri ${shopState.todaySale.toLocaleString('en-IN')} Rs · Udhaar ${shopState.todayUdhaar.toLocaleString('en-IN')} Rs`;
  }

  saveShopState(shopState);
  res.json(shopState);
});

app.post('/api/agent/command', async (req, res) => {
  try {
    const ai = getAiClient();
    const { utterance, audioBase64, audioMimeType, preferredLanguage } = req.body as {
      utterance?: string;
      audioBase64?: string;
      audioMimeType?: string;
      preferredLanguage?: string;
    };

    let spokenText = (utterance || '').trim();

    if (audioBase64 && !spokenText) {
      const transcribeResp = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: audioMimeType || 'audio/webm',
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe this Indian shopkeeper voice audio accurately in the exact language spoken (Hindi, Marathi, English, Tamil, Telugu, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Malayalam, or Kannada). Return only the transcript text.',
            },
          ],
        },
      });
      spokenText = (transcribeResp.text || '').trim();
    }

    if (!spokenText) {
      return res.json({
        transcript: '',
        agentId: 40,
        agentName: 'Voice Assistant "HisabSnap, Suno"',
        detectedLanguage: preferredLanguage || shopState.language,
        simpleText: 'Samajh nahi aaya, ek baar phir bolo, Seth ji.',
        needsConfirmation: false,
        actionType: 'info_only',
        proposedData: {},
        jsonPayload: { unclear: true, message: 'Samajh nahi aaya, ek baar phir bolo' },
      });
    }

    const contextSnapshot = {
      shopName: shopState.shopName,
      todaySale: shopState.todaySale,
      todayUdhaar: shopState.todayUdhaar,
      dukaanKharcha: shopState.dukaanKharcha,
      gharKharcha: shopState.gharKharcha,
      profit: shopState.todaySale - shopState.dukaanKharcha,
      cashInDrawer: shopState.cashInDrawer,
      expectedCash: shopState.expectedCash,
      upiCollected: shopState.upiCollected,
      monthlySaving: shopState.monthlySaving,
      rentReserve: shopState.rentReserve,
      gstEstimateMonthly: shopState.gstEstimateMonthly,
      customers: shopState.customers.map((c) => ({
        name: c.name,
        udhaarBalance: c.udhaarBalance,
        daysPending: c.daysPending,
        landmark: c.landmark,
        distanceLabel: c.distanceLabel,
        etaLabel: c.etaLabel,
        lastVisitDaysAgo: c.lastVisitDaysAgo,
        isBirthdayToday: c.isBirthdayToday,
      })),
      shelf: shopState.shelf.map((s) => ({
        name: s.name,
        stock: s.stock,
        unit: s.unit,
        mrp: s.mrp,
        expiryDaysLeft: s.expiryDaysLeft,
        reorderQty: s.reorderQty,
        sharmaRate: s.sharmaRate,
        akolaRate: s.akolaRate,
        barcode: s.barcode,
        theftMismatch: s.theftMismatch || 0,
      })),
      staff: shopState.staff.map((st) => ({
        name: st.name,
        baseSalary: st.baseSalary,
        chuttiDays: st.chuttiDays,
        perDayDeduction: st.perDayDeduction,
        advanceTaken: st.advanceTaken,
      })),
      calendarEvents: shopState.calendarEvents,
    };

    const systemInstruction = `You are HisabSnap 3.0 - AI Store Manager ("Shop OS") for Indian Kirana & Small Shops ("Seth ji" / "Bhaiya"). You have 40 specialized AI Agents inside you:
1 Photo Hisaab, 2 Voice Hisaab, 3 Auto-Calculate, 4 Udhaar, 5 UPI Match, 6 Cash Match, 7 Bill Maker, 8 GST/Tax, 9 Shelf Scanner, 10 Expiry, 11 Rate Compare, 12 Order, 13 Barcode, 14 Stock Discrepancy, 15 Calendar, 16 Bill Alarm, 17 Udhaar Alarm, 18 Festival, 19 Birthday, 20 Daily Summary, 21 Customer Map, 22 Delivery, 23 Delivery Route, 24 Supplier Map, 25 Nearest Shop, 26 Attendance, 27 Chutti, 28 Salary, 29 Advance, 30 WhatsApp, 31 Missing Customer, 32 New Customer, 33 Loyal Customer, 34 Loan, 35 Saving, 36 Kharcha, 37 Ghar Hisaab, 38 AI Customer Care Agent, 39 Hisab Voice Agent, 40 Master Voice Agent ("HisabSnap, Suno").

GOLDEN RULES:
1. Always reply in the SAME language the user spoke (${preferredLanguage || 'match utterance language'}; supports Hindi, Marathi, English, Tamil, Telugu, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Malayalam, Kannada).
2. Talk like a polite Indian shop manager: address the user as "Seth ji" or "Bhaiya".
3. NEVER guess! If the request is gibberish, incomplete, or ambiguous, set actionType to "info_only", needsConfirmation to false, and say "Samajh nahi aaya, ek baar phir bolo".
4. Keep simpleText crisp, warm, and short — end actionable entries with "Sahi hai? Haan / Nahi" (in the user's language).
5. Always populate proposedDataJson as a valid JSON string matching the actionType:
   - add_udhaar / add_sale / make_bill: {"name":"...", "amount":500, "item":"...", "paymentMode":"udhaar|cash|upi", "date":"2026-11-28"}
   - settle_udhaar: {"name":"...", "amount":500}
   - add_kharcha: {"item":"...", "amount":500, "category":"dukaan_kharcha|ghar_kharcha"}
   - create_order: {"items":[{"item":"Maggi","qty":20,"supplier":"Akola Market Shop #12","rate":11.5}]}
   - mark_chutti: {"name":"Raju", "days":1}
   - give_advance: {"name":"Raju", "amount":1000}
   - add_customer: {"name":"...", "landmark":"...", "phone":"..."}
   - send_whatsapp: {"name":"Ramesh", "message":"Namaste Ramesh ji, aapka 500 Rs baki hai. Jab time mile toh de dena. - Sharma Kirana"}
   - info_only: structured summary JSON of the answer (distances, calculations, route, salary, etc.).`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
      contents: `Shop Live State:\n${JSON.stringify(contextSnapshot)}\n\nUser Spoken Command: "${spokenText}"`,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agentId: { type: Type.INTEGER },
            agentName: { type: Type.STRING },
            detectedLanguage: { type: Type.STRING },
            simpleText: { type: Type.STRING },
            needsConfirmation: { type: Type.BOOLEAN },
            actionType: {
              type: Type.STRING,
              enum: [
                'add_sale',
                'add_udhaar',
                'settle_udhaar',
                'add_kharcha',
                'make_bill',
                'update_shelf',
                'create_order',
                'mark_chutti',
                'give_advance',
                'add_customer',
                'send_whatsapp',
                'schedule_alarm',
                'info_only',
              ],
            },
            proposedDataJson: {
              type: Type.STRING,
              description: 'Valid JSON string for proposedData matching actionType',
            },
          },
          required: [
            'agentId',
            'agentName',
            'detectedLanguage',
            'simpleText',
            'needsConfirmation',
            'actionType',
            'proposedDataJson',
          ],
        },
      },
    })
    );

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      agentId: number;
      agentName: string;
      detectedLanguage: string;
      simpleText: string;
      needsConfirmation: boolean;
      actionType: string;
      proposedDataJson: string;
    };

    let proposedData: Record<string, unknown> = {};
    try {
      proposedData = JSON.parse(parsed.proposedDataJson || '{}');
    } catch {
      proposedData = {};
    }

    res.json({
      transcript: spokenText,
      agentId: parsed.agentId,
      agentName: parsed.agentName,
      detectedLanguage: parsed.detectedLanguage,
      simpleText: parsed.simpleText,
      needsConfirmation: parsed.needsConfirmation,
      actionType: parsed.actionType,
      proposedData,
      jsonPayload: {
        agent: parsed.agentName,
        language: parsed.detectedLanguage,
        action: parsed.actionType,
        ...proposedData,
      },
    });
  } catch (err) {
    console.error('Command agent error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to process voice command',
    });
  }
});

app.post('/api/agent/photo-diary', async (req, res) => {
  try {
    const ai = getAiClient();
    const { imageBase64, mimeType, language } = req.body as {
      imageBase64: string;
      mimeType?: string;
      language?: string;
    };

    if (!imageBase64) {
      return res.status(400).json({ error: 'No diary image provided' });
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: imageBase64,
            },
          },
          {
            text: `You are HisabSnap 3.0 Photo Hisaab Agent (#1) and Barcode Agent (#13). Read this kirana shop diary / ledger photo carefully. Extract every handwritten entry (Name, Amount in Rs, Item, Date, Type: udhaar or sale). Never guess unclear entries: if unreadable, mark unclear=true and say "Samajh nahi aaya, ek baar phir bolo". Reply politely as "Seth ji" in ${language || 'Hindi'}. End simpleText with "Sahi hai? Haan / Nahi".`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            unclear: { type: Type.BOOLEAN },
            simpleText: { type: Type.STRING },
            entries: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  amount: { type: Type.NUMBER },
                  item: { type: Type.STRING },
                  date: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['udhaar', 'sale'] },
                },
                required: ['name', 'amount', 'item', 'date', 'type'],
              },
            },
          },
          required: ['unclear', 'simpleText', 'entries'],
        },
      },
    })
    );

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      unclear: boolean;
      simpleText: string;
      entries: Array<{ name: string; amount: number; item: string; date: string; type: string }>;
    };

    res.json({
      agentId: 1,
      agentName: 'Photo Hisaab Agent',
      detectedLanguage: language || shopState.language,
      simpleText: parsed.unclear
        ? 'Samajh nahi aaya, ek baar phir saaf photo bhejo, Seth ji.'
        : parsed.simpleText,
      needsConfirmation: !parsed.unclear && parsed.entries.length > 0,
      actionType: 'add_diary_batch',
      proposedData: { entries: parsed.entries },
      jsonPayload: parsed.entries,
    });
  } catch (err) {
    console.error('Photo diary error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to read diary photo',
    });
  }
});

app.post('/api/agent/photo-shelf', async (req, res) => {
  try {
    const ai = getAiClient();
    const { imageBase64, mimeType, language } = req.body as {
      imageBase64: string;
      mimeType?: string;
      language?: string;
    };

    if (!imageBase64) {
      return res.status(400).json({ error: 'No shelf image provided' });
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: imageBase64,
            },
          },
          {
            text: `You are HisabSnap 3.0 Shelf Scanner Agent (#9), Expiry Agent (#10), and Order Agent (#12). Inspect this Indian kirana shelf photo. Identify:
1) Finished/out-of-stock empty shelf spots (e.g. Maggi Noodles if empty gap is visible -> status: "finished", reorderQty: 20).
2) Low-stock items (status: "low").
3) Well-stocked items that should NOT be ordered ("mat mangana", status: "ok").
Reply politely to "Seth ji" in ${language || 'Hindi'} with clear short recommendations (which item finished + how many to order + what NOT to order).`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            simpleText: { type: Type.STRING },
            detectedItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ['finished', 'low', 'ok'] },
                  estimatedStock: { type: Type.INTEGER },
                  reorderQty: { type: Type.INTEGER },
                  advice: { type: Type.STRING },
                },
                required: ['name', 'status', 'estimatedStock', 'reorderQty', 'advice'],
              },
            },
          },
          required: ['simpleText', 'detectedItems'],
        },
      },
    })
    );

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      simpleText: string;
      detectedItems: Array<{
        name: string;
        status: 'finished' | 'low' | 'ok';
        estimatedStock: number;
        reorderQty: number;
        advice: string;
      }>;
    };

    const reorderItems = parsed.detectedItems
      .filter((i) => i.reorderQty > 0)
      .map((i) => ({
        item: i.name,
        qty: i.reorderQty,
        supplier: 'Akola Market Shop #12',
        rate: 12,
      }));

    res.json({
      agentId: 9,
      agentName: 'Shelf Scanner Agent',
      detectedLanguage: language || shopState.language,
      simpleText: parsed.simpleText,
      needsConfirmation: reorderItems.length > 0,
      actionType: 'create_order',
      proposedData: {
        items: reorderItems,
        shelfUpdates: parsed.detectedItems.map((d) => ({
          name: d.name,
          stock: d.estimatedStock,
        })),
      },
      jsonPayload: parsed.detectedItems,
    });
  } catch (err) {
    console.error('Photo shelf error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to scan shelf photo',
    });
  }
});

app.post('/api/agent/ai-help', async (req, res) => {
  try {
    const ai = getAiClient();
    const {
      utterance,
      audioBase64,
      audioMimeType,
      imageBase64,
      imageMimeType,
      preferredLanguage,
      languageLock,
    } = req.body as {
      utterance?: string;
      audioBase64?: string;
      audioMimeType?: string;
      imageBase64?: string;
      imageMimeType?: string;
      preferredLanguage?: string;
      languageLock?: boolean;
    };

    let spokenText = (utterance || '').trim();
    if (audioBase64 && !spokenText) {
      const transcribeResp = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: audioMimeType || 'audio/webm',
                  data: audioBase64,
                },
              },
              {
                text: 'Transcribe this Indian shopkeeper voice audio accurately in the exact language spoken (Hindi, Marathi, English, Tamil, Telugu, Bengali, Gujarati, Punjabi, Kannada, Odia, Assamese, Urdu, Malayalam). Return only transcript.',
              },
            ],
          },
        })
      );
      spokenText = (transcribeResp.text || '').trim();
    }

    if (!spokenText && !imageBase64) {
      return res.json({
        transcript: '',
        agentId: 38,
        agentName: 'AI Customer Care Agent',
        detectedLanguage: preferredLanguage || shopState.language,
        simpleText: 'Samajh nahi aaya, ek baar phir bolo, Seth ji.',
        needsConfirmation: false,
        actionType: 'info_only',
        proposedData: {},
        jsonPayload: {
          agent: 'AI Customer Care Agent',
          os: 'Shop OS',
          unclear: true,
        },
      });
    }

    const contextSnapshot = {
      shopName: shopState.shopName,
      todaySale: shopState.todaySale,
      todayUdhaar: shopState.todayUdhaar,
      dukaanKharcha: shopState.dukaanKharcha,
      gharKharcha: shopState.gharKharcha,
      profit: shopState.todaySale - shopState.dukaanKharcha,
      customers: shopState.customers.map((c) => ({
        name: c.name,
        udhaarBalance: c.udhaarBalance,
        daysPending: c.daysPending,
        landmark: c.landmark,
        distanceLabel: c.distanceLabel,
        etaLabel: c.etaLabel,
      })),
      shelf: shopState.shelf.map((s) => ({
        name: s.name,
        stock: s.stock,
        unit: s.unit,
        mrp: s.mrp,
        reorderQty: s.reorderQty,
        sharmaRate: s.sharmaRate,
        akolaRate: s.akolaRate,
      })),
      staff: shopState.staff.map((st) => ({
        name: st.name,
        baseSalary: st.baseSalary,
        chuttiDays: st.chuttiDays,
        perDayDeduction: st.perDayDeduction,
        advanceTaken: st.advanceTaken,
      })),
      calendarEvents: shopState.calendarEvents,
      alarms: shopState.alarms,
    };

    const langRule = languageLock
      ? `Language Lock is ON: you MUST reply strictly in the same language the shopkeeper spoke or selected (${preferredLanguage || shopState.language}).`
      : `Reply in the exact same language as the shopkeeper's message (${preferredLanguage || shopState.language}).`;

    const helpInstruction = `You are HisabSnap AI Help — AI Customer Care Agent (#38) & Hisab Voice Agent (#39) for Indian Kirana & Small Shopkeepers ("Seth ji" / "Bhaiya").
${langRule}
Rules:
1. Polite, practical, voice-friendly shop manager tone ("Seth ji").
2. Answer hisaab, udhaar, daily sale, profit = sale - kharcha, shelf stock/reorders, bill/rent alarms, worker chutti/salary, and customer/supplier/delivery map questions using the live Shop State.
3. If an image (diary/bill/shelf) is attached, read it carefully without guessing. If unclear, say "Samajh nahi aaya, ek baar phir bolo".
4. If the shopkeeper wants to record an entry, mark chutti, create an order, or settle udhaar, set needsConfirmation=true, end simpleText with "Sahi hai? Haan / Nahi", and fill proposedDataJson.`;

    const parts: Array<Record<string, unknown>> = [];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType || 'image/jpeg',
          data: imageBase64,
        },
      });
    }
    parts.push({
      text: `Live Shop OS State:\n${JSON.stringify(contextSnapshot)}\n\nShopkeeper Request: "${spokenText || 'Please inspect this shop photo and tell me the details.'}"`,
    });

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: helpInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              agentId: { type: Type.INTEGER },
              agentName: { type: Type.STRING },
              detectedLanguage: { type: Type.STRING },
              simpleText: { type: Type.STRING },
              needsConfirmation: { type: Type.BOOLEAN },
              actionType: {
                type: Type.STRING,
                enum: [
                  'add_sale',
                  'add_udhaar',
                  'settle_udhaar',
                  'add_kharcha',
                  'make_bill',
                  'update_shelf',
                  'create_order',
                  'mark_chutti',
                  'give_advance',
                  'add_customer',
                  'send_whatsapp',
                  'schedule_alarm',
                  'info_only',
                ],
              },
              proposedDataJson: { type: Type.STRING },
            },
            required: [
              'agentId',
              'agentName',
              'detectedLanguage',
              'simpleText',
              'needsConfirmation',
              'actionType',
              'proposedDataJson',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      agentId: number;
      agentName: string;
      detectedLanguage: string;
      simpleText: string;
      needsConfirmation: boolean;
      actionType: string;
      proposedDataJson: string;
    };

    let proposedData: Record<string, unknown> = {};
    try {
      proposedData = JSON.parse(parsed.proposedDataJson || '{}');
    } catch {
      proposedData = {};
    }

    res.json({
      transcript: spokenText,
      agentId: parsed.agentId || 38,
      agentName: parsed.agentName || 'AI Customer Care Agent',
      detectedLanguage: parsed.detectedLanguage || preferredLanguage || shopState.language,
      simpleText: parsed.simpleText,
      needsConfirmation: parsed.needsConfirmation,
      actionType: parsed.actionType,
      proposedData,
      jsonPayload: {
        agent: parsed.agentName || 'AI Customer Care Agent',
        wake_word: 'HisabSnap, Suno',
        os: 'Shop OS',
        language: parsed.detectedLanguage || preferredLanguage || shopState.language,
        status: parsed.needsConfirmation ? 'needs_confirmation' : 'answered',
        data: proposedData,
        ...(parsed.needsConfirmation
          ? { actions: ['Haan, Sahi Hai', 'Nahi, Galat Hai'] }
          : {}),
      },
    });
  } catch (err) {
    console.error('AI Help agent error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'AI Help could not respond right now',
    });
  }
});

app.post('/api/agent/tts', async (req, res) => {
  try {
    const ai = getAiClient('v1beta');
    const { text } = req.body as { text: string };
    if (!text) {
      return res.status(400).json({ error: 'Text is required for TTS' });
    }

    const voiceName = 'Charon';
    const style = 'Polite, respectful Indian shop manager speaking warmly';

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      })
    );

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No audio generated from TTS model' });
    }
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    console.error('TTS error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'TTS failed',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HisabSnap 3.0 server running on http://localhost:${PORT}`);
  });
}

startServer();

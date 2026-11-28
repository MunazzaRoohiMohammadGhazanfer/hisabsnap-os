export type SupportedLanguage =
  | 'Hindi'
  | 'Marathi'
  | 'English'
  | 'Tamil'
  | 'Telugu'
  | 'Bengali'
  | 'Gujarati'
  | 'Punjabi'
  | 'Odia'
  | 'Assamese'
  | 'Urdu'
  | 'Malayalam'
  | 'Kannada';

export interface LedgerEntry {
  id: string;
  customerName: string;
  item: string;
  amount: number;
  type: 'sale' | 'udhaar' | 'udhaar_paid' | 'dukaan_kharcha' | 'ghar_kharcha';
  paymentMode: 'cash' | 'upi' | 'udhaar';
  date: string;
  time: string;
  source: 'voice' | 'photo' | 'bill' | 'upi_match';
  confirmed: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  landmark: string;
  distanceLabel: string;
  etaLabel: string;
  udhaarBalance: number;
  daysPending: number;
  lastVisitDaysAgo: number;
  visitsThisMonth: number;
  isBirthdayToday?: boolean;
  mapX: number;
  mapY: number;
  status: 'udhaar_baki' | 'paid';
}

export interface ShelfItem {
  id: string;
  name: string;
  brand: string;
  barcode: string;
  stock: number;
  minStock: number;
  unit: string;
  mrp: number;
  sellPrice: number;
  expiryDaysLeft: number;
  shelfRow: 'Top' | 'Middle' | 'Bottom';
  reorderQty: number;
  sharmaRate: number;
  akolaRate: number;
  expectedStock?: number;
  theftMismatch?: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  baseSalary: number;
  chuttiDays: number;
  perDayDeduction: number;
  advanceTaken: number;
  presentToday: boolean;
}

export interface CalendarEvent {
  day: number;
  title: string;
  amount: number;
  dotType: 'profit' | 'udhaar' | 'bill';
  detail: string;
  saleAmount?: number;
  udhaarAmount?: number;
}

export interface PendingConfirmation {
  id: string;
  agentId: number;
  agentName: string;
  detectedLanguage: string;
  simpleText: string;
  needsConfirmation: boolean;
  actionType:
    | 'add_sale'
    | 'add_udhaar'
    | 'settle_udhaar'
    | 'add_kharcha'
    | 'make_bill'
    | 'update_shelf'
    | 'create_order'
    | 'mark_chutti'
    | 'give_advance'
    | 'add_customer'
    | 'send_whatsapp'
    | 'schedule_alarm'
    | 'info_only';
  proposedData: Record<string, unknown>;
  jsonPayload: Record<string, unknown>;
  imagePreviewUrl?: string;
}

export interface ShopState {
  shopName: string;
  ownerName: string;
  language: SupportedLanguage;
  todaySale: number;
  todayUdhaar: number;
  dukaanKharcha: number;
  gharKharcha: number;
  cashInDrawer: number;
  expectedCash: number;
  upiCollected: number;
  monthlySaving: number;
  rentReserve: number;
  gstEstimateMonthly: number;
  entries: LedgerEntry[];
  customers: CustomerProfile[];
  shelf: ShelfItem[];
  staff: StaffMember[];
  calendarEvents: CalendarEvent[];
  orderList: Array<{ id: string; item: string; qty: number; supplier: string; rate: number }>;
  alarms: Array<{ id: string; timeLabel: string; message: string; kind: 'bill' | 'stock' | 'udhaar' | 'festival' | 'security' }>;
}

export interface AiHelpMessage {
  id: string;
  sender: 'shopkeeper' | 'manager';
  text: string;
  language: string;
  agentId?: number;
  agentName?: string;
  needsConfirmation?: boolean;
  actionType?: PendingConfirmation['actionType'];
  proposedData?: Record<string, unknown>;
  jsonPayload?: Record<string, unknown>;
  imagePreviewUrl?: string;
  confirmedStatus?: 'confirmed' | 'rejected';
  timestamp: string;
}


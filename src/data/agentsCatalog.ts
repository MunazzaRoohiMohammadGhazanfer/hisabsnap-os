export interface AgentMeta {
  id: number;
  name: string;
  category:
    | 'Hisab & Tax'
    | 'Shelf & Stock'
    | 'Calendar & Alarms'
    | 'Bazaar Map'
    | 'Staff & Customers'
    | 'Finance & Ghar'
    | 'AI Help & Voice';
  samplePrompt: string;
  summary: string;
}

export const ALL_40_AGENTS: AgentMeta[] = [
  { id: 1, name: 'Photo Hisaab Agent', category: 'Hisab & Tax', samplePrompt: 'Diary ki photo padh ke hisaab likho', summary: 'Diary photo -> Name, Amount, Item, Date' },
  { id: 2, name: 'Voice Hisaab Agent', category: 'Hisab & Tax', samplePrompt: 'Ramesh ne 500 ka chawal liya, udhaar pe likh de', summary: 'Bol ke turant udhaar ya bikri likhe' },
  { id: 3, name: 'Auto-Calculate Agent', category: 'Hisab & Tax', samplePrompt: 'Aaj ka total bikri, udhaar aur profit batao', summary: 'Daily Sale, Udhaar Total, Profit = Sale - Kharcha' },
  { id: 4, name: 'Udhaar Agent', category: 'Hisab & Tax', samplePrompt: 'Ramesh ka total kitna udhaar bacha hai?', summary: 'Customer-wise baki udhaar turant bataye' },
  { id: 5, name: 'UPI Match Agent', category: 'Hisab & Tax', samplePrompt: 'PhonePe pe 500 aaya hai, Ramesh ka udhaar kaat du?', summary: 'UPI payment ko customer udhaar se match kare' },
  { id: 6, name: 'Cash Match Agent', category: 'Hisab & Tax', samplePrompt: 'Aaj galla aur cash match karke batao', summary: 'Cash drawer me kami ya zyada bataye' },
  { id: 7, name: 'Bill Maker Agent', category: 'Hisab & Tax', samplePrompt: '2 Maggi plus 1 Chai plus 1 Dudh ka bill banao', summary: 'Bina typing bole hue items ka pakka bill' },
  { id: 8, name: 'GST / Tax Agent', category: 'Hisab & Tax', samplePrompt: 'Is mahine ka GST aur tax simple me batao', summary: 'Monthly tax summary aasan bhasha me' },
  { id: 9, name: 'Shelf Scanner Agent', category: 'Shelf & Stock', samplePrompt: 'Shelf scan karke batao kya khatam hai', summary: 'Khatam aur bacha samaan photo se pehchane' },
  { id: 10, name: 'Expiry Agent', category: 'Shelf & Stock', samplePrompt: 'Kaunsa samaan jaldi expire hone wala hai?', summary: 'Expire hone wale packet aage rakhne ki salah' },
  { id: 11, name: 'Rate Compare Agent', category: 'Shelf & Stock', samplePrompt: 'Sharma Supplier aur Akola wale ka rate compare karo', summary: 'Sabse sasta supplier rate dikhaye' },
  { id: 12, name: 'Order Agent', category: 'Shelf & Stock', samplePrompt: 'Khatam samaan ki order list bana do', summary: 'Auto reorder list taiyar kare' },
  { id: 13, name: 'Barcode Agent', category: 'Shelf & Stock', samplePrompt: 'Barcode 8901058001150 scan karke rate aur stock batao', summary: 'Barcode se turant MRP aur stock bataye' },
  { id: 14, name: 'Stock Discrepancy Agent', category: 'Shelf & Stock', samplePrompt: 'Stock aur bikri me koi kami ya fark hai kya?', summary: 'Bina bikri stock kam hone par alert de' },
  { id: 15, name: 'Calendar Agent', category: 'Calendar & Alarms', samplePrompt: 'Is mahine ka rent, fees aur light bill calendar dikhao', summary: 'Full month dots: Profit, Udhaar, Bill' },
  { id: 16, name: 'Bill Alarm Agent', category: 'Calendar & Alarms', samplePrompt: 'Kal aur parso ka kaunsa bill baki hai?', summary: 'Light bill aur rent ke samay se pehle alarm' },
  { id: 17, name: 'Udhaar Alarm Agent', category: 'Calendar & Alarms', samplePrompt: '5 din se zyada purana udhaar kiska baki hai?', summary: 'Purane udhaar par WhatsApp reminder salah' },
  { id: 18, name: 'Festival Agent', category: 'Calendar & Alarms', samplePrompt: 'Aane wale tyohar ke liye kya zyada mangana hai?', summary: 'Diwali/Holi ke hisaab se smart stock tip' },
  { id: 19, name: 'Birthday Agent', category: 'Calendar & Alarms', samplePrompt: 'Aaj kisi customer ka birthday hai kya?', summary: 'Customer birthday wish + offer bheje' },
  { id: 20, name: 'Daily Summary Agent', category: 'Calendar & Alarms', samplePrompt: 'Raat 9 baje wala aaj ka pura summary sunao', summary: 'Din bhar ki bikri, udhaar aur profit summary' },
  { id: 21, name: 'Customer Map Agent', category: 'Bazaar Map', samplePrompt: 'Ramesh ka ghar map pe kitni door hai?', summary: 'Customer landmark, distance aur time bataye' },
  { id: 22, name: 'Delivery Agent', category: 'Bazaar Map', samplePrompt: 'Ramesh ko samaan bhejna hai, delivery boy ko bheju?', summary: 'Delivery distance aur time estimate' },
  { id: 23, name: 'Delivery Route Agent', category: 'Bazaar Map', samplePrompt: 'Ramesh, Suresh aur Raju ka sabse chhota delivery route batao', summary: 'Petrol aur samay bachane wala route' },
  { id: 24, name: 'Supplier Map Agent', category: 'Bazaar Map', samplePrompt: 'Akola Market supplier dukaan kitni door hai?', summary: 'Wholesale supplier location aur rasta' },
  { id: 25, name: 'Nearest Shop Agent', category: 'Bazaar Map', samplePrompt: 'Maggi mere paas nahi hai, paas wali dukaan kahan hai?', summary: 'Urgent samaan ke liye 200m paas ki dukaan' },
  { id: 26, name: 'Attendance Agent', category: 'Staff & Customers', samplePrompt: 'Raju aaj nahi aaya, chutti likh de', summary: 'Bol ke staff haziri ya chutti likhe' },
  { id: 27, name: 'Chutti Agent', category: 'Staff & Customers', samplePrompt: 'Raju ne is mahine kitne din chutti li?', summary: 'Mahine bhar ki chuttiyon ka hisaab' },
  { id: 28, name: 'Salary Agent', category: 'Staff & Customers', samplePrompt: 'Raju aur Shyam ki is mahine ki salary batao', summary: 'Chutti kat ke sahi salary calculate kare' },
  { id: 29, name: 'Advance Agent', category: 'Staff & Customers', samplePrompt: 'Raju ko 1000 advance diya hai, likh le', summary: 'Staff advance salary alag track kare' },
  { id: 30, name: 'WhatsApp Agent', category: 'Staff & Customers', samplePrompt: 'Ramesh ko udhaar ka pyara WhatsApp message banao', summary: 'Polite WhatsApp reminder message draft' },
  { id: 31, name: 'Missing Customer Agent', category: 'Staff & Customers', samplePrompt: 'Kaunsa customer kai din se dukaan nahi aaya?', summary: '3+ din se gayab customer ko call yaad dilaye' },
  { id: 32, name: 'New Customer Agent', category: 'Staff & Customers', samplePrompt: 'Naya customer Mohan, Station Road, phone 9876543210 save karo', summary: 'Voice se naya customer aur pata save kare' },
  { id: 33, name: 'Loyal Customer Agent', category: 'Staff & Customers', samplePrompt: 'Roz aane wale customer ko aaj kya discount du?', summary: 'Regular customer ko 10 Rs discount salah' },
  { id: 34, name: 'Loan Agent', category: 'Finance & Ghar', samplePrompt: '6 mahine ke hisaab se 50000 loan report banao', summary: 'Bank/Mudra loan ke liye saaf hisaab report' },
  { id: 35, name: 'Saving Agent', category: 'Finance & Ghar', samplePrompt: 'Is mahine kitna bacha hai, rent ke liye alag rakhu?', summary: 'Rent aur emergency bachat alag rakhe' },
  { id: 36, name: 'Kharcha Agent', category: 'Finance & Ghar', samplePrompt: 'Dukaan kharcha aur ghar kharcha alag alag dikhao', summary: 'Dukaan aur ghar ka kharcha mix na hone de' },
  { id: 37, name: 'Ghar Hisaab Agent', category: 'Finance & Ghar', samplePrompt: 'Ghar ka doodh wala 900 aur school fees 2000 likh de', summary: 'School fees, doodh, ghar rent alag hisaab' },
  { id: 38, name: 'AI Customer Care Agent', category: 'AI Help & Voice', samplePrompt: 'Aaj ka hisaab, udhaar aur profit batao', summary: '24x7 Shopkeeper AI Help Desk — har bhasha me' },
  { id: 39, name: 'Hisab Voice Agent', category: 'AI Help & Voice', samplePrompt: 'Ramesh ka udhaar kitna bacha hai?', summary: 'Voice se turant hisaab, stock, bill aur map poochho' },
  { id: 40, name: 'Master Voice Agent "HisabSnap, Suno"', category: 'AI Help & Voice', samplePrompt: 'HisabSnap Suno, aaj ka pura hisaab batao', summary: 'Master Agent jo baki 39 agents chalata hai' },
];

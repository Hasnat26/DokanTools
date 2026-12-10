// `name`/`unit` are the Bangla labels shown to the shopkeeper. `english_name`/`english_unit` are what the
// English-only invoice prints. The app never prints Bangla on an invoice.
export type ProductPreset = { name: string; unit: string; english_name: string; english_unit: string; purchase_price?: number; sale_price?: number };

const p = (name: string, english_name: string, unit: string, english_unit: string): ProductPreset => ({ name, english_name, unit, english_unit });

export const SHOP_TYPES = [
  { value: "grocery", label: "মুদির দোকান" },
  { value: "pharmacy", label: "ফার্মেসি" },
  { value: "food", label: "খাবারের দোকান / রেস্টুরেন্ট" },
  { value: "salon", label: "সেলুন" },
  { value: "general", label: "অন্যান্য দোকান" }
] as const;

/** Common Bangladeshi dishes and drinks with the English names printed on invoices. */
export const FOOD_CATALOGUE: ProductPreset[] = [
    p("সাদা ভাত", "Steamed Rice", "প্লেট", "plate"),
    p("খিচুড়ি", "Khichuri", "প্লেট", "plate"),
    p("ভুনা খিচুড়ি", "Bhuna Khichuri", "প্লেট", "plate"),
    p("পোলাও", "Polao", "প্লেট", "plate"),
    p("কাচ্চি বিরিয়ানি", "Kacchi Biryani", "প্লেট", "plate"),
    p("তেহারি", "Tehari", "প্লেট", "plate"),
    p("ডাল", "Dal (Lentil Soup)", "বাটি", "bowl"),
    p("আলু ভর্তা", "Aloo Bhorta (Mashed Potato)", "পিস", "pc"),
    p("বেগুন ভর্তা", "Begun Bhorta (Mashed Eggplant)", "পিস", "pc"),
    p("শুঁটকি ভর্তা", "Shutki Bhorta (Dried Fish Mash)", "পিস", "pc"),
    p("রুই মাছ", "Rui Fish Curry", "পিস", "pc"),
    p("কাতলা মাছ", "Katla Fish Curry", "পিস", "pc"),
    p("পাবদা মাছ", "Pabda Fish Curry", "পিস", "pc"),
    p("ইলিশ ভাজা", "Hilsa Fish Fry", "পিস", "pc"),
    p("ইলিশ ভাপা", "Ilish Bhapa (Steamed Hilsa)", "পিস", "pc"),
    p("চিংড়ি ভুনা", "Prawn Bhuna", "প্লেট", "plate"),
    p("মুরগির মাংস", "Chicken Curry", "পিস", "pc"),
    p("গরুর মাংস", "Beef Curry", "প্লেট", "plate"),
    p("খাসির মাংস", "Mutton Curry", "প্লেট", "plate"),
    p("হাঁসের মাংস", "Duck Curry", "প্লেট", "plate"),
    p("ডিম ভাজা", "Fried Egg", "পিস", "pc"),
    p("ডিম ভুনা", "Egg Bhuna (Egg Curry)", "পিস", "pc"),
    p("মিক্সড সবজি", "Mixed Vegetables", "বাটি", "bowl"),
    p("লাউ ঘণ্ট", "Lau Ghonto (Bottle Gourd)", "বাটি", "bowl"),
    p("পরোটা", "Paratha", "পিস", "pc"),
    p("রুটি", "Roti (Flatbread)", "পিস", "pc"),
    p("লুচি", "Luchi", "পিস", "pc"),
    p("ডালপুরি", "Dal Puri", "পিস", "pc"),
    p("সিঙ্গারা", "Singara", "পিস", "pc"),
    p("সমুচা", "Samosa", "পিস", "pc"),
    p("ছোলা ভুনা", "Chola Bhuna (Spiced Chickpeas)", "প্লেট", "plate"),
    p("চটপটি", "Chotpoti", "প্লেট", "plate"),
    p("ফুচকা", "Fuchka", "প্লেট", "plate"),
    p("হালিম", "Haleem", "বাটি", "bowl"),
    p("পায়েস", "Payesh (Rice Pudding)", "বাটি", "bowl"),
    p("রসগোল্লা", "Roshogolla", "পিস", "pc"),
    p("মিষ্টি দই", "Mishti Doi (Sweet Yogurt)", "কাপ", "cup"),
    p("চা", "Tea", "কাপ", "cup"),
    p("দুধ চা", "Milk Tea", "কাপ", "cup"),
    p("কফি", "Coffee", "কাপ", "cup"),
    p("লাচ্ছি", "Lassi", "গ্লাস", "glass"),
    p("বোরহানি", "Borhani", "গ্লাস", "glass"),
    p("লেবুর শরবত", "Lemon Sherbet", "গ্লাস", "glass"),
    p("ডাবের পানি", "Green Coconut Water", "পিস", "pc"),
    p("পানি", "Drinking Water", "বোতল", "bottle"),
    p("কোমল পানীয়", "Soft Drink", "বোতল", "bottle"),
];

export const PRODUCT_PRESETS: Record<string, ProductPreset[]> = {
  grocery: [
    p("চাল", "Rice (Raw)", "কেজি", "kg"), p("আটা", "Flour (Atta)", "কেজি", "kg"), p("ডাল", "Lentils", "কেজি", "kg"),
    p("আলু", "Potato", "কেজি", "kg"), p("পেঁয়াজ", "Onion", "কেজি", "kg"), p("সয়াবিন তেল", "Soybean Oil", "লিটার", "litre"),
    p("লবণ", "Salt", "প্যাকেট", "packet"), p("চিনি", "Sugar", "কেজি", "kg"), p("ডিম", "Egg", "পিস", "pc"),
    p("সাবান", "Soap", "পিস", "pc"), p("শ্যাম্পু", "Shampoo", "প্যাকেট", "packet"), p("বিস্কুট", "Biscuit", "প্যাকেট", "packet"),
    p("ম্যাচ", "Matchbox", "বক্স", "box"), p("দুধ", "Milk", "লিটার", "litre"), p("মরিচ", "Chilli", "কেজি", "kg")
  ],
  pharmacy: [
    p("প্যারাসিটামল", "Paracetamol", "স্ট্রিপ", "strip"), p("ওআরএস", "ORS", "প্যাকেট", "packet"), p("অ্যান্টাসিড", "Antacid", "স্ট্রিপ", "strip"),
    p("কাশির সিরাপ", "Cough Syrup", "বোতল", "bottle"), p("ভিটামিন ট্যাবলেট", "Vitamin Tablet", "স্ট্রিপ", "strip"), p("ব্যান্ডেজ", "Bandage", "পিস", "pc"),
    p("মাস্ক", "Face Mask", "পিস", "pc"), p("হ্যান্ড স্যানিটাইজার", "Hand Sanitizer", "বোতল", "bottle"), p("থার্মোমিটার", "Thermometer", "পিস", "pc"),
    p("কটন", "Cotton", "প্যাকেট", "packet"), p("আই ড্রপ", "Eye Drop", "বোতল", "bottle"), p("সিরিঞ্জ", "Syringe", "পিস", "pc")
  ],
  food: FOOD_CATALOGUE,
  salon: [
    p("চুল কাটা", "Haircut", "সেবা", "service"), p("দাড়ি ট্রিম", "Beard Trim", "সেবা", "service"), p("শ্যাম্পু", "Shampoo Wash", "সেবা", "service"),
    p("ফেসিয়াল", "Facial", "সেবা", "service"), p("হেয়ার কালার", "Hair Colour", "সেবা", "service"), p("হেয়ার জেল", "Hair Gel", "পিস", "pc")
  ],
  general: [
    p("পণ্য ১", "Item 1", "পিস", "pc"), p("পণ্য ২", "Item 2", "পিস", "pc"), p("পণ্য ৩", "Item 3", "পিস", "pc")
  ]
};

/** Lowercase, trim and collapse whitespace so lookups ignore spacing/case differences. */
const norm = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * English invoice name for a shopkeeper (Bangla) item name, from the preset catalogues.
 * Searches the shop's own type first so e.g. "ডাল" resolves per shop type. Returns null if unknown,
 * in which case the shopkeeper must supply an English name before the invoice can print.
 */
export function englishNameFor(name: string, shopType?: string): string | null {
  const key = norm(name);
  const groups = [shopType ? PRODUCT_PRESETS[shopType] : undefined, ...Object.values(PRODUCT_PRESETS)];
  for (const group of groups) {
    const hit = group?.find(preset => norm(preset.name) === key || norm(preset.english_name) === key);
    if (hit) return hit.english_name;
  }
  return null;
}

/** English unit label (e.g. "plate") for a Bangla unit label, or null if not a known preset unit. */
export function englishUnitFor(unit: string): string | null {
  const key = norm(unit);
  for (const group of Object.values(PRODUCT_PRESETS)) {
    const hit = group.find(preset => norm(preset.unit) === key || norm(preset.english_unit) === key);
    if (hit) return hit.english_unit;
  }
  return null;
}

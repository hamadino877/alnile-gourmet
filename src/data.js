import menu from "./menu.json";

// ─── إعدادات المطعم (عدّلها هنا فقط) ─────────────────────────────────
export const WA_NUMBER    = "971554099255";
export const PHONE_NUMBER = "0554099255";
export const ADDRESS      = "دبي، البرشاء جنوب الثالثة، أرجان، بناية روز بالاس، محل رقم 15";
export const OPEN_HOUR    = 11;   // 11:00 ص
export const CLOSE_HOUR   = 23;   // 11:00 م
export const FREE_DELIVERY_MIN = 150;
export const DELIVERY_FEE      = 15;

export const SOCIAL = {
  facebook:  "https://www.facebook.com/alnilegourmet/",
  instagram: "https://www.instagram.com/al_nile_gourmet",
  tiktok:    "https://www.tiktok.com/@nile.gourmet",
  talabat:   "https://www.talabat.com/uae/restaurant/731697/alnil-gourmet-al-barsha-south?aid=6822",
  deliveroo: "https://deliveroo.ae/menu/dubai/south-barsha-arjan/al-nile-gourmet",
  noon:      "https://food.noon.com/uae-ar/outlet/LNLGRMZMHT/",
};

// ─── التصنيفات (ثابتة - المنتجات تُدار من لوحة التحكم) ─────────────────
export const CATS = [
  {"id":"butcher_beef","name":"اللحوم البقري","nameEn":"Beef","type":"butcher"},
  {"id":"butcher_naimi","name":"لحوم ضاني نعيمي","nameEn":"Naimi Lamb","type":"butcher"},
  {"id":"butcher_aus","name":"لحوم ضاني أسترالي","nameEn":"Australian Lamb","type":"butcher"},
  {"id":"butcher_chicken","name":"دجاج وطيور","nameEn":"Poultry","type":"butcher"},
  {"id":"butcher_grill-ready","name":"جاهز للشواء","nameEn":"Ready-to-Grill","type":"butcher"},
  {"id":"butcher_fry-ready","name":"جاهز على التحمير","nameEn":"Ready-to-Fry","type":"butcher"},
  {"id":"restaurant_soups","name":"الشوربة","nameEn":"Soups","type":"restaurant"},
  {"id":"restaurant_salads","name":"السلطات والمقبلات","nameEn":"Salads","type":"restaurant"},
  {"id":"restaurant_hot","name":"مقبلات ساخنة","nameEn":"Hot Appetizers","type":"restaurant"},
  {"id":"restaurant_mahashi","name":"المحاشي","nameEn":"Mahashi","type":"restaurant"},
  {"id":"restaurant_nile","name":"أطباق النيل المميزة","nameEn":"Nile Specialties","type":"restaurant"},
  {"id":"restaurant_grills","name":"المشويات","nameEn":"Grills","type":"restaurant"},
  {"id":"restaurant_tageen","name":"طواجن وخضار","nameEn":"Tagens","type":"restaurant"},
  {"id":"restaurant_feteer","name":"الفطير المصري","nameEn":"Egyptian Feteer","type":"restaurant"},
  {"id":"restaurant_sides","name":"أطباق جانبية","nameEn":"Sides","type":"restaurant"},
  {"id":"restaurant_catering","name":"الكاترنج","nameEn":"Catering","type":"restaurant","catering":true},
];

// ─── المنتجات الافتراضية (تُستخدم لو قاعدة البيانات فاضية) ──────────────
const IBB = "https://i.ibb.co/";
const FEATURED = new Set([
  "butcher_beef_0", "butcher_beef_11", "butcher_naimi_2", "butcher_aus_4", "butcher_grill-ready_6", "butcher_grill-ready_11",
  "restaurant_grills_0", "restaurant_grills_1", "restaurant_grills_2", "restaurant_grills_4", "restaurant_nile_4", "restaurant_tageen_1",
]);

export const DEFAULT_PRODUCTS = menu.map((m) => ({
  id: m.id, cid: m.cid, name: m.name, nameEn: m.nameEn, price: m.price,
  img: IBB + m.img, variants: m.variants || null,
  available: true, featured: FEATURED.has(m.id), sort: m.sort,
}));

export const DEFAULT_SETTINGS = {
  hero: IBB + "ym2LDbWc/mixboard-image-72.png",
  logo: IBB + "B2MQC3ff/Gemini-Generated-Image-hjym2mhjym2mhjym.png",
};

export const REVIEWS = [
  {"name":"أحمد محمد","rating":5,"text":"أفضل لحمة في دبي! الجودة ممتازة والتوصيل سريع. ما شاء الله على المكان.","date":"قبل يومين","avatar":"أ"},
  {"name":"سارة الأنصاري","rating":5,"text":"الأكل زي بيتنا في مصر 😭❤️ المشاوي رائعة وحجم الطبق كبير بالسعر ده.","date":"قبل أسبوع","avatar":"س"},
  {"name":"محمد خالد","rating":5,"text":"الملحمة ممتازة، اللحمة طازة والتقطيع احترافي. هنطلب تاني إن شاء الله","date":"قبل أسبوعين","avatar":"م"},
  {"name":"نور الدين","rating":4,"text":"المطعم جميل والطعام لذيذ. الخدمة سريعة. أنصح بالفتة والمشاوي!","date":"قبل شهر","avatar":"ن"},
  {"name":"ريم العلي","rating":5,"text":"طلبت حمام محشي وكان خرافي! أفضل حاجة أكلتها في دبي من بعيد 🔥","date":"قبل شهر","avatar":"ر"},
];

// ─── أدوات مساعدة ─────────────────────────────────────────────────────
export const catType = (cid) => CATS.find((c) => c.id === cid)?.type || "restaurant";

/** رقم بدون كسور زائدة: 87.5 → "87.5" ، 60 → "60" */
export const fmt = (n) => {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, "");
};

/** توحيد النص العربي للبحث (تشكيل، همزات، تاء مربوطة...) */
export const norm = (s) =>
  String(s || "").toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");

/** حالة المحل حسب توقيت دبي بغض النظر عن جهاز العميل */
export function getShopStatus() {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
  const h = Number(p.find((x) => x.type === "hour").value) % 24;
  const m = Number(p.find((x) => x.type === "minute").value);
  const now = h * 60 + m, open = OPEN_HOUR * 60, close = CLOSE_HOUR * 60;
  if (now >= open && now < close) {
    const left = close - now;
    return { open: true, label: left <= 60 ? `🟡 يغلق خلال ${left} دقيقة` : "🟢 مفتوح الآن" };
  }
  return { open: false, label: "🔴 مغلق - يفتح ١١:٠٠ ص" };
}

export const validatePhone = (phone) => {
  if (!phone) return true;
  return /^(\+971|00971|971|0)?5[0-9]{8}$|^(\+971|971|0)[0-9]{8,9}$/.test(phone.replace(/[\s\-()]/g, ""));
};

export const load = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
export const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
};

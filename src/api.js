// اتصال خفيف بـ Supabase عبر fetch مباشرة (بدون مكتبات = موقع أسرع)
const BASE = (import.meta.env.VITE_SUPABASE_URL || "https://ammwaolytxrudqzylrjx.supabase.co").replace(/\/+$/, "");
// المفتاح العام (publishable) آمن للنشر في الواجهة - الحماية الحقيقية من سياسات قاعدة البيانات
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_-uwoeWTTq9R3IMjXcRoYxQ_9md_ehFR";
const BUCKET = "menu-images";
const SESSION_KEY = "nile_session";

export const configured = Boolean(BASE && KEY);

// ─── الجلسة ──────────────────────────────────────────────────────────
let session = null;
try { session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { /* ignore */ }

function setSession(s) {
  session = s;
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}
const toSession = (d) => ({
  access_token: d.access_token,
  refresh_token: d.refresh_token,
  expires_at: Date.now() + Math.max(60, (d.expires_in || 3600) - 60) * 1000,
  email: d.user?.email || session?.email || "",
});

export const isLoggedIn = () => Boolean(session?.access_token);
export const sessionEmail = () => session?.email || "";
export const logout = () => setSession(null);

// ─── طلب عام ─────────────────────────────────────────────────────────
async function req(path, { method = "GET", body, headers = {}, token, raw = false } = {}) {
  if (!configured) throw new Error("قاعدة البيانات غير مربوطة بعد");
  const h = { apikey: KEY, ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined && !raw) h["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  } catch {
    throw new Error("تعذّر الاتصال بالإنترنت");
  }
  if (!res.ok) {
    let msg = "";
    try { const j = await res.json(); msg = j.message || j.msg || j.error_description || j.error || ""; } catch { /* ignore */ }
    throw new Error(msg || `خطأ ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function token() {
  if (!session) throw new Error("سجّل الدخول أولاً");
  if (Date.now() > session.expires_at) {
    try {
      const d = await req("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } });
      setSession(toSession(d));
    } catch {
      setSession(null);
      throw new Error("انتهت الجلسة، سجّل الدخول مرة أخرى");
    }
  }
  return session.access_token;
}

export async function login(email, password) {
  try {
    const d = await req("/auth/v1/token?grant_type=password", { method: "POST", body: { email: email.trim(), password } });
    setSession(toSession(d));
  } catch (e) {
    throw new Error(/invalid login/i.test(e.message) ? "البريد أو كلمة السر غير صحيحة" : e.message);
  }
}

// ─── المنتجات ────────────────────────────────────────────────────────
const fromRow = (r) => ({
  id: r.id, cid: r.cid, name: r.name_ar, nameEn: r.name_en || "",
  price: Number(r.price) || 0, variants: r.variants?.length ? r.variants : null,
  img: r.image_url || "", available: r.available !== false, featured: !!r.featured, sort: r.sort ?? 0,
});
const toRow = (p) => ({
  id: p.id, cid: p.cid, name_ar: p.name, name_en: p.nameEn || "", price: p.price,
  variants: p.variants?.length ? p.variants : null, image_url: p.img || null,
  available: p.available !== false, featured: !!p.featured, sort: p.sort ?? 0,
});

export const fetchProducts = async () => (await req("/rest/v1/products?select=*&order=sort.asc")).map(fromRow);

export async function saveProducts(list) {
  const t = await token();
  for (let i = 0; i < list.length; i += 100) {
    await req("/rest/v1/products?on_conflict=id", {
      method: "POST", token: t, body: list.slice(i, i + 100).map(toRow),
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    });
  }
}

export async function deleteProduct(id) {
  await req(`/rest/v1/products?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", token: await token() });
}

// ─── إعدادات الموقع (صورة الغلاف والشعار) ──────────────────────────────
export async function fetchSettings() {
  const rows = await req("/rest/v1/settings?select=*");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function saveSetting(key, value) {
  await req("/rest/v1/settings?on_conflict=key", {
    method: "POST", token: await token(), body: { key, value },
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
  });
}

// ─── الصور ───────────────────────────────────────────────────────────
const PUBLIC_PREFIX = `${BASE}/storage/v1/object/public/${BUCKET}/`;

export async function uploadImage(blob, folder = "products") {
  const t = await token();
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/jpeg" ? "jpg" : "webp";
  const path = `${folder}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  await req(`/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST", token: t, raw: true, body: blob,
    headers: { "Content-Type": blob.type, "Cache-Control": "max-age=31536000" },
  });
  return PUBLIC_PREFIX + path;
}

/** حذف صورة قديمة من التخزين (لو كانت مرفوعة عندنا) - بدون إيقاف العملية لو فشل */
export async function deleteImage(url) {
  if (!url || !url.startsWith(PUBLIC_PREFIX)) return;
  try { await req(`/storage/v1/object/${BUCKET}/${url.slice(PUBLIC_PREFIX.length)}`, { method: "DELETE", token: await token() }); } catch { /* ignore */ }
}

export const isOurImage = (url) => Boolean(url) && url.startsWith(PUBLIC_PREFIX);

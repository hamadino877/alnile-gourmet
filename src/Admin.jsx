import { useEffect, useMemo, useRef, useState } from "react";
import { CATS, DEFAULT_SETTINGS, fmt, norm, save } from "./data";
import {
  configured, deleteImage, deleteProduct, fetchProducts, isOurImage, login, saveProducts, saveSetting,
  sessionEmail, uploadImage,
} from "./api";

const FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%231E1E1E'/%3E%3Ctext x='50' y='64' font-size='38' text-anchor='middle'%3E%F0%9F%8D%96%3C/text%3E%3C/svg%3E";
const Thumb = ({ src, style }) => <img src={src || FALLBACK} alt="" style={style} loading="lazy" decoding="async" onError={(e) => { e.currentTarget.src = FALLBACK; }} />;

const num = (s) => {
  const v = parseFloat(String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, "."));
  return Number.isFinite(v) ? v : NaN;
};

// ─── ضغط الصور قبل الرفع (يحوّل الصورة الثقيلة إلى ~٨٠ كيلو WebP) ─────────
async function toBitmap(file) {
  if (window.createImageBitmap) { try { return await createImageBitmap(file); } catch { /* fallback below */ } }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("الملف ليس صورة صالحة")); };
    img.src = url;
  });
}

export async function compress(file, max = 900) {
  const bmp = await toBitmap(file);
  const w0 = bmp.naturalWidth || bmp.width, h0 = bmp.naturalHeight || bmp.height;
  const r = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w0 * r));
  c.height = Math.max(1, Math.round(h0 * r));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  let blob = await new Promise((res) => c.toBlob(res, "image/webp", 0.82));
  if (!blob || blob.type !== "image/webp") blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
  if (!blob) throw new Error("تعذّر معالجة الصورة");
  return blob;
}

// ─── تسجيل الدخول ────────────────────────────────────────────────────
export function AdminLogin({ onSuccess, onClose }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);
  const [lock, setLock] = useState(0);

  useEffect(() => {
    if (lock <= 0) return;
    const t = setTimeout(() => setLock((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [lock]);

  const submit = async () => {
    if (busy || lock > 0) return;
    setBusy(true); setErr("");
    try {
      await login(email, pw);
      onSuccess();
    } catch (e) {
      setErr(e.message);
      setPw("");
      if (fails + 1 >= 5) { setFails(0); setLock(30); } else setFails(fails + 1);
    }
    setBusy(false);
  };

  return (
    <div className="admin-login-ov" onClick={onClose} role="dialog" aria-modal="true">
      <div className="admin-login-box" onClick={(e) => e.stopPropagation()}>
        <div className="admin-login-logo">🔐</div>
        <p className="admin-login-title">لوحة التحكم</p>
        {!configured ? (
          <p className="admin-login-err" style={{ lineHeight: 1.8 }}>قاعدة البيانات غير مربوطة بعد.<br />اتبع خطوات ملف README لربط Supabase ثم أعد المحاولة.</p>
        ) : lock > 0 ? (
          <p className="admin-login-err">🔒 محاولات كثيرة - حاول بعد {lock} ثانية</p>
        ) : (
          <>
            <p className="admin-login-sub">سجّل الدخول بحساب المسؤول</p>
            <input className="admin-login-inp" type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="username" style={{ letterSpacing: 0, direction: "ltr" }} autoFocus />
            <input className="admin-login-inp" type="password" placeholder="••••••••" value={pw} onChange={(e) => setPw(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()} autoComplete="current-password" />
            {err && <p className="admin-login-err">❌ {err}</p>}
            <button className="admin-login-btn" onClick={submit} disabled={busy || !email || !pw}>{busy ? "جارٍ الدخول..." : "دخول ←"}</button>
          </>
        )}
        <button className="btn-cancel" onClick={onClose}>إغلاق</button>
      </div>
    </div>
  );
}

// ─── نافذة تعديل / إضافة منتج ─────────────────────────────────────────
const NEW_CATS = CATS.filter((c) => !c.catering);

function ProductEditor({ product, onSave, onDelete, onClose }) {
  const isNew = !product.id;
  const [name, setName] = useState(product.name || "");
  const [nameEn, setNameEn] = useState(product.nameEn || "");
  const [cid, setCid] = useState(product.cid || NEW_CATS[0].id);
  const [price, setPrice] = useState(product.price ? String(product.price) : "");
  const [variants, setVariants] = useState((product.variants || []).map((v) => ({ l: v.l, p: String(v.p) })));
  const [available, setAvailable] = useState(product.available !== false);
  const [featured, setFeatured] = useState(!!product.featured);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submit = async () => {
    const p = num(price);
    if (!name.trim()) return setErr("اكتب اسم المنتج");
    if (!(p > 0)) return setErr("اكتب سعراً صحيحاً");
    const vs = variants.filter((v) => v.l.trim() && num(v.p) > 0).map((v) => ({ l: v.l.trim(), p: num(v.p) }));
    setErr("");
    try {
      let img = product.img || "";
      let oldToDelete = "";
      if (file) {
        setBusy("جارٍ تجهيز الصورة...");
        const blob = await compress(file, 900);
        setBusy("جارٍ رفع الصورة...");
        const url = await uploadImage(blob, "products");
        if (isOurImage(img)) oldToDelete = img;
        img = url;
      }
      setBusy("جارٍ الحفظ...");
      await onSave({
        ...product, id: product.id, cid, name: name.trim(), nameEn: nameEn.trim(), price: p,
        variants: vs.length ? vs : null, img, available, featured,
      }, oldToDelete);
    } catch (e) {
      setErr(e.message);
      setBusy("");
    }
  };

  const setVar = (i, k, v) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  return (
    <div className="edit-modal-ov" onClick={() => !busy && onClose()} role="dialog" aria-modal="true">
      <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{isNew ? "➕ منتج جديد" : "✏️ تعديل المنتج"}</h3>

        <div className="form-group">
          <label className="form-label">صورة المنتج</label>
          <div className="upl">
            <Thumb src={preview || product.img} />
            <label className="upl-btn">
              📷 {product.img || file ? "تغيير الصورة" : "اختر صورة"}
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <p style={{ fontSize: 11, color: "var(--t3)", marginTop: 6 }}>تُصغَّر الصورة تلقائياً قبل الرفع - ارفع الصورة كما هي من الموبايل.</p>
        </div>

        <div className="form-group"><label className="form-label">الاسم بالعربي *</label><input className="form-input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="form-group"><label className="form-label">الاسم بالإنجليزي</label><input className="form-input" value={nameEn} onChange={(e) => setNameEn(e.target.value)} style={{ direction: "ltr" }} /></div>
        <div className="form-group">
          <label className="form-label">القسم</label>
          <select className="form-input" value={cid} onChange={(e) => setCid(e.target.value)}>
            <optgroup label="الملحمة">{NEW_CATS.filter((c) => c.type === "butcher").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
            <optgroup label="المطعم">{NEW_CATS.filter((c) => c.type === "restaurant").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
          </select>
        </div>
        <div className="form-group"><label className="form-label">السعر (درهم) *</label><input className="form-input" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="60" /></div>

        <div className="form-group">
          <label className="form-label">أحجام إضافية (اختياري - مثل: نص كيلو / كيلو)</label>
          {variants.map((v, i) => (
            <div key={i} className="vrow-ed">
              <input className="form-input" placeholder="الاسم (نص كيلو)" value={v.l} onChange={(e) => setVar(i, "l", e.target.value)} />
              <input className="form-input" placeholder="السعر" inputMode="decimal" value={v.p} onChange={(e) => setVar(i, "p", e.target.value)} />
              <button onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} aria-label="حذف">×</button>
            </div>
          ))}
          <button className="adm-btn" style={{ marginTop: 4 }} onClick={() => setVariants((vs) => [...vs, { l: "", p: "" }])}>+ إضافة حجم</button>
        </div>

        <label className="chk-row"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} /> متاح للطلب</label>
        <label className="chk-row"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> يظهر في «الأكثر طلباً» بالرئيسية</label>

        {err && <p className="field-err" style={{ marginTop: 6 }}>❌ {err}</p>}
        <button className="btn-save" onClick={submit} disabled={!!busy} style={busy ? { opacity: 0.6 } : undefined}>{busy || "حفظ"}</button>
        <button className="btn-cancel" onClick={onClose} disabled={!!busy}>إلغاء</button>
        {!isNew && <button className="adm-danger" disabled={!!busy} onClick={() => window.confirm(`حذف «${product.name}» نهائياً؟`) && onDelete(product)}>🗑 حذف المنتج</button>}
      </div>
    </div>
  );
}

// ─── اللوحة ──────────────────────────────────────────────────────────
export default function Admin({ products, setProducts, source, setSource, settings, setSettings, toast, onLogout }) {
  const [tab, setTab] = useState("products");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [prog, setProg] = useState(null); // { done, total, failed, running }
  const busyRef = useRef(false);

  const cache = (list) => save("nile_products_v3", list);
  const commit = (list) => { setProducts(list); cache(list); };

  /** أول تعديل: ارفع المنيو الافتراضي كله لقاعدة البيانات (بأمان - لا يكتب فوق بيانات موجودة) */
  const ensureSeeded = async () => {
    if (source !== "default") return;
    const rows = await fetchProducts();
    if (rows.length) {
      commit(rows); setSource("db");
      throw new Error("تم تحديث المنيو من قاعدة البيانات - أعد المحاولة");
    }
    await saveProducts(products);
    setSource("db"); cache(products);
  };

  const saveOne = async (p, oldImg) => {
    await ensureSeeded();
    const isNew = !p.id;
    const prod = isNew ? { ...p, id: "p_" + Date.now().toString(36), sort: Math.max(0, ...products.map((x) => x.sort || 0)) + 1 } : p;
    await saveProducts([prod]);
    commit(isNew ? [...products, prod] : products.map((x) => (x.id === prod.id ? prod : x)));
    if (oldImg && !products.some((x) => x.id !== prod.id && x.img === oldImg)) deleteImage(oldImg);
    setEditing(null);
    toast("✓ تم الحفظ - التغيير ظاهر للزبائن الآن");
  };

  const removeOne = async (p) => {
    try {
      await ensureSeeded();
      await deleteProduct(p.id);
      commit(products.filter((x) => x.id !== p.id));
      if (isOurImage(p.img) && !products.some((x) => x.id !== p.id && x.img === p.img)) deleteImage(p.img);
      setEditing(null);
      toast("✓ تم الحذف");
    } catch (e) { toast(e.message, "err"); }
  };

  const toggle = async (p) => {
    const next = { ...p, available: !p.available };
    try {
      await ensureSeeded();
      await saveProducts([next]);
      commit(products.map((x) => (x.id === p.id ? next : x)));
    } catch (e) { toast(e.message, "err"); }
  };

  // ─── صور الموقع ─────────────────────────────────────────────────────
  const [siteBusy, setSiteBusy] = useState("");
  const changeSite = async (key, file, max) => {
    if (!file) return;
    setSiteBusy(key);
    try {
      const url = await uploadImage(await compress(file, max), "site");
      await saveSetting(key, url);
      const old = settings[key];
      const next = { ...settings, [key]: url };
      setSettings(next); save("nile_settings_v3", next);
      if (isOurImage(old)) deleteImage(old);
      toast("✓ تم تغيير الصورة");
    } catch (e) { toast(e.message, "err"); }
    setSiteBusy("");
  };

  // ─── نقل وتحسين الصور القديمة ──────────────────────────────────────
  const oldImages = useMemo(() => new Set(products.map((p) => p.img).filter((u) => u && !isOurImage(u))), [products]);
  const migrate = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await ensureSeeded();
      const urls = [...oldImages];
      const siteKeys = ["hero", "logo"].filter((k) => settings[k] && !isOurImage(settings[k]));
      const total = urls.length + siteKeys.length;
      let done = 0, failed = 0;
      setProg({ done, total, failed, running: true });
      const map = new Map();
      const tick = () => setProg({ done, total, failed, running: true });

      for (const u of urls) {
        try {
          const r = await fetch(u);
          if (!r.ok) throw new Error("fetch");
          map.set(u, await uploadImage(await compress(await r.blob(), 900), "products"));
        } catch { failed++; }
        done++; tick();
      }
      const changed = products.filter((p) => map.has(p.img)).map((p) => ({ ...p, img: map.get(p.img) }));
      if (changed.length) {
        await saveProducts(changed);
        const byId = new Map(changed.map((p) => [p.id, p]));
        commit(products.map((p) => byId.get(p.id) || p));
      }
      const nextSettings = { ...settings };
      for (const k of siteKeys) {
        try {
          const r = await fetch(settings[k]);
          if (!r.ok) throw new Error("fetch");
          const url = await uploadImage(await compress(await r.blob(), k === "logo" ? 400 : 1200), "site");
          await saveSetting(k, url);
          nextSettings[k] = url;
        } catch { failed++; }
        done++; tick();
      }
      setSettings(nextSettings); save("nile_settings_v3", nextSettings);
      setProg({ done, total, failed, running: false });
      toast(failed ? `تم مع ${failed} صورة لم تُنقل` : "✓ تم نقل وتحسين كل الصور", failed ? "err" : "ok");
    } catch (e) {
      setProg(null);
      toast(e.message, "err");
    }
    busyRef.current = false;
  };

  // ─── العرض ─────────────────────────────────────────────────────────
  const grouped = useMemo(() => {
    const k = norm(q.trim());
    return CATS.map((cat) => ({
      cat,
      items: products.filter((p) => p.cid === cat.id && (!k || norm(p.name).includes(k) || norm(p.nameEn).includes(k))),
    })).filter((g) => g.items.length);
  }, [products, q]);

  const availCount = products.filter((p) => p.available).length;

  return (
    <div>
      <div className="admin-header">
        <div>
          <p className="admin-title">⚙️ لوحة التحكم</p>
          <p className="admin-subtitle">{sessionEmail() || "إدارة المنتجات والأسعار والصور"}</p>
        </div>
        <button className="admin-logout-btn" onClick={onLogout}>خروج 🔓</button>
      </div>

      {!configured && (
        <div className="adm-note err">
          <b>قاعدة البيانات غير مربوطة.</b> التعديلات لن تُحفظ. اتبع خطوات <b>README.md</b> (٥ دقائق) لربط Supabase.
        </div>
      )}
      {configured && source === "default" && (
        <div className="adm-note">أنت تشاهد المنيو الافتراضي. أول تعديل تعمله هيحفظ المنيو كله في قاعدة البيانات تلقائياً.</div>
      )}

      <div className="adm-tabs">
        {[["products", "🍽️ المنتجات"], ["site", "🖼️ صور الموقع"], ["tools", "🛠️ أدوات"]].map(([k, l]) => (
          <button key={k} className={`adm-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "products" && (
        <>
          <div className="admin-stats">
            <div className="astat"><div className="astat-val">{products.length}</div><div className="astat-label">منتج</div></div>
            <div className="astat"><div className="astat-val" style={{ color: "var(--grn)" }}>{availCount}</div><div className="astat-label">متاح</div></div>
            <div className="astat"><div className="astat-val" style={{ color: "var(--red)" }}>{products.length - availCount}</div><div className="astat-label">غير متاح</div></div>
          </div>
          <div className="adm-bar" style={{ paddingTop: 0 }}>
            <input className="form-input" placeholder="ابحث عن منتج..." value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="adm-add" onClick={() => setEditing({})} disabled={!configured}>+ منتج</button>
          </div>

          {grouped.map(({ cat, items }) => (
            <div key={cat.id} className="admin-card">
              <div className="admin-cat-header"><span className="admin-cat-name">{cat.type === "butcher" ? "🥩" : "🍽️"} {cat.name} · {cat.nameEn}</span></div>
              {items.map((p) => (
                <div key={p.id} className="admin-item">
                  <Thumb src={p.img} style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", flexShrink: 0, opacity: p.available ? 1 : 0.45 }} />
                  <div className="admin-item-info">
                    <div className="admin-item-name" style={{ color: p.available ? "var(--t1)" : "var(--t3)" }}>{p.name}</div>
                    <div className="admin-item-price">{fmt(p.price)} درهم{p.variants ? ` · ${p.variants.length + 1} أحجام` : ""}</div>
                  </div>
                  <div className="admin-item-actions">
                    <button className="edit-btn" onClick={() => setEditing(p)} aria-label="تعديل">✏️</button>
                    <button className={`tgl ${p.available ? "on" : ""}`} onClick={() => toggle(p)} role="switch" aria-checked={p.available} aria-label={p.available ? "إخفاء" : "إظهار"}><span className="tglth" /></button>
                  </div>
                </div>
              ))}
            </div>
          ))}
          {!grouped.length && <p style={{ textAlign: "center", color: "var(--t3)", padding: 30 }}>لا توجد نتائج</p>}
        </>
      )}

      {tab === "site" && (
        <>
          {[["hero", "صورة الغلاف (أعلى الصفحة الرئيسية)", 1200, ""], ["logo", "الشعار", 400, "logo"]].map(([key, title, max, cls]) => (
            <div key={key} className={`set-card ${cls}`}>
              <h4>{title}</h4>
              <div className="upl">
                <Thumb src={settings[key] || DEFAULT_SETTINGS[key]} />
                <label className="upl-btn">
                  {siteBusy === key ? "جارٍ الرفع..." : "📷 تغيير الصورة"}
                  <input type="file" accept="image/*" disabled={!!siteBusy || !configured} onChange={(e) => { changeSite(key, e.target.files?.[0], max); e.target.value = ""; }} />
                </label>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === "tools" && (
        <div className="set-card">
          <h4>⚡ تسريع الموقع: نقل وتحسين الصور القديمة</h4>
          <p style={{ fontSize: 12.5, color: "var(--t2)", lineHeight: 1.8 }}>
            الصور الحالية مستضافة على موقع خارجي بحجمها الأصلي (ثقيلة). هذه الأداة تحمّلها وتصغّرها وترفعها لتخزينك الخاص، فيصير تحميل الموقع أسرع بكثير. تُنفَّذ مرة واحدة.
          </p>
          <p style={{ fontSize: 13, fontWeight: 800, marginTop: 8 }}>
            {oldImages.size ? `متبقي ${oldImages.size} صورة قديمة` : "✓ كل الصور محسّنة"}
          </p>
          {prog && (
            <>
              <div className="adm-bar-prog"><i style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 100}%` }} /></div>
              <p style={{ fontSize: 12, color: "var(--t3)", marginTop: 6 }}>{prog.done} / {prog.total}{prog.failed ? ` · فشل ${prog.failed}` : ""}</p>
              {!prog.running && prog.failed > 0 && <p className="field-err" style={{ marginTop: 6 }}>بعض الصور لم يمكن تحميلها (غالباً لم تعد موجودة). غيّرها يدوياً من تعديل المنتج.</p>}
            </>
          )}
          <button className="adm-btn" onClick={migrate} disabled={!configured || prog?.running || (!oldImages.size && !["hero", "logo"].some((k) => settings[k] && !isOurImage(settings[k])))}>
            {prog?.running ? "جارٍ العمل... لا تغلق الصفحة" : "ابدأ التحسين"}
          </button>
        </div>
      )}

      <div style={{ height: 20 }} />
      {editing && <ProductEditor key={editing.id || "new"} product={editing} onSave={saveOne} onDelete={removeOne} onClose={() => setEditing(null)} />}
    </div>
  );
}

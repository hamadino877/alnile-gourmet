import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ADDRESS, CATS, DEFAULT_PRODUCTS, DEFAULT_SETTINGS, DELIVERY_FEE, FREE_DELIVERY_MIN, PHONE_NUMBER, REVIEWS,
  SOCIAL, WA_NUMBER, catType, fmt, getShopStatus, load, norm, save, validatePhone,
} from "./data";
import { configured, fetchProducts, fetchSettings, isLoggedIn, logout } from "./api";

const Admin = lazy(() => import("./Admin.jsx"));
const AdminLogin = lazy(() => import("./Admin.jsx").then((m) => ({ default: m.AdminLogin })));

const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

const waLink = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
const PAGE = 24;

// ─── الأيقونات ────────────────────────────────────────────────────────
const S = ({ size = 22, sw = 1.8, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IconCart = (p) => <S {...p}><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></S>;
const IconHome = (p) => <S {...p}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></S>;
const IconOrders = (p) => <S {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></S>;
const IconMenu = (p) => <S {...p}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" /></S>;
const IconInfo = (p) => <S {...p}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></S>;
const IconSearch = ({ size = 18 }) => <S size={size} sw={2}><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></S>;
const IconPlus = ({ size = 16 }) => <S size={size} sw={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></S>;
const IconMinus = ({ size = 16 }) => <S size={size} sw={2.5}><line x1="5" y1="12" x2="19" y2="12" /></S>;
const IconBack = () => <S sw={2.2}><path d="M19 12H5M12 19l-7-7 7-7" /></S>;
const IconCheck = () => <S size={28} sw={2.5}><polyline points="20 6 9 17 4 12" /></S>;
const IconAdmin = (p) => <S {...p}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></S>;
const IconWa = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.122.554 4.112 1.523 5.837L.057 23.882l6.19-1.443A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.787 9.787 0 01-5.002-1.375l-.36-.213-3.714.865.93-3.617-.234-.373A9.786 9.786 0 012.182 12C2.182 6.565 6.565 2.182 12 2.182S21.818 6.565 21.818 12 17.435 21.818 12 21.818z" />
  </svg>
);
const IconStar = ({ filled, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "#C9A227" : "none"} stroke="#C9A227" strokeWidth="1.5">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const IconFacebook = () => <svg width="22" height="22" viewBox="0 0 24 24"><path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>;
const IconInstagram = () => (
  <svg width="22" height="22" viewBox="0 0 24 24">
    <defs><linearGradient id="ig" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#FED373" /><stop offset="30%" stopColor="#F15245" /><stop offset="60%" stopColor="#D92E7F" /><stop offset="100%" stopColor="#515ECF" /></linearGradient></defs>
    <path fill="url(#ig)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);
const IconTikTok = () => <svg width="22" height="22" viewBox="0 0 24 24"><path fill="currentColor" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" /></svg>;

// ─── مكونات مشتركة ───────────────────────────────────────────────────
const FALLBACK_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%231E1E1E'/%3E%3Ctext x='100' y='120' font-size='56' text-anchor='middle'%3E%F0%9F%8D%96%3C/text%3E%3C/svg%3E";

function Img({ src, alt = "", style, className, eager, onClick }) {
  const [bad, setBad] = useState(null);
  return (
    <img
      src={!src || bad === src ? FALLBACK_IMG : src}
      alt={alt} style={style} className={className} onClick={onClick}
      loading={eager ? "eager" : "lazy"} decoding="async"
      onError={() => setBad(src)}
    />
  );
}

function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const show = useCallback((msg, type = "ok") => {
    clearTimeout(timer.current);
    setToast({ msg, type, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), 2500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [toast, show];
}

// ─── التنقل (hash) - زر الرجوع في الموبايل يشتغل صح ────────────────────
let innerNav = 0;
const parseHash = () => {
  const [page, ...rest] = location.hash.replace(/^#\/?/, "").split("/");
  let arg = rest.join("/");
  try { arg = decodeURIComponent(arg); } catch { /* keep raw */ }
  return { page: page || "home", arg };
};

// ─── مكونات العرض ────────────────────────────────────────────────────
function ReviewCard({ review }) {
  return (
    <div className="review-card">
      <div className="rev-header">
        <div className="rev-avatar">{review.avatar}</div>
        <div><div className="rev-name">{review.name}</div><div className="rev-date">{review.date}</div></div>
        <div className="rev-stars">{[1, 2, 3, 4, 5].map((s) => <IconStar key={s} filled={s <= review.rating} size={13} />)}</div>
      </div>
      <p className="rev-text">{review.text}</p>
    </div>
  );
}

function FoodCard({ item }) {
  const { addToCart, go } = useApp();
  const view = () => go(`item/${item.id}`);
  return (
    <div className="fc">
      <div className="fc-img" onClick={view} style={{ cursor: "pointer" }}>
        <Img src={item.img} alt={item.name} style={{ height: "100%", width: "100%" }} />
        {!item.available && <div className="unavail-badge">غير متاح</div>}
      </div>
      <div className="fc-body">
        <h3 className="fc-name" onClick={view}>{item.name}</h3>
        <p className="fc-en">{item.nameEn}</p>
        <div className="fc-foot">
          <span className="fc-price">{fmt(item.price)} <small>د.إ</small></span>
          <button className="btn-add" disabled={!item.available} onClick={() => addToCart(item)} aria-label={`أضف ${item.name}`}>
            <IconPlus size={13} /> أضف
          </button>
        </div>
      </div>
    </div>
  );
}

function WideCard({ item }) {
  const { addToCart, go } = useApp();
  const view = () => go(`item/${item.id}`);
  return (
    <div className="fc-wide">
      <div className="fc-wide-inner">
        <div className="fc-wide-img" onClick={view} style={{ cursor: "pointer" }}>
          <Img src={item.img} alt={item.name} style={{ height: "100%", width: "100%" }} />
          {!item.available && <div className="unavail-badge">غير متاح</div>}
        </div>
        <div className="fc-wide-body">
          <h3 className="fc-wide-name" onClick={view}>{item.name}</h3>
          <p className="fc-wide-en">{item.nameEn}</p>
          <div className="variants">
            <div className="vrow">
              <span className="vlbl">أساسي</span>
              <button className="vbtn" disabled={!item.available} onClick={() => addToCart(item, -1)}>أضف ({fmt(item.price)} درهم)</button>
            </div>
            {item.variants.map((v, i) => (
              <div key={i} className="vrow">
                <span className="vlbl">{v.l}</span>
                <button className="vbtn" disabled={!item.available} onClick={() => addToCart(item, i)}>أضف ({fmt(v.p)} درهم)</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const Card = ({ item }) => (item.variants ? <WideCard item={item} /> : <FoodCard item={item} />);

function CateringCard() {
  return (
    <div className="catering-card" style={{ gridColumn: "span 2" }}>
      <div className="catering-sparkles"><span>✨</span><span>🍽️</span><span>✨</span></div>
      <h2 className="catering-title">خدمة الكاترنج</h2>
      <p className="catering-sub">Catering Service</p>
      <p className="catering-desc">نقدم خدمات الكاترنج الاحترافية للمناسبات والحفلات والمؤتمرات.<br />أفضل الأطباق المصرية الأصيلة لضيوفك الكرام 🌿</p>
      <div className="catering-features">
        <div className="cf-item">🎂 <span>حفلات الأعراس</span></div>
        <div className="cf-item">🏢 <span>مناسبات الشركات</span></div>
        <div className="cf-item">🎉 <span>الحفلات الخاصة</span></div>
        <div className="cf-item">🍖 <span>تشكيلة لحوم فاخرة</span></div>
      </div>
      <a href={waLink("مرحباً، أريد الاستفسار عن خدمة الكاترنج 🍽️")} target="_blank" rel="noreferrer" className="catering-btn">
        <IconWa size={20} /> احجز الآن عبر واتساب
      </a>
    </div>
  );
}

const TypeTabs = ({ style }) => {
  const { shopType, switchShopType } = useApp();
  return (
    <div className="type-tabs" style={style}>
      {[["butcher", "🥩", "الملحمة"], ["restaurant", "🍽️", "المطعم"]].map(([t, ic, l]) => (
        <button key={t} className={`ttab ${shopType === t ? "on" : ""}`} onClick={() => switchShopType(t)}>
          <span style={{ fontSize: 17 }}>{ic}</span>{l}
        </button>
      ))}
    </div>
  );
};

const PlatformButtons = () => (
  <div className="platforms">
    <p className="plat-title">اطلب عبر تطبيقات التوصيل</p>
    <div className="plat-row">
      <a className="plat-btn talabat" href={SOCIAL.talabat} target="_blank" rel="noreferrer">🛵 طلبات</a>
      <a className="plat-btn deliveroo" href={SOCIAL.deliveroo} target="_blank" rel="noreferrer">🚲 ديليفرو</a>
      <a className="plat-btn noon" href={SOCIAL.noon} target="_blank" rel="noreferrer">🟡 نون فود</a>
    </div>
  </div>
);

// ─── الشاشات ─────────────────────────────────────────────────────────
function HomeScreen() {
  const { products, cats, settings, shopType, activeCat, setActiveCat, go, loading, secretTap } = useApp();
  const [status, setStatus] = useState(getShopStatus);
  useEffect(() => {
    const t = setInterval(() => setStatus(getShopStatus()), 60000);
    return () => clearInterval(t);
  }, []);

  const popular = useMemo(() => {
    const mine = products.filter((p) => catType(p.cid) === shopType && p.available);
    const fav = mine.filter((p) => p.featured);
    return (fav.length ? fav : mine).slice(0, 6);
  }, [products, shopType]);

  return (
    <div>
      <div className="hero">
        <Img src={settings.hero} alt="النيل جورمية" eager style={{ height: "100%", width: "100%" }} />
        <div className="hero-ov" />
        <div className="hero-cnt">
          <div className="logo-ring" onClick={secretTap} style={{ cursor: "default" }}>
            <Img src={settings.logo} alt="شعار النيل جورمية" eager style={{ width: 88, height: 88, objectFit: "contain", borderRadius: "50%" }} />
          </div>
          <h1 className="hero-name">النيل جورمية</h1>
          <p className="hero-sub">هتدوق طعم مصر 🔥</p>
          <div className="hero-pills">
            <span className="hpill">📍 دبي - أرجان</span>
            <span className="hpill">⏱ ٣٠-٤٥ دقيقة</span>
            <span className={`hpill ${status.open ? "hpill-open" : "hpill-closed"}`}>{status.label}</span>
          </div>
        </div>
      </div>

      <div className="srch">
        <div className="srch-box" onClick={() => go("menu/search")}>
          <IconSearch />
          <input placeholder="ابحث عن وجبتك أو قطعتك..." readOnly aria-label="بحث" style={{ cursor: "pointer" }} />
        </div>
      </div>

      <TypeTabs />
      <div className="cscr">
        {cats.map((c) => (
          <button key={c.id} className={`cc ${activeCat === c.id ? "on" : ""}`} onClick={() => { setActiveCat(c.id); go("menu"); }}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="wa-banner" onClick={() => window.open(waLink("مرحباً، أريد الطلب من النيل جورمية 🌿"), "_blank")} role="button" aria-label="اطلب عبر واتساب">
        <IconWa size={26} />
        <div className="wa-txt"><h4>اطلب عبر واتساب</h4><p>تواصل معنا مباشرة الآن</p></div>
        <span style={{ marginRight: "auto", color: "rgba(255,255,255,.6)", fontSize: 20 }}>›</span>
      </div>

      <PlatformButtons />
      <div style={{ padding: "0 15px 14px" }}><CateringCard /></div>

      <div className="sec-hd">
        <h2 className="sec-title">🔥 الأكثر طلباً</h2>
        <button className="see-all" onClick={() => go("menu")}>عرض الكل ›</button>
      </div>
      <div className="grid">
        {loading && !popular.length ? [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />) : popular.map((p) => <Card key={p.id} item={p} />)}
      </div>

      <div className="promo">
        <div><h3>توصيل مجاني</h3><p>على الطلبات فوق {FREE_DELIVERY_MIN} درهم</p></div>
        <span style={{ fontSize: 34 }}>🚀</span>
      </div>

      <div className="sec-hd" style={{ paddingTop: 6 }}>
        <h2 className="sec-title">⭐ آراء العملاء</h2>
        <button className="see-all" onClick={() => go("about")}>عرض الكل ›</button>
      </div>
      {REVIEWS.slice(0, 2).map((r, i) => <ReviewCard key={i} review={r} />)}
      <div style={{ height: 20 }} />
    </div>
  );
}

function MenuScreen({ focusSearch }) {
  const { products, cats, shopType, activeCat, setActiveCat, search, setSearch } = useApp();
  const cat = cats.find((c) => c.id === activeCat);
  const isCatering = Boolean(cat?.catering);

  const items = useMemo(() => {
    const q = norm(search.trim());
    return products.filter((p) => {
      if (catType(p.cid) !== shopType) return false;
      if (activeCat !== "all" && p.cid !== activeCat) return false;
      return !q || norm(p.name).includes(q) || norm(p.nameEn).includes(q);
    });
  }, [products, shopType, activeCat, search]);

  // عرض تدريجي: أسرع بكثير من رسم ١٤٠ كارت مرة واحدة
  const sig = `${shopType}|${activeCat}|${search}`;
  const [lim, setLim] = useState({ sig, n: PAGE });
  const n = lim.sig === sig ? lim.n : PAGE;

  return (
    <div>
      <div className="sth">
        <h1 className="sth-title">القائمة</h1>
        <span style={{ fontSize: 12, color: "var(--g)", fontWeight: 800, background: "var(--sf1)", padding: "4px 10px", borderRadius: 20, border: "1px solid var(--bd)" }}>
          {isCatering ? "كاترنج" : `${items.length} عنصر`}
        </span>
      </div>
      <TypeTabs style={{ paddingTop: 0 }} />
      <div className="cscr">
        <button className={`cc ${activeCat === "all" ? "on" : ""}`} onClick={() => setActiveCat("all")}>الكل</button>
        {cats.map((c) => (
          <button key={c.id} className={`cc ${activeCat === c.id ? "on" : ""} ${c.catering ? "cc-catering" : ""}`} onClick={() => setActiveCat(c.id)}>
            {c.catering ? "🍽️ " : ""}{c.name}
          </button>
        ))}
      </div>

      {!isCatering && (
        <div className="srch" style={{ paddingTop: 0 }}>
          <div className="srch-box">
            <IconSearch />
            <input placeholder="ابحث في القائمة..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus={focusSearch} aria-label="بحث" />
            {search && <button className="srch-clear" onClick={() => setSearch("")} aria-label="مسح">×</button>}
          </div>
        </div>
      )}

      <div className="grid" style={{ paddingBottom: 12 }}>
        {isCatering && <CateringCard />}
        {!isCatering && items.slice(0, n).map((p) => <Card key={p.id} item={p} />)}
        {!isCatering && items.length === 0 && (
          <div style={{ gridColumn: "span 2", textAlign: "center", padding: "40px 0", color: "var(--t3)" }}>
            <div style={{ fontSize: 42, marginBottom: 12 }}>🔍</div>
            <p>لا توجد نتائج مطابقة</p>
          </div>
        )}
      </div>
      {!isCatering && items.length > n && (
        <button className="more-btn" onClick={() => setLim({ sig, n: n + PAGE })}>عرض المزيد ({items.length - n})</button>
      )}
    </div>
  );
}

function DetailScreen({ id }) {
  const { byId, products, addToCart, go, back, loading } = useApp();
  const [qty, setQty] = useState(1);
  const it = byId.get(id);

  if (!it) {
    return (
      <div className="empty-pg">
        <div className="empty-ico">{loading ? "⏳" : "🔍"}</div>
        <h2>{loading ? "جارٍ التحميل..." : "المنتج غير موجود"}</h2>
        <button className="btn-pri" onClick={() => go("menu")}>تصفح القائمة</button>
      </div>
    );
  }
  const cat = CATS.find((c) => c.id === it.cid);
  const similar = products.filter((r) => r.cid === it.cid && r.id !== it.id && r.available).slice(0, 4);

  return (
    <div>
      <div className="det-hero">
        <Img src={it.img} alt={it.name} eager style={{ height: "100%", width: "100%" }} />
        <div className="det-ov" />
        <button className="det-back" onClick={back} aria-label="رجوع"><IconBack /></button>
        {!it.available && <div style={{ position: "absolute", top: 14, left: 14, background: "rgba(239,68,68,.9)", color: "#fff", fontSize: 11, fontWeight: 900, padding: "5px 11px", borderRadius: 9 }}>غير متاح</div>}
      </div>
      <div className="det-cnt">
        <div className="det-top">
          <div><span className="det-cat">{cat?.name || ""}</span><h1 className="det-name">{it.name}</h1></div>
          <div className="det-price">{fmt(it.price)}<small> د.إ</small></div>
        </div>
        <p className="det-en">{it.nameEn}</p>

        {it.variants ? (
          <div className="var-sec">
            <div className="var-hd">اختر الحجم</div>
            <div className="var-row">
              <span className="var-lbl">الأساسي</span><span className="var-price">{fmt(it.price)} درهم</span>
              <button className="var-addbtn" disabled={!it.available} onClick={() => addToCart(it, -1)}>+ أضف</button>
            </div>
            {it.variants.map((v, i) => (
              <div key={i} className="var-row">
                <span className="var-lbl">{v.l}</span><span className="var-price">{fmt(v.p)} درهم</span>
                <button className="var-addbtn" disabled={!it.available} onClick={() => addToCart(it, i)}>+ أضف</button>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="qty-row">
              <span style={{ fontSize: 14.5, fontWeight: 800 }}>الكمية</span>
              <div className="qty-ctrl">
                <button className="qbtn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="تقليل"><IconMinus /></button>
                <span className="qval">{qty}</span>
                <button className="qbtn" onClick={() => setQty((q) => q + 1)} aria-label="زيادة"><IconPlus /></button>
              </div>
            </div>
            <button className="btn-addlg" disabled={!it.available} onClick={() => { addToCart(it, -1, qty); back(); }}>
              <IconCart size={20} />
              {it.available ? `أضف للسلة - ${fmt(it.price * qty)} د.إ` : "غير متاح حالياً"}
            </button>
          </>
        )}

        {similar.length > 0 && (
          <>
            <h3 style={{ fontSize: 15.5, fontWeight: 900, margin: "18px 0 11px" }}>منتجات مشابهة</h3>
            <div className="grid" style={{ padding: 0 }}>{similar.map((r) => <Card key={r.id} item={r} />)}</div>
          </>
        )}
        <div style={{ height: 20 }} />
      </div>
    </div>
  );
}

function CartScreen() {
  const { lines, cartTotal, delivery, updateQty, removeLine, go, openCheckout } = useApp();
  const grand = cartTotal + delivery;
  const blocked = lines.some((l) => !l.p.available);

  if (!lines.length) {
    return (
      <div>
        <div className="sth"><h1 className="sth-title">سلة الطلبات</h1></div>
        <div className="empty-pg">
          <div className="empty-ico">🛒</div><h2>السلة فارغة</h2><p>أضف وجباتك أو قطعتك المفضلة</p>
          <button className="btn-pri" onClick={() => go("menu")}>تصفح القائمة</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="sth">
        <h1 className="sth-title">سلة الطلبات</h1>
        <span style={{ background: "var(--sf1)", border: "1px solid var(--bd)", borderRadius: 20, padding: "4px 10px", fontSize: 12, fontWeight: 800, color: "var(--g)" }}>{lines.length} عنصر</span>
      </div>
      <div className="clist">
        {lines.map((l) => (
          <div key={l.key} className="ci">
            <Img src={l.p.img} alt={l.p.name} style={{ width: 68, height: 68, borderRadius: 11, objectFit: "cover", flexShrink: 0 }} />
            <div className="ci-info">
              <p className="ci-name">{l.p.name}</p>
              {l.v && <p className="ci-sub">{l.v.l}</p>}
              {!l.p.available && <p className="field-err" style={{ margin: 0 }}>غير متاح حالياً - احذفه للمتابعة</p>}
              <p className="ci-p">{fmt(l.price)} د.إ / الوحدة</p>
              <div className="qty-sm">
                <button className="qbsm" onClick={() => updateQty(l.key, -1)} aria-label="تقليل"><IconMinus size={12} /></button>
                <span style={{ fontSize: 13, fontWeight: 900, minWidth: 18, textAlign: "center" }}>{l.qty}</span>
                <button className="qbsm" onClick={() => updateQty(l.key, 1)} aria-label="زيادة"><IconPlus size={12} /></button>
              </div>
            </div>
            <div className="ci-r">
              <button className="rmbtn" onClick={() => removeLine(l.key)} aria-label="إزالة">🗑</button>
              <span className="ci-tot">{fmt(l.price * l.qty)} د.إ</span>
            </div>
          </div>
        ))}
      </div>
      <div className="summary">
        <div className="srow"><span>المجموع</span><span>{fmt(cartTotal)} د.إ</span></div>
        <div className="srow"><span>التوصيل</span><span className={delivery === 0 ? "free" : ""}>{delivery === 0 ? "مجاناً 🎉" : `${fmt(delivery)} د.إ`}</span></div>
        {delivery > 0 && <p className="hint">أضف {fmt(FREE_DELIVERY_MIN - cartTotal)} د.إ للتوصيل المجاني</p>}
        <div className="sdiv" />
        <div className="srow stotal"><span>الإجمالي</span><span>{fmt(grand)} د.إ</span></div>
      </div>
      <div className="chk-bar">
        <button className="btn-chk" disabled={blocked} style={blocked ? { opacity: 0.5 } : undefined} onClick={openCheckout}>🛍 إتمام الطلب - {fmt(grand)} د.إ</button>
      </div>
      <div style={{ height: 20 }} />
    </div>
  );
}

function OrdersScreen() {
  const { orders, go } = useApp();
  if (!orders.length) {
    return (
      <div>
        <div className="sth"><h1 className="sth-title">طلباتي</h1></div>
        <div className="empty-pg">
          <div className="empty-ico">📋</div><h2>لا توجد طلبات</h2><p>ابدأ طلبك الأول الآن</p>
          <button className="btn-pri" onClick={() => go("menu")}>تصفح القائمة</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="sth"><h1 className="sth-title">طلباتي</h1></div>
      <div className="olist">
        {orders.map((o) => {
          const d = new Date(o.date);
          return (
            <div key={o.id} className="ocard" onClick={() => go(`order/${o.id}`)}>
              <div className="ocard-top">
                <div>
                  <p className="oid">{o.id}</p>
                  <p className="odate">{d.toLocaleDateString("ar-AE")} - {d.toLocaleTimeString("ar-AE", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <div className="ostatus" style={{ background: "rgba(34,197,94,.12)", color: "#22C55E" }}>أُرسل عبر واتساب</div>
              </div>
              <div className="thumbrow">
                {o.lines.slice(0, 3).map((c, i) => <Img key={i} src={c.img} alt={c.name} style={{ width: 42, height: 42, borderRadius: 9, objectFit: "cover", border: "2px solid var(--bdl)" }} />)}
                {o.lines.length > 3 && <div className="omoreimg">+{o.lines.length - 3}</div>}
              </div>
              <div className="ofoot"><span>{o.lines.length} عنصر</span><span className="ototl">{fmt(o.total)} د.إ</span><span>›</span></div>
            </div>
          );
        })}
      </div>
      <div style={{ height: 20 }} />
    </div>
  );
}

function OrderScreen({ id }) {
  const { orders, go, back } = useApp();
  const o = orders.find((x) => x.id === id);
  if (!o) {
    return (
      <div className="empty-pg">
        <div className="empty-ico">🔍</div><h2>الطلب غير موجود</h2>
        <button className="btn-pri" onClick={() => go("orders")}>طلباتي</button>
      </div>
    );
  }
  return (
    <div>
      <div className="sth">
        <button style={{ display: "flex", alignItems: "center", color: "var(--t1)" }} onClick={back} aria-label="رجوع"><IconBack /></button>
        <h1 className="sth-title">تفاصيل الطلب</h1>
        <div style={{ width: 28 }} />
      </div>
      <div className="tcard">
        <div className="thd">
          <div>
            <p style={{ fontSize: 13.5, fontWeight: 900 }}>{o.id}</p>
            <p style={{ fontSize: 11.5, color: "var(--t3)", marginTop: 3 }}>{new Date(o.date).toLocaleString("ar-AE")}</p>
          </div>
          <p style={{ fontSize: 17.5, fontWeight: 900, color: "var(--g)" }}>{fmt(o.total)} د.إ</p>
        </div>
        <div className="taddr">📍 <span>{o.addr}</span></div>
        <div className="titems">
          {o.lines.map((c, i) => (
            <div key={i} className="titem">
              <Img src={c.img} alt={c.name} style={{ width: 38, height: 38, borderRadius: 7, objectFit: "cover" }} />
              <span>{c.name}{c.label ? ` (${c.label})` : ""}</span>
              <span style={{ marginRight: "auto", color: "var(--t3)" }}>×{c.qty}</span>
            </div>
          ))}
        </div>
        <a href={waLink(`مرحباً، بخصوص طلبي رقم ${o.id}`)} target="_blank" rel="noreferrer" className="btn-call" style={{ background: "var(--wa)", color: "#fff" }}>تابع الطلب على واتساب</a>
        <a href={`tel:+${WA_NUMBER}`} className="btn-call">📞 اتصل بالمطعم</a>
      </div>
      <div style={{ height: 20 }} />
    </div>
  );
}

function AboutScreen() {
  const { isAdmin, go, openLogin, toast } = useApp();
  const [form, setForm] = useState(false);
  const [rv, setRv] = useState({ name: "", text: "", rating: 5 });

  const sendReview = () => {
    if (!rv.name.trim() || !rv.text.trim()) { toast("أكمل البيانات", "err"); return; }
    window.open(waLink(`⭐ تقييم جديد (${rv.rating}/5)\nالاسم: ${rv.name.trim()}\n${rv.text.trim()}`), "_blank");
    setRv({ name: "", text: "", rating: 5 });
    setForm(false);
  };

  return (
    <div>
      <div className="sth"><h1 className="sth-title">عن المطعم</h1></div>
      <div className="info-section">
        <div className="info-row"><div className="info-ico">📍</div><div className="info-text"><div className="info-label">العنوان</div><div className="info-val" style={{ fontSize: 12 }}>{ADDRESS}</div></div></div>
        <a className="info-row clickable" href={`tel:+${WA_NUMBER}`} style={{ color: "inherit" }}>
          <div className="info-ico">📞</div><div className="info-text"><div className="info-label">اتصل بنا</div><div className="info-val">{PHONE_NUMBER}</div></div><span style={{ color: "var(--g)" }}>›</span>
        </a>
        <a className="info-row clickable" href={waLink("مرحباً أريد الاستفسار")} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
          <div className="info-ico"><IconWa size={20} /></div><div className="info-text"><div className="info-label">واتساب</div><div className="info-val">{PHONE_NUMBER}</div></div><span style={{ color: "var(--wa)" }}>›</span>
        </a>
        <div className="info-row"><div className="info-ico">🕐</div><div className="info-text"><div className="info-label">ساعات العمل</div><div className="info-val">يومياً ١١ ص - ١١ م</div></div></div>
      </div>

      <div className="info-section" style={{ margin: "10px 15px 14px" }}>
        <div style={{ padding: "12px 15px 8px", borderBottom: "1px solid var(--bdl)" }}><p style={{ fontSize: 13, fontWeight: 800, color: "var(--t2)" }}>تابعنا على السوشيال ميديا</p></div>
        <div className="social-row">
          <a className="soc-btn" href={SOCIAL.facebook} target="_blank" rel="noreferrer"><IconFacebook />فيسبوك</a>
          <a className="soc-btn" href={SOCIAL.instagram} target="_blank" rel="noreferrer"><IconInstagram />انستاجرام</a>
          <a className="soc-btn" href={SOCIAL.tiktok} target="_blank" rel="noreferrer"><IconTikTok />تيك توك</a>
        </div>
      </div>

      <PlatformButtons />

      <div className="sec-hd">
        <h2 className="sec-title">⭐ آراء العملاء</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {[1, 2, 3, 4, 5].map((s) => <IconStar key={s} filled size={13} />)}
          <span style={{ fontSize: 12, fontWeight: 800, color: "var(--g)", marginRight: 4 }}>4.9</span>
        </div>
      </div>
      {REVIEWS.map((r, i) => <ReviewCard key={i} review={r} />)}

      {!form ? (
        <button className="add-review-btn" onClick={() => setForm(true)}>+ شاركنا رأيك</button>
      ) : (
        <div className="review-form">
          <p style={{ fontSize: 14, fontWeight: 900, marginBottom: 12 }}>شاركنا رأيك 🌟</p>
          <div className="star-select">
            {[1, 2, 3, 4, 5].map((s) => <button key={s} className="star-btn" onClick={() => setRv((r) => ({ ...r, rating: s }))}>{s <= rv.rating ? "⭐" : "☆"}</button>)}
          </div>
          <input className="form-input" placeholder="اسمك" value={rv.name} onChange={(e) => setRv((r) => ({ ...r, name: e.target.value }))} style={{ marginBottom: 10 }} />
          <textarea className="form-input" style={{ resize: "none", height: 80, marginBottom: 12 }} placeholder="شاركنا تجربتك..." value={rv.text} onChange={(e) => setRv((r) => ({ ...r, text: e.target.value }))} />
          <button className="btn-save" onClick={sendReview}>إرسال عبر واتساب</button>
          <button className="btn-cancel" onClick={() => setForm(false)}>إلغاء</button>
        </div>
      )}

      <button className="admin-access-btn" onClick={() => (isAdmin ? go("admin") : openLogin())} style={isAdmin ? { borderColor: "rgba(201,162,39,.4)", color: "var(--g)" } : undefined}>
        <span style={{ fontSize: 18 }}>⚙️</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 900, color: isAdmin ? "var(--g)" : "var(--t2)" }}>{isAdmin ? "فتح لوحة التحكم" : "لوحة تحكم المطعم"}</div>
          {!isAdmin && <div style={{ fontSize: 11, color: "var(--t3)", marginTop: 2 }}>للمسؤولين فقط</div>}
        </div>
        <span style={{ marginRight: "auto", color: "var(--t3)" }}>›</span>
      </button>
      <div style={{ height: 20 }} />
    </div>
  );
}

function SuccessScreen() {
  const { go } = useApp();
  return (
    <div className="succ-pg">
      <div className="succ-ring"><IconCheck /></div>
      <h2>تم تجهيز طلبك! 🎉</h2>
      <p>أكمل إرسال الرسالة في واتساب ليصلنا طلبك ونتواصل معك فوراً</p>
      <button className="btn-pri" onClick={() => go("orders")}>عرض طلباتي</button>
      <button onClick={() => go("home")} style={{ color: "var(--g)", fontWeight: 800, fontSize: 14, marginTop: 4 }}>العودة للرئيسية</button>
    </div>
  );
}

function CheckoutSheet() {
  const { cartTotal, delivery, closeCheckout, confirmOrder, toast } = useApp();
  const saved = useMemo(() => load("nile_customer", {}), []);
  const [name, setName] = useState(saved.name || "");
  const [phone, setPhone] = useState(saved.phone || "");
  const [addr, setAddr] = useState(saved.addr || "");
  const phoneErr = phone && !validatePhone(phone) ? "رقم الهاتف غير صحيح (مثال: 0501234567)" : "";
  const grand = cartTotal + delivery;

  const submit = () => {
    if (!addr.trim()) { toast("أدخل عنوان التوصيل", "err"); return; }
    if (phoneErr) { toast("رقم الهاتف غير صحيح", "err"); return; }
    save("nile_customer", { name, phone, addr });
    confirmOrder({ name: name.trim(), phone: phone.trim(), addr: addr.trim() });
  };

  return (
    <div className="shov" onClick={closeCheckout} role="dialog" aria-modal="true">
      <div className="sh" onClick={(e) => e.stopPropagation()}>
        <div className="shndl" />
        <h3 className="shtitle">تفاصيل الطلب</h3>
        <p className="flbl">👤 اسمك</p>
        <input className="finp" value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك الكريم..." autoComplete="name" />
        <p className="flbl">📱 رقم الموبايل</p>
        <input className={`finp ${phoneErr ? "finp-err" : ""}`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0501234567" type="tel" autoComplete="tel" inputMode="tel" />
        {phoneErr && <p className="field-err">{phoneErr}</p>}
        <p className="flbl">📍 عنوان التوصيل <span style={{ color: "var(--red)" }}>*</span></p>
        <textarea className="fta" rows={3} value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="المنطقة، الشارع، رقم المبنى..." />
        <div className="chk-sm">
          <div className="srow"><span>المجموع</span><span>{fmt(cartTotal)} د.إ</span></div>
          <div className="srow"><span>التوصيل</span><span className={delivery === 0 ? "free" : ""}>{delivery === 0 ? "مجاناً 🎉" : `${fmt(delivery)} د.إ`}</span></div>
          <div className="sdiv" />
          <div className="srow stotal"><span>الإجمالي</span><span>{fmt(grand)} د.إ</span></div>
        </div>
        <button className="btn-chk" style={{ marginTop: 14 }} onClick={submit}><IconWa size={18} /> إرسال الطلب على واتساب</button>
      </div>
    </div>
  );
}

// ─── التطبيق ─────────────────────────────────────────────────────────
export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [shopType, setShopType] = useState("restaurant");
  const [activeCat, setActiveCat] = useState("all");
  const [search, setSearch] = useState("");

  const [products, setProducts] = useState(() => load("nile_products_v3", null) || DEFAULT_PRODUCTS);
  const [source, setSource] = useState(() => (load("nile_products_v3", null) ? "db" : "default"));
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load("nile_settings_v3", {}) }));
  const [loading, setLoading] = useState(configured);

  const [cart, setCart] = useState(() => load("nile_cart_v3", []));
  const [orders, setOrders] = useState(() => load("nile_orders_v3", []));
  const [checkout, setCheckout] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(isLoggedIn);
  const [toastMsg, toast] = useToast();
  const taps = useRef({ n: 0, t: null });

  // التنقل
  useEffect(() => {
    const onHash = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = useCallback((path) => {
    if (location.hash.replace(/^#\/?/, "") === path) { window.scrollTo(0, 0); return; }
    innerNav++; location.hash = path;
  }, []);
  const back = useCallback(() => {
    if (innerNav > 0) { innerNav--; history.back(); } else { location.hash = "menu"; }
  }, []);

  // تحميل المنتجات والإعدادات من قاعدة البيانات (الكاش يظهر فوراً)
  useEffect(() => {
    if (!configured) return;
    let dead = false;
    Promise.allSettled([fetchProducts(), fetchSettings()]).then(([p, s]) => {
      if (dead) return;
      if (p.status === "fulfilled" && p.value.length) {
        setProducts(p.value); setSource("db"); save("nile_products_v3", p.value);
      }
      if (s.status === "fulfilled") {
        const clean = Object.fromEntries(Object.entries(s.value).filter(([, v]) => v));
        setSettings((cur) => ({ ...cur, ...clean })); save("nile_settings_v3", clean);
      }
      setLoading(false);
    });
    return () => { dead = true; };
  }, []);

  useEffect(() => { save("nile_cart_v3", cart); }, [cart]);
  useEffect(() => { save("nile_orders_v3", orders); }, [orders]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cats = useMemo(() => CATS.filter((c) => c.type === shopType), [shopType]);

  // سطور السلة تُحسب من المنتجات الحالية (أسعار وتوفر محدّثة دائماً)
  const lines = useMemo(() => cart.map((c) => {
    const p = byId.get(c.id);
    if (!p) return null;
    const v = c.vi >= 0 ? p.variants?.[c.vi] : null;
    if (c.vi >= 0 && !v) return null;
    return { key: `${c.id}|${c.vi}`, p, v, qty: c.qty, price: v ? v.p : p.price };
  }).filter(Boolean), [cart, byId]);

  const cartTotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const cartCount = lines.reduce((s, l) => s + l.qty, 0);
  const delivery = lines.length && cartTotal < FREE_DELIVERY_MIN ? DELIVERY_FEE : 0;

  const addToCart = useCallback((p, vi = -1, qty = 1) => {
    if (!p.available) { toast("هذا الصنف غير متاح حالياً", "err"); return; }
    setCart((prev) => {
      const ex = prev.find((c) => c.id === p.id && c.vi === vi);
      return ex ? prev.map((c) => (c === ex ? { ...c, qty: c.qty + qty } : c)) : [...prev, { id: p.id, vi, qty }];
    });
    toast("✓ أضيف للسلة");
  }, [toast]);

  const keyOf = (c) => `${c.id}|${c.vi}`;
  const updateQty = useCallback((key, d) => setCart((prev) => prev.map((c) => (keyOf(c) === key ? { ...c, qty: c.qty + d } : c)).filter((c) => c.qty > 0)), []);
  const removeLine = useCallback((key) => setCart((prev) => prev.filter((c) => keyOf(c) !== key)), []);

  const confirmOrder = useCallback(({ name, phone, addr }) => {
    const grand = cartTotal + delivery;
    const id = "ORD-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    let msg = `🌿 *طلب جديد - النيل جورمية*\n━━━━━━━━━━━━━━━━━\n🔢 رقم الطلب: *${id}*\n\n`;
    msg += `👤 الاسم: *${name || "عميل"}*\n`;
    if (phone) msg += `📱 الموبايل: *${phone}*\n`;
    msg += `📍 العنوان: *${addr}*\n\n📋 *تفاصيل الطلب:*\n━━━━━━━━━━━━━━━━━\n`;
    lines.forEach((l) => { msg += `• ${l.p.name}${l.v ? ` (${l.v.l})` : ""} × ${l.qty} = *${fmt(l.price * l.qty)} د.إ*\n`; });
    msg += `━━━━━━━━━━━━━━━━━\n💰 المجموع: *${fmt(cartTotal)} د.إ*\n🚚 التوصيل: *${delivery === 0 ? "مجاني 🎉" : fmt(delivery) + " د.إ"}*\n✅ الإجمالي: *${fmt(grand)} د.إ*\n`;
    msg += `━━━━━━━━━━━━━━━━━\n⏰ وقت الطلب: ${new Date().toLocaleString("ar-AE")}\n`;

    const snapshot = lines.map((l) => ({ name: l.p.name, label: l.v?.l || "", img: l.p.img, qty: l.qty, price: l.price }));
    setOrders((prev) => [{ id, lines: snapshot, total: grand, date: new Date().toISOString(), addr }, ...prev].slice(0, 30));
    setCart([]); setCheckout(false);
    const url = waLink(msg);
    if (!window.open(url, "_blank")) location.href = url;
    go("success");
  }, [lines, cartTotal, delivery, go]);

  const switchShopType = useCallback((t) => { setShopType(t); setActiveCat("all"); setSearch(""); }, []);

  // ٥ ضغطات على الشعار تفتح تسجيل دخول الأدمن
  const secretTap = useCallback(() => {
    const t = taps.current;
    t.n++;
    clearTimeout(t.t);
    if (t.n >= 5) { t.n = 0; if (!isAdmin) setLoginOpen(true); else go("admin"); }
    t.t = setTimeout(() => { t.n = 0; }, 2000);
  }, [isAdmin, go]);

  const doLogout = () => { logout(); setIsAdmin(false); go("home"); };

  const { page, arg } = route;
  const navId = { home: "home", menu: "menu", item: "menu", cart: "cart", orders: "orders", order: "orders", success: "orders", about: "about", admin: "admin" }[page] || "home";
  const nav = [
    { id: "home", label: "الرئيسية", Icon: IconHome },
    { id: "menu", label: "القائمة", Icon: IconMenu },
    { id: "cart", label: "السلة", Icon: IconCart, badge: cartCount },
    { id: "orders", label: "طلباتي", Icon: IconOrders },
    { id: "about", label: "معلومات", Icon: IconInfo },
    ...(isAdmin ? [{ id: "admin", label: "إدارة", Icon: IconAdmin }] : []),
  ];

  const ctx = {
    products, byId, cats, settings, shopType, switchShopType, activeCat, setActiveCat, search, setSearch,
    go, back, toast, loading, lines, cartTotal, cartCount, delivery, addToCart, updateQty, removeLine,
    orders, isAdmin, secretTap, openLogin: () => setLoginOpen(true),
    openCheckout: () => setCheckout(true), closeCheckout: () => setCheckout(false), confirmOrder,
  };

  let screen;
  switch (page) {
    case "menu": screen = <MenuScreen focusSearch={arg === "search"} />; break;
    case "item": screen = <DetailScreen key={arg} id={arg} />; break;
    case "cart": screen = <CartScreen />; break;
    case "orders": screen = <OrdersScreen />; break;
    case "order": screen = <OrderScreen id={arg} />; break;
    case "about": screen = <AboutScreen />; break;
    case "success": screen = <SuccessScreen />; break;
    case "admin":
      screen = isAdmin ? (
        <Suspense fallback={<div className="empty-pg"><div className="empty-ico">⏳</div></div>}>
          <Admin products={products} setProducts={setProducts} source={source} setSource={setSource}
            settings={settings} setSettings={setSettings} toast={toast} onLogout={doLogout} />
        </Suspense>
      ) : (
        <div className="empty-pg">
          <div className="empty-ico">🔐</div><h2>لوحة التحكم للمسؤولين فقط</h2>
          <button className="btn-pri" onClick={() => setLoginOpen(true)}>تسجيل الدخول</button>
        </div>
      );
      break;
    default: screen = <HomeScreen />;
  }

  return (
    <Ctx.Provider value={ctx}>
      <div className="shell" dir="rtl">
        <header className="desktop-header">
          <div className="dh-brand" onClick={() => go("home")}>
            <div className="dh-logo"><Img src={settings.logo} alt="النيل جورمية" eager style={{ width: 44, height: 44, objectFit: "contain", borderRadius: "50%" }} /></div>
            <span className="dh-title">النيل جورمية</span>
          </div>
          <nav className="dh-nav" aria-label="التنقل المكتبي">
            {nav.map(({ id, label, Icon, badge }) => (
              <button key={id} className={`dh-item ${navId === id ? "on" : ""}`} onClick={() => go(id)}>
                <Icon size={18} /><span>{label}</span>
                {badge > 0 && <span className="dh-badge">{badge}</span>}
              </button>
            ))}
          </nav>
        </header>

        <div className="scr" key={`${page}/${arg}`}>{screen}</div>

        <nav className="bnav" aria-label="التنقل الرئيسي">
          {nav.map(({ id, label, Icon, badge }) => (
            <button key={id} className={`nb ${navId === id ? "on" : ""}`} onClick={() => go(id)} aria-label={label} aria-current={navId === id ? "page" : undefined}>
              <Icon size={20} />
              {badge > 0 && <span className="nbdg">{badge > 99 ? "99+" : badge}</span>}
              <span className="nl">{label}</span>
            </button>
          ))}
        </nav>

        {checkout && <CheckoutSheet />}
        {loginOpen && (
          <Suspense fallback={null}>
            <AdminLogin onSuccess={() => { setIsAdmin(true); setLoginOpen(false); go("admin"); }} onClose={() => setLoginOpen(false)} />
          </Suspense>
        )}
        {toastMsg && <div key={toastMsg.key} className={`toast ${toastMsg.type}`} role="alert" aria-live="polite">{toastMsg.msg}</div>}
      </div>
    </Ctx.Provider>
  );
}

'use client';

import { useEffect, useState, useMemo } from 'react';
import clsx from 'clsx';
import { isWithinSchedule, formatTime12Hour } from '@/lib/schedule';
import { Theme2TurntableMenu } from '@/components/Theme2TurntableMenu';
import { getThemePalette } from '@/lib/themeColors';
import {
  Search,
  MapPin,
  ArrowLeft,
  Plus,
  Minus,
  ShoppingBag,
  X,
  MessageCircle,
  UtensilsCrossed,
  ChevronRight,
  Trash2,
  Phone,
  Clock,
  ExternalLink,
  Flame,
  AlertTriangle,
  Star,
  Tag,
  Sparkles,
} from 'lucide-react';

interface PublicOffer {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  code?: string;
  discountType?: 'none' | 'percent' | 'flat';
  discountValue?: number;
  minOrderAmount?: number;
  firstOrderOnly?: boolean;
  repeatWithinDays?: number;
  active?: boolean;
}

interface AppliedCoupon {
  code: string;
  title: string;
  discountType: 'none' | 'percent' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  discount: number;
}

interface PublicStore {
  name: string;
  logo: string;
  address: string;
  phone: string;
  whatsappLink: string;
  googleReviewLink?: string;
  googleRating?: string;
  googleReviewCount?: string;
  openingHours?: string;
  storeStatus?: string;
  storeStatusNote?: string;
  autoScheduleEnabled?: boolean;
  openTime?: string;
  closeTime?: string;
  availableOnZomato?: boolean;
  zomatoLink?: string;
  availableOnSwiggy?: boolean;
  swiggyLink?: string;
  availableOnOwnlly?: boolean;
  ownllyLink?: string;
  availableOnPluxee?: boolean;
  taxRate: number;
  currency: string;
  menuTheme?: 'theme1' | 'theme2';
  menuColorScheme?: string;
  offers?: PublicOffer[];
}

interface PublicCategory {
  name: string;
  count: number;
  image: string;
}

interface PublicDish {
  id: string;
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
}

type CartItem = { dish: PublicDish; quantity: number };

const STORE_STATUS_BANNERS: Record<
  string,
  { title: string; subtitle: string; bg: string; badge: string }
> = {
  closed_today: {
    title: 'Closed Today',
    subtitle: 'We are closed for the rest of the day. You can still browse our menu!',
    bg: 'bg-rose-600 text-white',
    badge: 'CLOSED TODAY',
  },
  temp_closed: {
    title: 'Temporarily Closed',
    subtitle: 'We are temporarily not accepting orders right now. Please check back soon.',
    bg: 'bg-rose-600 text-white',
    badge: 'TEMPORARILY CLOSED',
  },
  staff_issue: {
    title: 'Temporarily Unavailable (Staff Shortage)',
    subtitle: 'Sorry for the inconvenience! Online orders are paused due to a staff issue.',
    bg: 'bg-amber-600 text-white',
    badge: 'PAUSED',
  },
  high_demand: {
    title: 'Not Accepting Orders — Kitchen Busy',
    subtitle: 'High demand right now! We will resume taking orders shortly.',
    bg: 'bg-amber-600 text-white',
    badge: 'HIGH DEMAND',
  },
  holiday: {
    title: 'Closed for Holiday',
    subtitle: 'We are closed today for a holiday. See you soon!',
    bg: 'bg-rose-600 text-white',
    badge: 'HOLIDAY',
  },
};

function ZomatoLogo() {
  return (
    <img
      src="/logos/zomato.svg"
      alt="Zomato"
      className="h-4 w-auto object-contain block"
    />
  );
}

const HERO_TAGLINES = [
  { prefix: 'Oh so', word: 'Juicy!', color: 'text-amber-300' },
  { prefix: 'Oh so', word: 'Spicy!', color: 'text-rose-300' },
  { prefix: 'Oh so', word: 'Crispy!', color: 'text-yellow-300' },
  { prefix: 'Oh so', word: 'Tasty!', color: 'text-lime-300' },
];

const FLOATING_FOODS = [
  { emoji: '🍔', pos: 'top-4 left-[6%]', size: 'text-3xl sm:text-5xl', anim: 'animate-float-slow', blur: 'blur-[0.5px]' },
  { emoji: '🍟', pos: 'bottom-6 left-[12%]', size: 'text-2xl sm:text-4xl', anim: 'animate-float-reverse', blur: '' },
  { emoji: '🌶️', pos: 'top-1/2 left-[3%]', size: 'text-2xl sm:text-3xl', anim: 'animate-float-slow', blur: 'blur-[1px]' },
  { emoji: '🍕', pos: 'top-5 right-[7%]', size: 'text-3xl sm:text-5xl', anim: 'animate-float-reverse', blur: 'blur-[0.5px]' },
  { emoji: '🥟', pos: 'bottom-7 right-[11%]', size: 'text-2xl sm:text-4xl', anim: 'animate-float-slow', blur: '' },
  { emoji: '🍜', pos: 'top-1/2 right-[3%]', size: 'text-2xl sm:text-4xl', anim: 'animate-float-reverse', blur: 'blur-[1px]' },
  { emoji: '🍅', pos: 'top-2 left-[26%] hidden md:block', size: 'text-2xl', anim: 'animate-float-reverse', blur: 'blur-[1px] opacity-80' },
  { emoji: '🍗', pos: 'top-3 right-[25%] hidden md:block', size: 'text-3xl', anim: 'animate-float-slow', blur: 'opacity-90' },
];

const CATEGORY_CARD_TINTS = [
  'bg-gradient-to-br from-amber-50 to-orange-100/70 border-amber-200/80',
  'bg-gradient-to-br from-emerald-50 to-teal-100/70 border-teal-200/80',
  'bg-gradient-to-br from-rose-50 to-pink-100/70 border-rose-200/80',
  'bg-gradient-to-br from-indigo-50 to-violet-100/70 border-indigo-200/80',
  'bg-gradient-to-br from-lime-50 to-emerald-100/70 border-lime-200/80',
  'bg-gradient-to-br from-yellow-50 to-amber-100/70 border-yellow-200/80',
];

function getFoodEmoji(name: string, category = ''): string {
  const s = `${name} ${category}`.toLowerCase();
  if (s.includes('momo') || s.includes('dumpling')) return '🥟';
  if (s.includes('burger')) return '🍔';
  if (s.includes('sandwich')) return '🥪';
  if (s.includes('pizza')) return '🍕';
  if (s.includes('noodle') || s.includes('chow') || s.includes('maggi') || s.includes('pasta')) return '🍜';
  if (s.includes('rice') || s.includes('biryani')) return '🍛';
  if (s.includes('chicken') || s.includes('pakoda') || s.includes('wing') || s.includes('lollipop')) return '🍗';
  if (s.includes('tea') || s.includes('chai') || s.includes('coffee')) return '☕';
  if (s.includes('shake') || s.includes('mojito') || s.includes('drink') || s.includes('beverage') || s.includes('cola')) return '🥤';
  if (s.includes('fries') || s.includes('potato')) return '🍟';
  if (s.includes('dessert') || s.includes('cake') || s.includes('sweet') || s.includes('brownie')) return '🍰';
  if (s.includes('soup')) return '🍲';
  if (s.includes('roti') || s.includes('paratha') || s.includes('roll')) return '🌯';
  return '🍽️';
}

function buildWhatsAppUrl(whatsappLink: string, fallbackPhone: string, message: string): string | null {
  const raw = (whatsappLink || '').trim() || (fallbackPhone || '').trim();
  if (!raw) return null;

  const encoded = encodeURIComponent(message);

  if (/^https?:\/\//i.test(raw)) {
    const separator = raw.includes('?') ? '&' : '?';
    return `${raw}${separator}text=${encoded}`;
  }

  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return `https://wa.me/${digits}?text=${encoded}`;
}

export default function PublicMenuPage() {
  const [store, setStore] = useState<PublicStore | null>(null);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [dishes, setDishes] = useState<PublicDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [taglineIdx, setTaglineIdx] = useState(0);
  const [clockTick, setClockTick] = useState(0);

  // Customer order details for WhatsApp message
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'Take Away' | 'Delivery' | 'Dine In'>('Take Away');
  const [customerNote, setCustomerNote] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTaglineIdx((prev) => (prev + 1) % HERO_TAGLINES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  // Re-evaluate automatic open/close schedule every 30 seconds
  useEffect(() => {
    const scheduleTimer = setInterval(() => {
      setClockTick((t) => t + 1);
    }, 30000);
    return () => clearInterval(scheduleTimer);
  }, []);

  useEffect(() => {
    // Track external site visit once per browser session per day in MongoDB analytics (skip local dev)
    try {
      const h = window.location.hostname;
      if (
        h === 'localhost' ||
        h === '127.0.0.1' ||
        h === '::1' ||
        h.startsWith('192.168.') ||
        h.startsWith('10.')
      ) {
        return;
      }
      let vid = localStorage.getItem('cb_visitor_id');
      if (!vid) {
        vid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem('cb_visitor_id', vid);
      }
      const d = new Date();
      const todayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const sessionFlag = `cb_visit_${todayKey}`;
      if (!sessionStorage.getItem(sessionFlag)) {
        sessionStorage.setItem(sessionFlag, '1');
        fetch('/api/public/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ type: 'visit', visitorId: vid, date: todayKey, path: '/' }),
        }).catch(() => {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    const MENU_CACHE_KEY = 'chinebadam_public_menu_cache_v1';
    let hasCached = false;

    // 1. Instant paint from localStorage cache (0ms load on repeat visits)
    try {
      const cachedRaw = localStorage.getItem(MENU_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.store && Array.isArray(cached.dishes)) {
          setStore(cached.store);
          setCategories(cached.categories || []);
          setDishes(cached.dishes || []);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {}

    // 2. Background refresh from CDN/DB to keep prices, status & offers fresh
    fetch('/api/public/menu')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load menu');
        return res.json();
      })
      .then((data) => {
        setStore(data.store);
        setCategories(data.categories || []);
        setDishes(data.dishes || []);
        try {
          localStorage.setItem(
            MENU_CACHE_KEY,
            JSON.stringify({
              store: data.store,
              categories: data.categories || [],
              dishes: data.dishes || [],
              cachedAt: Date.now(),
            })
          );
        } catch {}
      })
      .catch((err) => {
        if (!hasCached) {
          setError(err instanceof Error ? err.message : 'Unable to load menu right now.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const isSearching = search.trim().length > 0;
  const showingDishes = selectedCategory !== null || isSearching;

  const visibleDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      const matchSearch =
        !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.category || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q);
      const matchCat =
        isSearching || selectedCategory === 'All' || !selectedCategory
          ? true
          : d.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [dishes, search, isSearching, selectedCategory]);

  function addItem(dish: PublicDish) {
    setCart((prev) => {
      const existing = prev.find((c) => c.dish.id === dish.id);
      if (existing) {
        return prev.map((c) => (c.dish.id === dish.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { dish, quantity: 1 }];
    });
  }

  function updateQty(dishId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.dish.id === dishId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function getQty(dishId: string) {
    return cart.find((c) => c.dish.id === dishId)?.quantity ?? 0;
  }

  const totalItems = cart.reduce((s, c) => s + c.quantity, 0);
  const subtotal = cart.reduce((s, c) => s + Number(c.dish.price || 0) * c.quantity, 0);

  // Live discount calculation based on appliedCoupon and current subtotal
  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    if (appliedCoupon.minOrderAmount > 0 && subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percent' && appliedCoupon.discountValue > 0) {
      return Math.min(subtotal, parseFloat(((subtotal * appliedCoupon.discountValue) / 100).toFixed(2)));
    }
    if (appliedCoupon.discountType === 'flat' && appliedCoupon.discountValue > 0) {
      return Math.min(subtotal, parseFloat(appliedCoupon.discountValue.toFixed(2)));
    }
    return Math.min(subtotal, appliedCoupon.discount || 0);
  }, [appliedCoupon, subtotal]);

  const finalTotal = Math.max(0, parseFloat((subtotal - couponDiscount).toFixed(2)));

  // Auto-clear coupon if cart becomes empty or drops below minimum order
  useEffect(() => {
    if (!appliedCoupon) return;
    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setCouponError('');
    } else if (appliedCoupon.minOrderAmount > 0 && subtotal < appliedCoupon.minOrderAmount) {
      setCouponError(
        `Add ₹${(appliedCoupon.minOrderAmount - subtotal).toFixed(0)} more to keep ${appliedCoupon.code} active.`
      );
      setAppliedCoupon(null);
    }
  }, [subtotal, appliedCoupon]);

  async function handleApplyCoupon(codeOverride?: string) {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    setCouponError('');
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    if (subtotal <= 0) {
      setCouponError('Add items to your order first.');
      return;
    }

    setValidatingCoupon(true);
    try {
      const res = await fetch('/api/public/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          subtotal,
          phone: customerPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.error || 'Invalid coupon code.');
        return;
      }
      setAppliedCoupon({
        code: data.code,
        title: data.title,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount || 0,
        discount: data.discount,
      });
      setCouponInput(data.code);
      setCouponError('');
    } catch {
      setCouponError('Unable to validate coupon right now.');
    } finally {
      setValidatingCoupon(false);
    }
  }

  function handleSendWhatsApp() {
    if (cart.length === 0 || !store) return;

    const lines: string[] = [
      `*New Order — ${store.name}*`,
      `Order Type: ${orderType}`,
    ];
    if (customerName.trim()) {
      lines.push(`Customer: ${customerName.trim()}`);
    }
    if (customerPhone.trim()) {
      lines.push(`Phone: ${customerPhone.trim()}`);
    }
    lines.push('');
    lines.push('*Items:*');
    cart.forEach((c, idx) => {
      const lineTotal = (Number(c.dish.price || 0) * c.quantity).toFixed(0);
      lines.push(`${idx + 1}. ${c.quantity}x ${c.dish.name} — ₹${lineTotal}`);
    });
    lines.push('');
    if (appliedCoupon && couponDiscount > 0) {
      lines.push(`Item Total: ₹${subtotal.toFixed(0)}`);
      lines.push(`Coupon (${appliedCoupon.code}): -₹${couponDiscount.toFixed(0)}`);
      lines.push(`*Final Total: ₹${finalTotal.toFixed(0)}*`);
    } else {
      if (appliedCoupon) {
        lines.push(`Coupon Applied: ${appliedCoupon.code}`);
      }
      lines.push(`*Total: ₹${finalTotal.toFixed(0)}*`);
    }
    if (customerNote.trim()) {
      lines.push(`Note: ${customerNote.trim()}`);
    }

    // Save Order Query to MongoDB in background (keepalive ensures it completes even as WhatsApp opens)
    fetch('/api/public/order-queries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        visitorId: typeof window !== 'undefined' ? localStorage.getItem('cb_visitor_id') || '' : '',
        customerName: customerName.trim() || 'Online Customer',
        phone: customerPhone.trim(),
        orderType,
        note: customerNote.trim(),
        couponCode: appliedCoupon?.code || '',
        discount: couponDiscount,
        items: cart.map((c) => ({
          dishId: c.dish.id,
          dishName: c.dish.name,
          quantity: c.quantity,
          unitPrice: Number(c.dish.price || 0),
        })),
      }),
    }).catch(() => {});

    const url = buildWhatsAppUrl(store.whatsappLink, store.phone, lines.join('\n'));
    if (!url) {
      alert('Order query saved! WhatsApp link/phone is not configured in Store Settings yet.');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-teal-800 to-green-900 flex flex-col items-center justify-center p-6 gap-3 text-white">
        <div className="text-4xl animate-bounce">🍔</div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-300" />
        <p className="text-xs font-semibold tracking-wide text-emerald-100">Preparing delicious menu...</p>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full text-center space-y-2 shadow-sm">
          <UtensilsCrossed size={28} className="mx-auto text-slate-300" />
          <h1 className="text-base font-bold text-slate-800">Menu Unavailable</h1>
          <p className="text-xs text-slate-500">{error || 'Please try again in a moment.'}</p>
        </div>
      </div>
    );
  }

  const activeTagline = HERO_TAGLINES[taglineIdx];
  const hasDeliveryPlatforms =
    store.availableOnZomato || store.availableOnSwiggy || store.availableOnOwnlly || store.availableOnPluxee;
  void clockTick;
  const manualClosedKey = store.storeStatus && store.storeStatus !== 'open' ? store.storeStatus : null;
  const isAutoClosed =
    !manualClosedKey &&
    Boolean(store.autoScheduleEnabled) &&
    !isWithinSchedule(store.openTime || '11:00', store.closeTime || '22:00');

  const statusBanner = manualClosedKey
    ? STORE_STATUS_BANNERS[manualClosedKey] || STORE_STATUS_BANNERS.temp_closed
    : isAutoClosed
    ? {
        title: 'Store is Closed Now',
        subtitle: `We are closed for now. Ordering will automatically reopen at ${formatTime12Hour(
          store.openTime || '11:00'
        )}. You can still browse our menu!`,
        bg: 'bg-rose-600 text-white',
        badge: 'CLOSED NOW',
      }
    : null;
  const isStoreClosed = Boolean(statusBanner);
  const activeOffers = (store.offers || []).filter((o) => o && o.active !== false && o.title);
  const couponOffers = activeOffers.filter((o) => Boolean(o.code?.trim()));

  const CartPanelContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-amber-50/60 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">Your Order ({totalItems})</h2>
          <p className="text-[11px] text-slate-500">Review items &amp; send on WhatsApp</p>
        </div>
        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
            >
              <Trash2 size={12} />
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setCartModalOpen(false)}
            className={clsx(
              'p-1.5 rounded-lg bg-white text-slate-600 hover:bg-slate-100 shadow-xs transition',
              store.menuTheme !== 'theme2' && 'lg:hidden'
            )}
            aria-label="Close cart"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 max-h-[38dvh] lg:max-h-none">
        {cart.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="text-3xl">🛒</div>
            <p className="text-xs text-slate-400">
              Tap <strong className="text-emerald-700">ADD +</strong> on any dish to build your WhatsApp order.
            </p>
          </div>
        ) : (
          cart.map((c) => (
            <div
              key={c.dish.id}
              className="flex items-center justify-between gap-2.5 bg-amber-50/40 rounded-xl px-3 py-2.5 border border-amber-100"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 truncate">{c.dish.name}</div>
                <div className="text-[11px] text-slate-500">
                  ₹{Number(c.dish.price || 0).toFixed(0)} × {c.quantity}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateQty(c.dish.id, -1)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                >
                  <Minus size={11} />
                </button>
                <span className="w-4 text-center text-xs font-bold text-slate-900">{c.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQty(c.dish.id, 1)}
                  className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center"
                >
                  <Plus size={11} />
                </button>
              </div>
              <div className="text-xs font-extrabold text-slate-900 w-12 text-right">
                ₹{(Number(c.dish.price || 0) * c.quantity).toFixed(0)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Customer Details & WhatsApp CTA */}
      <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 space-y-3">
        <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {(['Take Away', 'Delivery', 'Dine In'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setOrderType(t)}
              className={clsx(
                'py-1.5 rounded-lg text-[11px] font-bold transition',
                orderType === t
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Phone number (optional)"
            className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <input
          type="text"
          value={customerNote}
          onChange={(e) => setCustomerNote(e.target.value)}
          placeholder="Cooking note / delivery address (optional)"
          className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        {/* Coupon Code Input & 1-Tap Chips */}
        {couponOffers.length > 0 && cart.length > 0 && (
          <div className="space-y-2 pt-0.5">
            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Tag size={13} className="text-emerald-600 flex-shrink-0" />
                  <span className="text-xs font-extrabold truncate">
                    {appliedCoupon.code} applied
                    {couponDiscount > 0 ? ` — Saved ₹${couponDiscount.toFixed(0)}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                    setCouponError('');
                  }}
                  className="text-emerald-700 hover:text-rose-600 p-0.5"
                  aria-label="Remove coupon"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      setCouponError('');
                    }}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-1.5 text-xs uppercase bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                  />
                  <button
                    type="button"
                    disabled={validatingCoupon || !couponInput.trim()}
                    onClick={() => handleApplyCoupon()}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold transition"
                  >
                    {validatingCoupon ? '...' : 'Apply'}
                  </button>
                </div>

                {/* Clickable Available Coupons */}
                <div className="flex flex-wrap gap-1.5">
                  {couponOffers.map((co) => (
                    <button
                      key={co.id}
                      type="button"
                      disabled={validatingCoupon}
                      onClick={() => handleApplyCoupon(co.code)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-400 text-amber-900 text-[10px] font-extrabold transition"
                    >
                      <Tag size={10} className="text-amber-600" />
                      {co.code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {couponError && (
              <p className="text-[11px] font-semibold text-rose-600">{couponError}</p>
            )}
          </div>
        )}

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Item Total</span>
            <span className={clsx('font-extrabold text-slate-900', couponDiscount > 0 ? 'text-xs' : 'text-lg')}>
              ₹{subtotal.toFixed(0)}
            </span>
          </div>
          {couponDiscount > 0 && (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span>-₹{couponDiscount.toFixed(0)}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                <span className="text-xs font-extrabold text-slate-800">Final Total</span>
                <span className="text-lg font-extrabold text-emerald-700">₹{finalTotal.toFixed(0)}</span>
              </div>
            </>
          )}
        </div>

        {isStoreClosed && statusBanner && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-2">
            <AlertTriangle size={14} className="flex-shrink-0" />
            <span>{statusBanner.title} — Ordering is currently paused.</span>
          </div>
        )}

        <button
          type="button"
          disabled={cart.length === 0 || isStoreClosed}
          onClick={handleSendWhatsApp}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] disabled:bg-slate-300 text-white text-sm font-extrabold shadow-md transition active:scale-[0.99]"
        >
          <MessageCircle size={18} />
          {isStoreClosed ? 'Currently Not Accepting Orders' : 'Send Order on WhatsApp'}
        </button>
      </div>
    </div>
  );

  const palette = getThemePalette(store.menuColorScheme, store.menuTheme === 'theme2' ? 'theme2' : 'theme1');

  if (store.menuTheme === 'theme2') {
    return (
      <Theme2TurntableMenu
        store={store}
        categories={categories}
        dishes={dishes}
        search={search}
        setSearch={setSearch}
        totalItems={totalItems}
        finalTotal={finalTotal}
        getQty={getQty}
        addItem={addItem}
        updateQty={updateQty}
        isStoreClosed={isStoreClosed}
        statusBanner={statusBanner}
        manualClosedKey={manualClosedKey}
        cartModalOpen={cartModalOpen}
        setCartModalOpen={setCartModalOpen}
        CartPanelContent={CartPanelContent}
        getFoodEmoji={getFoodEmoji}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900" style={{ backgroundColor: palette.t1PageBg }}>
      {/* ── Swiggy / Zomato Style Live Store Status Alert Banner ── */}
      {isStoreClosed && statusBanner && (
        <div className={clsx('sticky top-0 z-40 shadow-md', statusBanner.bg)}>
          <div className="w-full px-4 sm:px-6 lg:px-10 py-2.5 flex flex-col items-center justify-center text-center gap-1">
            <div className="inline-flex items-center justify-center gap-1.5 px-3 py-0.5 rounded-full bg-black/25">
              <AlertTriangle size={13} className="text-white flex-shrink-0" />
              <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase">
                {statusBanner.title}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-white/95 leading-snug max-w-xl">
              {manualClosedKey && store.storeStatusNote?.trim()
                ? store.storeStatusNote.trim()
                : statusBanner.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* ── Animated Sunburst Hero Banner with Floating Food & Centered Logo ── */}
      <header className="relative overflow-hidden text-white" style={{ background: palette.t1HeroBg }}>
        {/* Rotating Sunburst Rays */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 w-[1400px] h-[1400px] menu-sunburst-bg animate-spin-sunburst opacity-80" />
        {/* Soft Center Glow */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-amber-300/20 blur-3xl" />

        {/* Floating Food Elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
          {FLOATING_FOODS.map((f, i) => (
            <span
              key={i}
              className={clsx(
                'absolute drop-shadow-lg',
                f.pos,
                f.size,
                f.anim,
                f.blur
              )}
              style={{ animationDelay: `${i * 0.45}s` }}
              aria-hidden="true"
            >
              {f.emoji}
            </span>
          ))}
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="flex flex-col items-center text-center">
            {/* Animated Promo Tagline */}
            <div
              key={taglineIdx}
              className="animate-tagline-pop inline-flex items-baseline gap-1.5 mb-2.5 px-3.5 py-1 rounded-full bg-black/20 backdrop-blur-xs border border-white/15"
            >
              <span className="text-xs sm:text-sm italic font-medium text-white/90">
                {activeTagline.prefix}
              </span>
              <span className={clsx('text-sm sm:text-base font-black tracking-wide uppercase', activeTagline.color)}>
                {activeTagline.word}
              </span>
            </div>

            {/* Centered Middle Logo */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden bg-white border-4 border-amber-300/80 shadow-2xl flex items-center justify-center mb-3 p-1.5">
              {store.logo ? (
                <img
                  src={store.logo}
                  alt={store.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <UtensilsCrossed size={32} className="text-emerald-700" />
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-sm">
              {store.name}
            </h1>

            {/* Store Address, Phone & Opening Hours */}
            <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 mt-2 text-xs text-emerald-50/95">
              {store.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-amber-300 flex-shrink-0" />
                  <span>{store.address}</span>
                </span>
              )}
              {store.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone size={12} className="text-amber-300 flex-shrink-0" />
                  <span>{store.phone}</span>
                </span>
              )}
              {store.openingHours && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 font-semibold text-amber-200">
                  <Clock size={12} className="flex-shrink-0" />
                  <span>{store.openingHours}</span>
                </span>
              )}
            </div>

            {/* Also Available On Pills (Zomato / Swiggy / Ownlly) */}
            {hasDeliveryPlatforms && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 mt-3.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/90 whitespace-nowrap">
                  We are also available on:
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                {store.availableOnZomato &&
                  (store.zomatoLink ? (
                    <a
                      href={store.zomatoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E23744] hover:bg-[#c82b37] text-white text-xs font-extrabold shadow-sm transition"
                    >
                      <ZomatoLogo />
                      <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E23744] text-white text-xs font-extrabold shadow-sm">
                      <ZomatoLogo />
                    </span>
                  ))}
                {store.availableOnSwiggy &&
                  (store.swiggyLink ? (
                    <a
                      href={store.swiggyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FC8019] hover:bg-[#e56d0b] text-white text-xs font-extrabold shadow-sm transition"
                    >
                      Swiggy
                      <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FC8019] text-white text-xs font-extrabold shadow-sm">
                      Swiggy
                    </span>
                  ))}
                {store.availableOnOwnlly &&
                  (store.ownllyLink ? (
                    <a
                      href={store.ownllyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition"
                    >
                      Ownlly
                      <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-extrabold shadow-sm">
                      Ownlly
                    </span>
                  ))}
                {store.availableOnPluxee && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#221C35] border border-[#00EB5E]/60 text-[#00EB5E] text-xs font-extrabold shadow-sm">
                    Pluxee / Sodexo
                  </span>
                )}
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div className="mt-5 w-full max-w-xl relative">
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your favourite food here..."
                className="w-full pl-11 pr-10 py-3 text-sm text-slate-900 bg-white rounded-2xl shadow-lg border-2 border-white/60 focus:outline-none focus:ring-2 focus:ring-amber-300 transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Animated Moving Special Offers Banner (Below Hero, Above Categories & Order) ── */}
      {activeOffers.length > 0 && (
        <section className="w-full px-4 sm:px-6 lg:px-10 pt-5">
          <div className="offer-banner-wrap relative overflow-hidden rounded-2xl text-white shadow-md border border-amber-300/50 py-3" style={{ background: palette.t1OfferBg }}>
            {/* Subtle Moving Shimmer Light Sweep */}
            <div
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-offer-shimmer"
              aria-hidden="true"
            />

            {/* Continuous Scrolling Marquee Track (pauses on hover) */}
            <div className="animate-offer-marquee relative z-10 items-center">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center shrink-0">
                  {(activeOffers.length === 1
                    ? [activeOffers[0], activeOffers[0], activeOffers[0]]
                    : activeOffers
                  ).map((offer, idx) => (
                    <div
                      key={`${dupIdx}-${offer.id}-${idx}`}
                      className="flex items-center gap-3 px-6 whitespace-nowrap"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/25 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-ping" />
                        <Tag size={10} />
                        {offer.badge || 'OFFER'}
                      </span>
                      <span className="text-sm sm:text-base font-black tracking-tight">
                        {offer.title}
                      </span>
                      {offer.subtitle && (
                        <span className="text-xs sm:text-sm font-medium text-white/95">
                          — {offer.subtitle}
                        </span>
                      )}
                      {offer.code && (
                        <span className="text-[11px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-lg bg-white/20 border border-dashed border-white/80">
                          CODE: {offer.code}
                        </span>
                      )}
                      <Sparkles size={14} className="text-yellow-200 ml-3 opacity-80" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Main Content (Web 2-Column with Sticky Cart, Mobile 1-Column) ── */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-6 flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 w-full min-w-0">
          {!showingDishes ? (
            /* ── STEP 1: Colorful Categories Grid ── */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame size={20} className="text-orange-500" />
                  <h2 className="text-xl font-black text-slate-900">Explore Categories</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 transition"
                >
                  View All ({dishes.length})
                  <ChevronRight size={14} />
                </button>
              </div>

              {categories.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-sm text-slate-400">
                  No menu items available right now.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                  {categories.map((cat, idx) => {
                    const tint = CATEGORY_CARD_TINTS[idx % CATEGORY_CARD_TINTS.length];
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setSelectedCategory(cat.name)}
                        className={clsx(
                          'group rounded-3xl p-4 sm:p-5 border text-center transition-all hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] flex flex-col items-center',
                          tint
                        )}
                      >
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-white border-4 border-white shadow-md mb-3 flex items-center justify-center group-hover:scale-105 transition-transform">
                          {cat.image ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-4xl sm:text-5xl">
                              {getFoodEmoji(cat.name, cat.name)}
                            </span>
                          )}
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                          {cat.name}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-600 mt-1 px-2.5 py-0.5 rounded-full bg-white/70">
                          {cat.count} {cat.count === 1 ? 'item' : 'items'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ── STEP 2: Dishes View ── */
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(null);
                    setSearch('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-amber-50 flex-shrink-0 shadow-xs"
                >
                  <ArrowLeft size={14} />
                  Categories
                </button>

                <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedCategory('All');
                    }}
                    className={clsx(
                      'flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition',
                      !isSearching && selectedCategory === 'All'
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                    )}
                  >
                    All ({dishes.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setSelectedCategory(cat.name);
                      }}
                      className={clsx(
                        'flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition',
                        !isSearching && selectedCategory === cat.name
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {isSearching
                      ? `Search results for "${search.trim()}"`
                      : selectedCategory === 'All'
                      ? 'Full Menu'
                      : selectedCategory}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {visibleDishes.length} {visibleDishes.length === 1 ? 'dish' : 'dishes'} available
                  </p>
                </div>
              </div>

              {visibleDishes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-sm text-slate-400">
                  No matching dishes found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {visibleDishes.map((dish) => {
                    const qty = getQty(dish.id);
                    return (
                      <div
                        key={dish.id}
                        className={clsx(
                          'bg-white rounded-2xl p-4 border transition flex items-center justify-between gap-3.5 shadow-xs hover:shadow-md',
                          qty > 0
                            ? 'border-emerald-600 ring-2 ring-emerald-500/20 bg-emerald-50/20'
                            : 'border-amber-100/90 hover:border-emerald-300'
                        )}
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                            {dish.category}
                          </div>
                          <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-900 leading-snug">
                            {dish.name}
                          </h3>
                          <div className="text-sm font-black text-amber-700">
                            ₹{Number(dish.price || 0).toFixed(0)}
                          </div>
                          {dish.description && (
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                              {dish.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-center flex-shrink-0 w-24">
                          <div className="w-24 h-20 rounded-2xl overflow-hidden bg-gradient-to-br from-amber-50 to-emerald-50 border border-amber-100 flex items-center justify-center">
                            {dish.image ? (
                              <img
                                src={dish.image}
                                alt={dish.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-3xl">
                                {getFoodEmoji(dish.name, dish.category)}
                              </span>
                            )}
                          </div>

                          <div className="-mt-3.5 z-10 w-20">
                            {qty === 0 ? (
                              <button
                                type="button"
                                disabled={isStoreClosed}
                                onClick={() => addItem(dish)}
                                className="w-full py-1.5 rounded-xl bg-white hover:bg-emerald-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-300 text-emerald-700 border-2 border-emerald-600 text-xs font-extrabold shadow-sm transition active:scale-95 flex items-center justify-center gap-1"
                              >
                                {isStoreClosed ? 'CLOSED' : 'ADD'}
                                {!isStoreClosed && <Plus size={12} />}
                              </button>
                            ) : (
                              <div className="w-full py-1 px-1.5 rounded-xl bg-emerald-600 text-white shadow-sm flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => updateQty(dish.id, -1)}
                                  className="w-5 h-5 rounded-md hover:bg-white/20 flex items-center justify-center"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="text-xs font-extrabold">{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(dish.id, 1)}
                                  className="w-5 h-5 rounded-md hover:bg-white/20 flex items-center justify-center"
                                  aria-label="Increase quantity"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Desktop Web Sticky Cart Sidebar ── */}
        <aside className="hidden lg:flex lg:flex-col w-96 flex-shrink-0 bg-white rounded-3xl border border-amber-200/70 shadow-md sticky top-6 overflow-hidden max-h-[calc(100dvh-3rem)]">
          {CartPanelContent}
        </aside>
      </main>

      {/* ── Vibrant Footer with Delivery Partners & Store Info ── */}
      <footer className="mt-10 text-white pb-24 lg:pb-8" style={{ background: palette.t1FooterBg }}>
        <div className="w-full px-4 sm:px-6 lg:px-10 py-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Brand Column (Centered on Mobile, Left on Desktop) */}
          <div className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white p-1 flex items-center justify-center flex-shrink-0 shadow-md">
              {store.logo ? (
                <img src={store.logo} alt={store.name} className="w-full h-full object-contain" />
              ) : (
                <UtensilsCrossed size={22} className="text-emerald-700" />
              )}
            </div>
            <div>
              <div className="text-base font-extrabold text-white">{store.name}</div>
              {store.address && (
                <p className="text-xs text-emerald-100/80 mt-1 leading-relaxed">{store.address}</p>
              )}
              {store.openingHours && (
                <div className="inline-flex items-center justify-center md:justify-start gap-1 text-xs font-semibold text-amber-300 mt-1.5">
                  <Clock size={12} />
                  {store.openingHours}
                </div>
              )}
            </div>
          </div>

          {/* Delivery Partners Column (Always Centered on Mobile & Desktop) */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              We Are Also Available On
            </div>
            {hasDeliveryPlatforms ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {store.availableOnZomato && (
                  <a
                    href={store.zomatoLink || '#'}
                    target={store.zomatoLink ? '_blank' : undefined}
                    rel={store.zomatoLink ? 'noopener noreferrer' : undefined}
                    onClick={(e) => !store.zomatoLink && e.preventDefault()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E23744] hover:bg-[#c82b37] text-white text-xs font-extrabold shadow-sm transition"
                  >
                    <ZomatoLogo />
                    {store.zomatoLink && <ExternalLink size={12} />}
                  </a>
                )}
                {store.availableOnSwiggy && (
                  <a
                    href={store.swiggyLink || '#'}
                    target={store.swiggyLink ? '_blank' : undefined}
                    rel={store.swiggyLink ? 'noopener noreferrer' : undefined}
                    onClick={(e) => !store.swiggyLink && e.preventDefault()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#e56d0b] text-white text-xs font-extrabold shadow-sm transition"
                  >
                    Swiggy
                    {store.swiggyLink && <ExternalLink size={12} />}
                  </a>
                )}
                {store.availableOnOwnlly && (
                  <a
                    href={store.ownllyLink || '#'}
                    target={store.ownllyLink ? '_blank' : undefined}
                    rel={store.ownllyLink ? 'noopener noreferrer' : undefined}
                    onClick={(e) => !store.ownllyLink && e.preventDefault()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition"
                  >
                    Ownlly
                    {store.ownllyLink && <ExternalLink size={12} />}
                  </a>
                )}
                {store.availableOnPluxee && (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#221C35] border border-[#00EB5E]/60 text-[#00EB5E] text-xs font-extrabold shadow-sm">
                    Pluxee / Sodexo
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-emerald-100/70">
                Direct counter takeaway &amp; WhatsApp ordering available!
              </p>
            )}
          </div>

          {/* Direct Contact & Google Review Column (Centered on Mobile, Right on Desktop) */}
          <div className="flex flex-col items-center md:items-end text-center md:text-right space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Quick Contact &amp; Reviews
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
              {store.phone && (
                <a
                  href={`tel:${store.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition"
                >
                  <Phone size={13} />
                  <span>{store.phone}</span>
                </a>
              )}
              {(store.whatsappLink || store.phone) && (
                <a
                  href={buildWhatsAppUrl(store.whatsappLink, store.phone, `Hi ${store.name}, I would like to order!`) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    try {
                      const h = window.location.hostname;
                      if (h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.')) return;
                      const vid = localStorage.getItem('cb_visitor_id') || '';
                      fetch('/api/public/analytics', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        keepalive: true,
                        body: JSON.stringify({ type: 'whatsapp_query', visitorId: vid, path: '/footer-whatsapp' }),
                      }).catch(() => {});
                    } catch {}
                  }}
                  aria-label="Chat on WhatsApp"
                  title="Chat on WhatsApp"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-sm transition active:scale-95 flex-shrink-0"
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="w-5 h-5 fill-current"
                    aria-hidden="true"
                  >
                    <path d="M16.002 3.2c-7.058 0-12.8 5.742-12.8 12.8 0 2.255.59 4.456 1.71 6.395L3.2 28.8l6.588-1.728a12.74 12.74 0 0 0 6.214 1.608h.005c7.056 0 12.793-5.742 12.793-12.8 0-3.418-1.331-6.632-3.749-9.051A12.717 12.717 0 0 0 16.002 3.2zm0 23.314h-.004a10.6 10.6 0 0 1-5.404-1.48l-.388-.23-3.91 1.026 1.044-3.812-.252-.402a10.558 10.558 0 0 1-1.622-5.616c0-5.862 4.77-10.632 10.637-10.632 2.84 0 5.51 1.107 7.517 3.116a10.562 10.562 0 0 1 3.112 7.517c0 5.863-4.77 10.633-10.63 10.633zm5.832-7.963c-.32-.16-1.89-.933-2.183-1.04-.293-.106-.506-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.572-1.588-.951-.848-1.593-1.895-1.78-2.215-.186-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.011c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.146 3.093 1.306 3.306.16.213 2.256 3.445 5.466 4.83.763.33 1.36.526 1.824.674.766.244 1.464.21 2.015.127.615-.092 1.89-.773 2.157-1.52.266-.747.266-1.387.186-1.52-.08-.133-.293-.213-.613-.373z" />
                  </svg>
                </a>
              )}
            </div>

            {store.googleReviewLink && (
              <a
                href={store.googleReviewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-col items-start text-left gap-1 px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 shadow-md border border-white/80 transition active:scale-[0.98] w-fit max-w-full"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 leading-tight">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  <span className="truncate">{store.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-700">
                    {store.googleRating || '4.8'}
                  </span>
                  <div className="flex items-center gap-0.5" aria-label="Google Rating">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} size={14} className="fill-[#FABB05] text-[#FABB05]" />
                    ))}
                  </div>
                  <span className="text-sm font-medium text-slate-500">
                    ({store.googleReviewCount || '19'})
                  </span>
                </div>
              </a>
            )}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="w-full px-4 sm:px-6 lg:px-10 py-3.5 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-1.5 text-[11px] text-emerald-100/70">
            <span>© {new Date().getFullYear()} {store.name}. All rights reserved.</span>
            <span>Freshly prepared · Order directly on WhatsApp</span>
          </div>
        </div>
      </footer>

      {/* ── Mobile Sticky Bottom Cart Bar ── */}
      {totalItems > 0 && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-30">
          <div className="bg-white rounded-2xl border-2 border-emerald-600 shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                  {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'} ADDED
                </div>
                <div className="text-xs font-bold text-emerald-700">₹{finalTotal.toFixed(0)}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm transition active:scale-95"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ── Mobile Cart & WhatsApp Order Bottom Sheet ── */}
      {cartModalOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setCartModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-t-3xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden">
            {CartPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import clsx from 'clsx';
import { getThemePalette } from '@/lib/themeColors';
import {
  Search,
  ShoppingBag,
  X,
  Plus,
  Minus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  UtensilsCrossed,
  Clock,
  Phone,
  MapPin,
  Sparkles,
  Tag,
  Pause,
  Play,
  ExternalLink,
  Star,
} from 'lucide-react';

interface PublicOffer {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  code?: string;
  active?: boolean;
}

interface PublicStore {
  name: string;
  logo: string;
  address: string;
  phone: string;
  whatsappLink?: string;
  googleReviewLink?: string;
  googleRating?: string;
  googleReviewCount?: string;
  openingHours?: string;
  storeStatusNote?: string;
  availableOnZomato?: boolean;
  zomatoLink?: string;
  availableOnSwiggy?: boolean;
  swiggyLink?: string;
  availableOnOwnlly?: boolean;
  ownllyLink?: string;
  availableOnPluxee?: boolean;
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

interface Theme2Props {
  store: PublicStore;
  categories: PublicCategory[];
  dishes: PublicDish[];
  search: string;
  setSearch: (v: string) => void;
  totalItems: number;
  finalTotal: number;
  getQty: (dishId: string) => number;
  addItem: (dish: PublicDish) => void;
  updateQty: (dishId: string, delta: number) => void;
  isStoreClosed: boolean;
  statusBanner: { title: string; subtitle: string; bg: string; badge: string } | null;
  manualClosedKey: string | null;
  cartModalOpen: boolean;
  setCartModalOpen: (v: boolean) => void;
  CartPanelContent: React.ReactNode;
  getFoodEmoji: (name: string, cat?: string) => string;
}

function ZomatoLogo() {
  return (
    <img
      src="/logos/zomato.svg"
      alt="Zomato"
      className="h-4 w-auto object-contain block"
    />
  );
}

function buildQuickWhatsAppUrl(whatsappLink?: string, fallbackPhone?: string, message = ''): string | null {
  const raw = (whatsappLink || '').trim() || (fallbackPhone || '').trim();
  if (!raw) return null;
  const encoded = encodeURIComponent(message);
  if (/^https?:\/\//i.test(raw)) {
    const sep = raw.includes('?') ? '&' : '?';
    return `${raw}${sep}text=${encoded}`;
  }
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encoded}`;
}

function trackFooterWhatsAppClick() {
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
}

export function Theme2TurntableMenu({
  store,
  categories,
  dishes,
  search,
  setSearch,
  totalItems,
  finalTotal,
  getQty,
  addItem,
  updateQty,
  isStoreClosed,
  statusBanner,
  manualClosedKey,
  cartModalOpen,
  setCartModalOpen,
  CartPanelContent,
  getFoodEmoji,
}: Theme2Props) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [focusedDish, setFocusedDish] = useState<PublicDish | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);

  const turntableCategories = useMemo(() => categories.slice(0, 8), [categories]);
  const extraCategories = useMemo(() => categories.slice(8), [categories]);
  const activeOffers = useMemo(
    () => (store.offers || []).filter((o) => o && o.active !== false && o.title),
    [store.offers]
  );

  const isSearching = search.trim().length > 0;

  const visibleDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      const matchSearch =
        !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.category || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q);
      const matchCat =
        isSearching || !selectedCategory || selectedCategory === 'All'
          ? true
          : d.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [dishes, search, isSearching, selectedCategory]);

  function handleSelectCategory(catName: string, idx?: number) {
    setSearch('');
    setSelectedCategory(catName);
    const catDishes = dishes.filter((d) => d.category === catName);
    setFocusedDish(catDishes[0] || null);
    if (typeof idx === 'number' && turntableCategories.length > 0) {
      const step = 360 / turntableCategories.length;
      setRotationDeg(-idx * step);
    }
  }

  function handleBackToTable() {
    setSelectedCategory(null);
    setFocusedDish(null);
    setSearch('');
  }

  const inZoomView = Boolean(selectedCategory || isSearching);
  const activeDish = focusedDish || visibleDishes[0] || null;
  const activeDishQty = activeDish ? getQty(activeDish.id) : 0;
  const palette = getThemePalette(store.menuColorScheme, 'theme2');
  const hasDeliveryPlatforms = Boolean(
    store.availableOnZomato ||
      store.availableOnSwiggy ||
      store.availableOnOwnlly ||
      store.availableOnPluxee
  );

  const marqueeItems =
    activeOffers.length === 1
      ? [activeOffers[0], activeOffers[0], activeOffers[0]]
      : activeOffers;

  return (
    <div className="min-h-screen flex flex-col text-[#FFF8EB] selection:bg-amber-400 selection:text-slate-900 overflow-x-hidden" style={{ background: palette.t2PageBg }}>
      {/* Live Store Status Alert */}
      {isStoreClosed && statusBanner && (
        <div className="sticky top-0 z-40 bg-rose-700 text-white shadow-md border-b border-amber-300/20">
          <div className="w-full px-4 sm:px-6 lg:px-10 py-2 flex flex-col items-center justify-center text-center gap-0.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/30">
              <AlertTriangle size={12} />
              <span className="text-[11px] font-black tracking-wider uppercase">
                {statusBanner.title}
              </span>
            </div>
            <p className="text-[11px] text-white/90">
              {manualClosedKey && store.storeStatusNote?.trim()
                ? store.storeStatusNote.trim()
                : statusBanner.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* Top Crimson Floating Pill Navbar (Page Load Slide-Down) */}
      <header className="sticky top-0 z-30 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-2 t2-nav-enter">
        <div className="w-full rounded-full backdrop-blur-md border border-amber-200/20 shadow-xl px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3" style={{ backgroundColor: palette.t2NavBg }}>
          {/* Brand Logo + Name */}
          <button
            type="button"
            onClick={handleBackToTable}
            className="flex items-center gap-2.5 text-left group flex-shrink-0"
          >
            <div className="w-9 h-9 rounded-full bg-[#FFF8EB] p-1 flex items-center justify-center shadow-md border-2 border-amber-300/80 overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform">
              {store.logo ? (
                <img src={store.logo} alt={store.name} className="w-full h-full object-contain" />
              ) : (
                <UtensilsCrossed size={16} className="text-[#660B18]" />
              )}
            </div>
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-black tracking-wide uppercase text-[#FFF8EB] group-hover:text-amber-300 transition">
                {store.name}
              </div>
              {store.openingHours && (
                <div className="hidden sm:flex items-center gap-1 text-[10px] text-amber-200/80 font-medium">
                  <Clock size={10} />
                  {store.openingHours}
                </div>
              )}
            </div>
          </button>

          {/* Desktop Quick Category Tabs (All Categories Scrollable) */}
          <nav className="hidden lg:flex items-center gap-1.5 overflow-x-auto scrollbar-hide min-w-0">
            <button
              type="button"
              onClick={handleBackToTable}
              className={clsx(
                'px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider transition flex-shrink-0',
                !inZoomView
                  ? 'bg-amber-400 text-[#3A050C] shadow-sm'
                  : 'text-amber-100/80 hover:text-white hover:bg-white/10'
              )}
            >
              Table
            </button>
            {categories.map((cat, idx) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => handleSelectCategory(cat.name, idx)}
                className={clsx(
                  'px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap flex-shrink-0',
                  selectedCategory === cat.name
                    ? 'bg-amber-400 text-[#3A050C] shadow-sm'
                    : 'text-amber-100/80 hover:text-white hover:bg-white/10'
                )}
              >
                {cat.name}
              </button>
            ))}
          </nav>

          {/* Right Actions: Search + Order Cart */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-amber-200 transition"
              aria-label="Search menu"
            >
              {searchOpen ? <X size={16} /> : <Search size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-[#3A050C] text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95"
            >
              <ShoppingBag size={14} />
              <span>Order ({totalItems})</span>
              {totalItems > 0 && <span className="hidden sm:inline">· ₹{finalTotal.toFixed(0)}</span>}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="mt-2.5 max-w-xl mx-auto relative t2-fade-up">
            <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-200/70" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your favourite food here..."
              className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#3A050C]/95 text-white placeholder:text-amber-100/50 rounded-full border border-amber-300/40 focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-lg"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-amber-200 hover:text-white"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}
      </header>

      {/* Top Moving Special Offers Marquee (Same Immediate Visibility as Theme 1) */}
      {activeOffers.length > 0 && (
        <section className="w-full px-4 sm:px-6 lg:px-10 pt-2 t2-fade-up">
          <div className="offer-banner-wrap relative overflow-hidden rounded-full text-white shadow-md border border-amber-300/35 py-2" style={{ background: palette.t2OfferBg }}>
            <div
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-offer-shimmer"
              aria-hidden="true"
            />
            <div className="animate-offer-marquee relative z-10 items-center">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center shrink-0">
                  {marqueeItems.map((offer, idx) => (
                    <div
                      key={`${dupIdx}-${offer.id}-${idx}`}
                      className="flex items-center gap-2.5 px-6 whitespace-nowrap"
                    >
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/30 text-amber-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-ping" />
                        <Tag size={10} />
                        {offer.badge || 'OFFER'}
                      </span>
                      <span className="text-xs sm:text-sm font-black tracking-tight text-[#FFF8EB]">
                        {offer.title}
                      </span>
                      {offer.subtitle && (
                        <span className="text-xs font-medium text-amber-100/90">
                          — {offer.subtitle}
                        </span>
                      )}
                      {offer.code && (
                        <span className="text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-md bg-black/25 border border-dashed border-amber-300/80 text-amber-200">
                          CODE: {offer.code}
                        </span>
                      )}
                      <Sparkles size={12} className="text-amber-300 ml-2 opacity-80" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-4 sm:py-6 flex flex-col justify-center">
        {!inZoomView ? (
          /* ── VIEW 1: ANIMATED ROTATING LAZY SUSAN TURNTABLE ── */
          <div className="flex flex-col items-center justify-center py-2 sm:py-4 space-y-5">
            <div className="text-center space-y-1.5 t2-fade-up" style={{ animationDelay: '80ms' }}>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-amber-300/90">
                Tap Any Bowl to Explore
              </div>
              <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#FFF8EB]">
                The {store.name} <span className="text-amber-400">Table</span>
              </h1>

              {/* Store Address, Phone & Hours */}
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-[11px] text-amber-100/85">
                {store.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} className="text-amber-300 flex-shrink-0" />
                    <span>{store.address}</span>
                  </span>
                )}
                {store.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone size={11} className="text-amber-300 flex-shrink-0" />
                    <span>{store.phone}</span>
                  </span>
                )}
                {store.openingHours && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-amber-200/20 font-semibold text-amber-200">
                    <Clock size={11} className="flex-shrink-0" />
                    <span>{store.openingHours}</span>
                  </span>
                )}
              </div>

              {/* Also Available On Pills in Hero (Matches Theme 1) */}
              {hasDeliveryPlatforms && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                    We are also available on:
                  </span>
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
              )}
            </div>

            {/* Interactive Circular Wooden Turntable (Page Load Scale+Spin + Continuous Ambient Spin) */}
            <div
              className={clsx(
                't2-turntable-wrap t2-platter-enter relative flex items-center justify-center my-1',
                !autoSpin && 't2-turntable-paused'
              )}
              style={{ animationDelay: '140ms' }}
            >
              <div
                className="pointer-events-none absolute inset-4 rounded-full bg-amber-400/10 blur-3xl"
                aria-hidden="true"
              />

              {/* Outer Wrapper: Manual Spin Controls */}
              <div
                className="relative w-[310px] h-[310px] sm:w-[460px] sm:h-[460px] lg:w-[520px] lg:h-[520px] rounded-full transition-transform duration-700 ease-out"
                style={{ transform: `rotate(${rotationDeg}deg)` }}
              >
                {/* Inner Wrapper: Continuous Smooth Round Plate Rotation (pauses on hover) */}
                <div
                  className="t2-turntable-spin relative w-full h-full rounded-full shadow-[0_25px_70px_rgba(0,0,0,0.65)] border-[6px] border-[#D6C19E]"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 30%, #F5E9D3 0%, #E7D4B5 55%, #D2B892 100%)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-[8%] rounded-full border border-[#8B6B43]/15" />
                  <div className="pointer-events-none absolute inset-[23%] rounded-full border border-dashed border-[#8B6B43]/35 flex items-center justify-center">
                    <div
                      className="transition-transform duration-700 ease-out"
                      style={{ transform: `rotate(${-rotationDeg}deg)` }}
                    >
                      <div className="t2-turntable-counter text-center px-3">
                        <div className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#660B18]/85">
                          {store.name}
                        </div>
                        <div className="text-[9px] sm:text-[11px] font-semibold text-[#7A5934] mt-0.5">
                          {dishes.length} Dishes
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category Bowls Arranged Around the Rim (Staggered Pop-In + Always Upright) */}
                  {turntableCategories.map((cat, idx) => {
                    const angleDeg = (360 / Math.max(1, turntableCategories.length)) * idx - 90;
                    const angleRad = (angleDeg * Math.PI) / 180;
                    const radiusPct = 36;
                    const leftPct = 50 + radiusPct * Math.cos(angleRad);
                    const topPct = 50 + radiusPct * Math.sin(angleRad);

                    return (
                      <div
                        key={cat.name}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className="absolute w-[74px] h-[74px] sm:w-[106px] sm:h-[106px] lg:w-[118px] lg:h-[118px]"
                      >
                        <div
                          className="w-full h-full transition-transform duration-700 ease-out"
                          style={{ transform: `rotate(${-rotationDeg}deg)` }}
                        >
                          <div className="t2-turntable-counter w-full h-full">
                            <button
                              type="button"
                              onClick={() => handleSelectCategory(cat.name, idx)}
                              style={{ animationDelay: `${260 + idx * 80}ms` }}
                              className="t2-bowl-pop group w-full h-full rounded-full bg-white p-1 shadow-[0_10px_22px_rgba(40,10,10,0.45)] border-2 border-[#B91C1C]/40 hover:border-amber-400 hover:scale-110 active:scale-95 transition-all duration-300 flex flex-col items-center justify-center focus:outline-none"
                              title={`Explore ${cat.name} (${cat.count} items)`}
                            >
                              <div className="w-full h-full rounded-full overflow-hidden bg-amber-50 flex items-center justify-center relative">
                                {cat.image ? (
                                  <img
                                    src={cat.image}
                                    alt={cat.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                  />
                                ) : (
                                  <span className="text-2xl sm:text-4xl">
                                    {getFoodEmoji(cat.name, cat.name)}
                                  </span>
                                )}
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent pt-3 pb-1 px-1 text-center">
                                  <span className="block text-[9px] sm:text-[10px] font-black text-amber-200 leading-tight truncate">
                                    {cat.name}
                                  </span>
                                </div>
                              </div>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Extra Categories (if store has > 8 categories, none are hidden) */}
            {extraCategories.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 t2-fade-up">
                {extraCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => handleSelectCategory(cat.name)}
                    className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-amber-400 hover:text-[#3A050C] border border-amber-200/25 text-xs font-bold text-amber-100 transition"
                  >
                    {cat.name} ({cat.count})
                  </button>
                ))}
              </div>
            )}

            {/* Turntable Spin Controls + Auto-Spin Toggle + View All */}
            <div
              className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 t2-fade-up"
              style={{ animationDelay: '320ms' }}
            >
              <button
                type="button"
                onClick={() => setRotationDeg((r) => r - 45)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-amber-200/25 text-xs font-bold text-amber-100 transition active:scale-95"
              >
                <ChevronLeft size={14} />
                Spin Left
              </button>
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-amber-200/25 text-xs font-bold text-amber-200 transition active:scale-95"
                title={autoSpin ? 'Pause plate rotation' : 'Resume plate rotation'}
              >
                {autoSpin ? <Pause size={13} /> : <Play size={13} />}
                {autoSpin ? 'Pause' : 'Spin'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setFocusedDish(dishes[0] || null);
                }}
                className="px-5 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-[#3A050C] text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95"
              >
                View Full Menu ({dishes.length})
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((r) => r + 45)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-amber-200/25 text-xs font-bold text-amber-100 transition active:scale-95"
              >
                Spin Right
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        ) : (
          /* ── VIEW 2: ZOOMED DISH SPOTLIGHT + CATEGORY MENU ── */
          <div className="space-y-6 pb-8">
            <div className="flex flex-wrap items-center justify-between gap-3 t2-fade-up">
              <button
                type="button"
                onClick={handleBackToTable}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-amber-200/25 text-xs font-bold text-amber-200 uppercase tracking-wider transition active:scale-95"
              >
                <ArrowLeft size={14} />
                Back to the Table
              </button>

              <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('All');
                    setFocusedDish(dishes[0] || null);
                  }}
                  className={clsx(
                    'px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border transition flex-shrink-0',
                    !isSearching && selectedCategory === 'All'
                      ? 'bg-amber-400 text-[#3A050C] border-amber-400'
                      : 'bg-white/5 text-amber-100/80 border-white/15 hover:bg-white/15'
                  )}
                >
                  All ({dishes.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => handleSelectCategory(cat.name)}
                    className={clsx(
                      'px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border transition flex-shrink-0',
                      !isSearching && selectedCategory === cat.name
                        ? 'bg-amber-400 text-[#3A050C] border-amber-400'
                        : 'bg-white/5 text-amber-100/80 border-white/15 hover:bg-white/15'
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Spotlight Dish Panel (Animated Zoom & Spin Transition on Dish Change) */}
            {activeDish && (
              <div
                key={activeDish.id}
                className="relative overflow-hidden rounded-3xl border border-amber-300/25 shadow-2xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center" style={{ backgroundColor: palette.t2CardBg }}
              >
                <div
                  className="t2-arc-enter pointer-events-none hidden lg:block absolute -right-24 top-1/2 w-[460px] h-[460px] rounded-full border-4 border-[#D6C19E]/60"
                  style={{
                    background:
                      'radial-gradient(circle at 40% 40%, #F5E9D3 0%, #E7D4B5 60%, #CEB38B 100%)',
                  }}
                />

                <div className="lg:col-span-7 relative z-10 space-y-4 t2-slide-left">
                  <div className="text-[11px] font-black uppercase tracking-[0.25em] text-amber-300">
                    {activeDish.category}
                  </div>
                  <h2 className="text-3xl sm:text-5xl font-black uppercase leading-[0.98] tracking-tight text-white">
                    {activeDish.name.split(' ').slice(0, 2).join(' ')}{' '}
                    <span className="text-amber-400">
                      {activeDish.name.split(' ').slice(2).join(' ')}
                    </span>
                  </h2>
                  {activeDish.description && (
                    <p className="text-sm text-amber-100/85 max-w-lg leading-relaxed">
                      {activeDish.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <div className="text-2xl sm:text-3xl font-black text-amber-300">
                      ₹{Number(activeDish.price || 0).toFixed(0)}
                    </div>

                    {activeDishQty === 0 ? (
                      <button
                        type="button"
                        disabled={isStoreClosed}
                        onClick={() => addItem(activeDish)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 disabled:text-slate-300 text-[#3A050C] text-xs font-black uppercase tracking-wider shadow-lg transition active:scale-95"
                      >
                        <Plus size={15} />
                        {isStoreClosed ? 'Store Closed' : 'Add to Your Table'}
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-amber-400 text-[#3A050C] font-black shadow-lg">
                        <button
                          type="button"
                          onClick={() => updateQty(activeDish.id, -1)}
                          className="w-7 h-7 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm min-w-[20px] text-center">{activeDishQty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(activeDish.id, 1)}
                          className="w-7 h-7 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 relative z-10 flex justify-center">
                  <div className="t2-dish-zoom w-48 h-48 sm:w-64 sm:h-64 rounded-full p-2.5 bg-gradient-to-br from-rose-600 to-red-800 shadow-[0_20px_50px_rgba(0,0,0,0.55)] border-4 border-[#FFF8EB]">
                    <div className="w-full h-full rounded-full overflow-hidden bg-amber-50 flex items-center justify-center">
                      {activeDish.image ? (
                        <img
                          src={activeDish.image}
                          alt={activeDish.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-6xl">
                          {getFoodEmoji(activeDish.name, activeDish.category)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* All Dishes Grid in Selected Category */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-amber-200">
                  {isSearching
                    ? `Search results for "${search.trim()}" (${visibleDishes.length})`
                    : `${selectedCategory === 'All' ? 'Full' : selectedCategory} Menu (${visibleDishes.length})`}
                </h3>
              </div>

              {visibleDishes.length === 0 ? (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-10 text-center text-sm text-amber-100/60">
                  No matching dishes found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {visibleDishes.map((dish, idx) => {
                    const qty = getQty(dish.id);
                    const isFocused = activeDish?.id === dish.id;
                    return (
                      <div
                        key={dish.id}
                        onClick={() => setFocusedDish(dish)}
                        style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                        className={clsx(
                          't2-fade-up cursor-pointer rounded-2xl p-4 border transition flex items-center justify-between gap-3.5',
                          isFocused
                            ? 'bg-[#7A1120]/90 border-amber-400 shadow-lg'
                            : 'bg-white/5 hover:bg-white/10 border-white/10'
                        )}
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
                            {dish.category}
                          </div>
                          <div className="text-sm font-extrabold text-white leading-snug">
                            {dish.name}
                          </div>
                          <div className="text-sm font-black text-amber-300">
                            ₹{Number(dish.price || 0).toFixed(0)}
                          </div>
                          {dish.description && (
                            <p className="text-xs text-amber-100/70 line-clamp-2">
                              {dish.description}
                            </p>
                          )}
                        </div>

                        <div
                          className="flex flex-col items-center flex-shrink-0 w-20"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="w-16 h-16 rounded-full overflow-hidden bg-amber-50 border-2 border-amber-300/70 flex items-center justify-center shadow-md">
                            {dish.image ? (
                              <img
                                src={dish.image}
                                alt={dish.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-2xl">
                                {getFoodEmoji(dish.name, dish.category)}
                              </span>
                            )}
                          </div>

                          <div className="-mt-2.5 z-10 w-20">
                            {qty === 0 ? (
                              <button
                                type="button"
                                disabled={isStoreClosed}
                                onClick={() => addItem(dish)}
                                className="w-full py-1 rounded-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 text-[#3A050C] text-[11px] font-black shadow-sm flex items-center justify-center gap-0.5"
                              >
                                {isStoreClosed ? 'CLOSED' : 'ADD'}
                                {!isStoreClosed && <Plus size={11} />}
                              </button>
                            ) : (
                              <div className="w-full py-1 px-1.5 rounded-full bg-amber-400 text-[#3A050C] shadow-sm flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => updateQty(dish.id, -1)}
                                  className="w-5 h-5 rounded-full hover:bg-black/15 flex items-center justify-center"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus size={11} />
                                </button>
                                <span className="text-xs font-black">{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(dish.id, 1)}
                                  className="w-5 h-5 rounded-full hover:bg-black/15 flex items-center justify-center"
                                  aria-label="Increase quantity"
                                >
                                  <Plus size={11} />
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
          </div>
        )}
      </main>

      {/* Bottom Crimson Footer (Extra Bottom Padding on Mobile When Cart Bar Is Visible) */}
      <footer
        className={clsx(
          'border-t border-amber-300/20 text-amber-100',
          totalItems > 0 ? 'pb-24 lg:pb-0' : ''
        )}
        style={{ backgroundColor: palette.t2FooterBg }}
      >
        <div className="w-full px-4 sm:px-6 lg:px-10 py-7 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Brand & Store Info */}
          <div className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFF8EB] p-1 flex items-center justify-center flex-shrink-0 shadow-md border border-amber-300/60">
              {store.logo ? (
                <img src={store.logo} alt={store.name} className="w-full h-full object-contain" />
              ) : (
                <UtensilsCrossed size={20} className="text-[#660B18]" />
              )}
            </div>
            <div>
              <div className="text-sm font-black uppercase tracking-wide text-[#FFF8EB]">
                {store.name}
              </div>
              {store.address && (
                <p className="text-xs text-amber-100/80 mt-1 leading-relaxed inline-flex items-start gap-1">
                  <MapPin size={12} className="text-amber-300 flex-shrink-0 mt-0.5" />
                  <span>{store.address}</span>
                </p>
              )}
              {store.openingHours && (
                <div className="inline-flex items-center justify-center md:justify-start gap-1 text-xs font-semibold text-amber-300 mt-1.5">
                  <Clock size={12} />
                  {store.openingHours}
                </div>
              )}
            </div>
          </div>

          {/* Also Available On (Zomato / Swiggy / Ownlly / Pluxee) */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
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
              <p className="text-xs text-amber-100/70">
                Direct counter takeaway &amp; WhatsApp ordering available!
              </p>
            )}
          </div>

          {/* Quick Contact & Google Reviews (With Analytics Tracking) */}
          <div className="flex flex-col items-center md:items-end text-center md:text-right space-y-3">
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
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
                  href={
                    buildQuickWhatsAppUrl(
                      store.whatsappLink,
                      store.phone,
                      `Hi ${store.name}, I would like to order!`
                    ) || '#'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={trackFooterWhatsAppClick}
                  aria-label="Chat on WhatsApp"
                  title="Chat on WhatsApp"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-sm transition active:scale-95 flex-shrink-0"
                >
                  <svg viewBox="0 0 32 32" className="w-5 h-5 fill-current" aria-hidden="true">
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
          <div className="w-full px-4 sm:px-6 lg:px-10 py-3 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-1 text-[11px] text-amber-100/70">
            <span>© {new Date().getFullYear()} {store.name}. All rights reserved.</span>
            <span>Freshly prepared · Order directly on WhatsApp</span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Cart Bar (Matches Theme 1) */}
      {totalItems > 0 && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-30">
          <div className="rounded-2xl border-2 border-amber-400 shadow-2xl px-4 py-3 flex items-center justify-between gap-3" style={{ backgroundColor: palette.t2FooterBg }}>
            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
              <div>
                <div className="text-xs font-extrabold text-white uppercase tracking-wide">
                  {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'} ADDED
                </div>
                <div className="text-xs font-bold text-amber-300">₹{finalTotal.toFixed(0)}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#3A050C] text-sm font-black shadow-sm transition active:scale-95"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Cart Slide-Over Drawer (Works on both Desktop & Mobile in Theme 2) */}
      {cartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end text-slate-900">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setCartModalOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-none sm:rounded-l-3xl shadow-2xl max-h-[88dvh] sm:max-h-none flex flex-col overflow-hidden">
            {CartPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}

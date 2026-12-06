'use client';

import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import {
  CheckCircle2,
  Upload,
  Trash2,
  Image as ImageIcon,
  User,
  Mail,
  Lock,
  ShieldCheck,
  Store,
  MessageCircle,
  ExternalLink,
  Copy,
  Clock,
  AlertTriangle,
  Star,
  Tag,
  Plus,
  ChevronDown,
  Globe,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { getToken, setToken } from '@/lib/auth';
import { getMe, updateProfile } from '@/lib/api';
import { formatTime12Hour } from '@/lib/schedule';
import {
  loadStoreSettings,
  fetchStoreSettingsFromDB,
  saveStoreSettingsToDB,
  uploadStoreLogo,
  resolvePublicMenuUrl,
  type StoreType,
  type StoreStatus,
  type StoreOffer,
} from '@/lib/settings';
import clsx from 'clsx';

type AccordionSection = 'branding' | 'live' | 'offers' | 'platforms' | 'billing';

export default function SettingsPage() {
  // Accordion state (default: branding open)
  const [openSection, setOpenSection] = useState<AccordionSection | null>('branding');

  const toggleSection = (sec: AccordionSection) => {
    setOpenSection((prev) => (prev === sec ? null : sec));
  };

  // Store Settings state
  const [name, setName] = useState('Chinebadam');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const [googleReviewLink, setGoogleReviewLink] = useState('');
  const [googleRating, setGoogleRating] = useState('4.8');
  const [googleReviewCount, setGoogleReviewCount] = useState('19');
  const [openingHours, setOpeningHours] = useState('');
  const [storeStatus, setStoreStatus] = useState<StoreStatus>('open');
  const [storeStatusNote, setStoreStatusNote] = useState('');
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState(true);
  const [openTime, setOpenTime] = useState('11:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [availableOnZomato, setAvailableOnZomato] = useState(false);
  const [zomatoLink, setZomatoLink] = useState('');
  const [availableOnSwiggy, setAvailableOnSwiggy] = useState(false);
  const [swiggyLink, setSwiggyLink] = useState('');
  const [availableOnOwnlly, setAvailableOnOwnlly] = useState(false);
  const [ownllyLink, setOwnllyLink] = useState('');
  const [availableOnPluxee, setAvailableOnPluxee] = useState(false);
  const [publicUrl, setPublicUrl] = useState('https://chinebadam-pos.vercel.app');
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstNumber, setGstNumber] = useState('');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [showFssaiOnBill, setShowFssaiOnBill] = useState(true);
  const [taxRate, setTaxRate] = useState('5');
  const [currency, setCurrency] = useState('INR (₹)');
  const [logo, setLogo] = useState<string>('');
  const [storeType, setStoreType] = useState<StoreType>('big');
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingStore, setSavingStore] = useState(false);
  const [storeError, setStoreError] = useState('');
  const [storeSaved, setStoreSaved] = useState(false);

  // Profile Settings state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('admin');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  const toast = useToast();

  useEffect(() => {
    const apply = (s: ReturnType<typeof loadStoreSettings>) => {
      setName(s.name);
      setAddress(s.address);
      setPhone(s.phone);
      setWhatsappLink(s.whatsappLink || '');
      setGoogleReviewLink(s.googleReviewLink || '');
      setGoogleRating(s.googleRating || '4.8');
      setGoogleReviewCount(s.googleReviewCount || '19');
      setPublicUrl(s.publicUrl || 'https://chinebadam-pos.vercel.app');
      setOpeningHours(s.openingHours || '');
      setStoreStatus(s.storeStatus || 'open');
      setStoreStatusNote(s.storeStatusNote || '');
      setAutoScheduleEnabled(s.autoScheduleEnabled !== false);
      setOpenTime(s.openTime || '11:00');
      setCloseTime(s.closeTime || '22:00');
      setAvailableOnZomato(Boolean(s.availableOnZomato));
      setZomatoLink(s.zomatoLink || '');
      setAvailableOnSwiggy(Boolean(s.availableOnSwiggy));
      setSwiggyLink(s.swiggyLink || '');
      setAvailableOnOwnlly(Boolean(s.availableOnOwnlly));
      setOwnllyLink(s.ownllyLink || '');
      setAvailableOnPluxee(Boolean(s.availableOnPluxee));
      setGstEnabled(s.gstEnabled !== false);
      setGstNumber(s.gstNumber);
      setFssaiNumber(s.fssaiNumber);
      setShowFssaiOnBill(s.showFssaiOnBill !== false);
      setTaxRate(String(s.taxRate));
      setCurrency(s.currency);
      setLogo(s.logo);
      setStoreType(s.storeType);
      setOffers(Array.isArray(s.offers) ? s.offers : []);
    };

    apply(loadStoreSettings());
    fetchStoreSettingsFromDB().then(apply);

    const token = getToken();
    if (token) {
      getMe(token)
        .then((u) => {
          setUsername(u.username || '');
          setEmail(u.email || '');
          setRole(u.role || 'admin');
        })
        .catch(() => {})
        .finally(() => setProfileLoading(false));
    } else {
      setProfileLoading(false);
    }
  }, []);

  async function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    setStoreError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStoreError('Please upload a valid image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setStoreError('Logo file must be under 2 MB.');
      return;
    }

    const token = getToken();
    if (!token) return;

    setUploadingLogo(true);
    try {
      const res = await uploadStoreLogo(token, file);
      setLogo(res.logo);
      if (res.savedToDisk) {
        toast.success(`Logo saved to ${res.filePath} — click Save Store Settings to update DB`);
      } else {
        toast.info('Logo ready — click Save Store Settings to save in database');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload logo';
      setStoreError(msg);
      toast.error(msg);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveStore(e: FormEvent) {
    e.preventDefault();
    setStoreError('');
    const taxNum = Number(taxRate);
    if (name.trim().length < 2) {
      setStoreError('Store name must be at least 2 characters.');
      setOpenSection('branding');
      return;
    }
    if (Number.isNaN(taxNum) || taxNum < 0 || taxNum > 50) {
      setStoreError('Tax rate must be between 0% and 50%.');
      setOpenSection('billing');
      return;
    }

    const token = getToken();
    if (!token) return;

    setSavingStore(true);
    try {
      await saveStoreSettingsToDB(token, {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        whatsappLink: whatsappLink.trim(),
        googleReviewLink: googleReviewLink.trim(),
        googleRating: googleRating.trim() || '4.8',
        googleReviewCount: googleReviewCount.trim() || '19',
        publicUrl: publicUrl.trim(),
        openingHours: openingHours.trim(),
        storeStatus,
        storeStatusNote: storeStatusNote.trim(),
        autoScheduleEnabled,
        openTime,
        closeTime,
        availableOnZomato,
        zomatoLink: zomatoLink.trim(),
        availableOnSwiggy,
        swiggyLink: swiggyLink.trim(),
        availableOnOwnlly,
        ownllyLink: ownllyLink.trim(),
        availableOnPluxee,
        gstEnabled,
        gstNumber: gstNumber.trim().toUpperCase(),
        fssaiNumber: fssaiNumber.trim(),
        showFssaiOnBill,
        taxRate: taxNum,
        currency,
        logo,
        storeType,
        offers,
      });

      setStoreSaved(true);
      toast.success('Store settings saved to MongoDB');
      setTimeout(() => setStoreSaved(false), 2500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings';
      setStoreError(msg);
      toast.error(msg);
    } finally {
      setSavingStore(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileError('');

    if (username.trim().length < 3) {
      setProfileError('Username must be at least 3 characters.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileError('Please enter a valid email address.');
      return;
    }
    if (newPassword || confirmPassword || currentPassword) {
      if (!currentPassword) {
        setProfileError('Enter your current password to change password.');
        return;
      }
      if (newPassword.length < 6) {
        setProfileError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileError('New password and confirm password do not match.');
        return;
      }
    }

    const token = getToken();
    if (!token) return;

    setSavingProfile(true);
    try {
      const res = await updateProfile(token, {
        username: username.trim(),
        email: email.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setToken(res.token);
      setUsername(res.user.username);
      setEmail(res.user.email || '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      window.dispatchEvent(new Event('pos-profile-updated'));
      setProfileSaved(true);
      toast.success('Profile & login credentials updated');
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      setProfileError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  }

  const activeOffersCount = offers.filter((o) => o.active && o.title.trim()).length;
  const enabledPlatformsCount = [
    availableOnZomato,
    availableOnSwiggy,
    availableOnOwnlly,
    availableOnPluxee,
  ].filter(Boolean).length;

  return (
    <div className="p-4 sm:p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Settings &amp; Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Expand any section below to update store branding, live status, offers, platforms, or billing.
        </p>
      </div>

      {/* Side-by-Side 2-Column Layout on Desktop, Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column: Store Settings Accordions ── */}
        <form onSubmit={handleSaveStore} className="lg:col-span-7 space-y-3.5">
          {storeError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-4 py-3">
              {storeError}
            </div>
          )}
          {storeSaved && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl px-4 py-3 flex items-center gap-2">
              <CheckCircle2 size={14} />
              Store settings saved to database successfully.
            </div>
          )}

          {/* ── 1. Store Profile & Branding ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('branding')}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center flex-shrink-0">
                  <Store size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-800">Store Profile &amp; Branding</div>
                  <div className="text-xs text-slate-400 truncate">
                    Logo, store name, phone, address, hours &amp; workflow mode
                  </div>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={clsx(
                  'text-slate-400 transition-transform duration-200 flex-shrink-0',
                  openSection === 'branding' && 'rotate-180 text-[#0D9488]'
                )}
              />
            </button>

            {openSection === 'branding' && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                {/* Store Type / Size Mode */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Store Size &amp; Workflow Mode
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {([
                      {
                        id: 'small',
                        title: 'Small Shop',
                        desc: '1-person counter / takeaway. Hides Tables & Kitchen.',
                      },
                      {
                        id: 'medium',
                        title: 'Medium Cafe',
                        desc: 'Tables & Dine-In enabled with fast counter billing.',
                      },
                      {
                        id: 'big',
                        title: 'Big Restaurant',
                        desc: 'Full mode: Tables, Order Line & Send to Kitchen.',
                      },
                    ] as { id: StoreType; title: string; desc: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStoreType(opt.id)}
                        className={clsx(
                          'text-left p-3 rounded-xl border transition',
                          storeType === opt.id
                            ? 'bg-[#E6F4F1] border-[#0D9488] ring-1 ring-[#0D9488]'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        )}
                      >
                        <div className="text-xs font-bold text-slate-800">{opt.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Logo Upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">Store Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {logo ? (
                        <img src={logo} alt="Store Logo" className="w-full h-full object-contain p-1" />
                      ) : (
                        <ImageIcon size={22} className="text-slate-300" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold cursor-pointer transition">
                        <Upload size={14} />
                        {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingLogo}
                          onChange={handleLogoChange}
                          className="hidden"
                        />
                      </label>

                      {logo && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogo('');
                            toast.info('Logo removed — click Save Store Settings to apply');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      )}
                      <p className="w-full text-[11px] text-slate-400">
                        PNG, JPG, WebP, or SVG (max 2 MB). Saved in <code>upload/</code>.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Store Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Store Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Chinebadam Cafe"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Store Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {/* Opening Hours */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                    <Clock size={13} className="text-[#0D9488]" />
                    Opening Hours
                  </label>
                  <input
                    type="text"
                    value={openingHours}
                    onChange={(e) => setOpeningHours(e.target.value)}
                    placeholder="e.g. Open Daily: 11:00 AM – 11:00 PM"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* Store Address */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Store Address</label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Shop No, Street, Area, City - PIN"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── 2. Live Store Status & Public Menu Link ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('live')}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={clsx(
                    'w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0',
                    storeStatus === 'open'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-rose-50 text-rose-600'
                  )}
                >
                  <Globe size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">
                      Live Status &amp; Public Menu
                    </span>
                    <span
                      className={clsx(
                        'text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full',
                        storeStatus === 'open'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      )}
                    >
                      {storeStatus === 'open' ? 'Open' : 'Paused'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    Temporary close alert, WhatsApp ordering &amp; shareable menu URL
                  </div>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={clsx(
                  'text-slate-400 transition-transform duration-200 flex-shrink-0',
                  openSection === 'live' && 'rotate-180 text-[#0D9488]'
                )}
              />
            </button>

            {openSection === 'live' && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                {/* Live Store Availability Status */}
                <div
                  className={clsx(
                    'p-3.5 rounded-xl border space-y-2.5 transition',
                    storeStatus === 'open'
                      ? 'bg-emerald-50/60 border-emerald-200/80'
                      : 'bg-rose-50/70 border-rose-200'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle
                        size={14}
                        className={storeStatus === 'open' ? 'text-emerald-600' : 'text-rose-600'}
                      />
                      Live Store Status (Public Menu Alert)
                    </label>
                    <span
                      className={clsx(
                        'text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full',
                        storeStatus === 'open'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      )}
                    >
                      {storeStatus === 'open' ? 'Accepting Orders' : 'Orders Paused'}
                    </span>
                  </div>

                  <select
                    value={storeStatus}
                    onChange={(e) => setStoreStatus(e.target.value as StoreStatus)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium text-slate-800"
                  >
                    <option value="open">Open — Accepting Orders Normally</option>
                    <option value="closed_today">Closed Today</option>
                    <option value="temp_closed">Temporarily Closed</option>
                    <option value="staff_issue">Closed — Staff Issue</option>
                    <option value="high_demand">Paused — High Demand / Kitchen Busy</option>
                    <option value="holiday">Closed — Holiday / Festival</option>
                  </select>

                  {storeStatus !== 'open' && (
                    <input
                      type="text"
                      value={storeStatusNote}
                      onChange={(e) => setStoreStatusNote(e.target.value)}
                      placeholder="Optional note (e.g. Will reopen tomorrow at 11 AM)"
                      className="w-full px-3.5 py-2 text-xs bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  )}
                </div>

                {/* Auto Daily Open & Close Schedule (IST) */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoScheduleEnabled}
                        onChange={(e) => setAutoScheduleEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                      />
                      Auto Open &amp; Close Daily (IST)
                    </label>
                    <span className="text-[11px] font-semibold text-teal-700">
                      {autoScheduleEnabled
                        ? `${formatTime12Hour(openTime)} – ${formatTime12Hour(closeTime)}`
                        : 'Manual only'}
                    </span>
                  </div>

                  <div className={clsx('grid grid-cols-2 gap-3', !autoScheduleEnabled && 'opacity-50')}>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Morning Open Time
                      </label>
                      <input
                        type="time"
                        disabled={!autoScheduleEnabled}
                        value={openTime}
                        onChange={(e) => setOpenTime(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Night Close Time
                      </label>
                      <input
                        type="time"
                        disabled={!autoScheduleEnabled}
                        value={closeTime}
                        onChange={(e) => setCloseTime(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    After <strong>{formatTime12Hour(closeTime)}</strong>, the public menu automatically shows &quot;Store is closed now&quot; and reopens automatically at <strong>{formatTime12Hour(openTime)}</strong> next morning.
                  </p>
                </div>

                {/* WhatsApp Order Link / Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                    <MessageCircle size={13} className="text-[#25D366]" />
                    WhatsApp Order Link or Number
                  </label>
                  <input
                    type="text"
                    value={whatsappLink}
                    onChange={(e) => setWhatsappLink(e.target.value)}
                    placeholder="e.g. https://wa.me/917439682218 or 7439682218"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Used when customers tap &quot;Send Order on WhatsApp&quot;. Falls back to Store Phone if empty.
                  </p>
                </div>

                {/* Public Digital Menu Share Box */}
                <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-teal-900">Public Digital Menu Link</div>
                      <div className="text-[11px] text-teal-700 truncate">
                        {resolvePublicMenuUrl(publicUrl)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const url = resolvePublicMenuUrl(publicUrl);
                          navigator.clipboard?.writeText(url);
                          toast.success('Public menu link copied!');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-800 hover:bg-teal-100 text-xs font-bold transition"
                      >
                        <Copy size={12} />
                        Copy
                      </button>
                      <a
                        href={resolvePublicMenuUrl(publicUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition"
                      >
                        <ExternalLink size={12} />
                        Open
                      </a>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={publicUrl}
                    onChange={(e) => setPublicUrl(e.target.value)}
                    placeholder="https://chinebadam-pos.vercel.app"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-teal-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── 3. Special Offers & Promos ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('offers')}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <Tag size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">Special Offers &amp; Promos</span>
                    {activeOffersCount > 0 && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {activeOffersCount} Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    Side-rail offer cards on desktop &amp; promo strip on mobile
                  </div>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={clsx(
                  'text-slate-400 transition-transform duration-200 flex-shrink-0',
                  openSection === 'offers' && 'rotate-180 text-[#0D9488]'
                )}
              />
            </button>

            {openSection === 'offers' && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Add discounts, combos, or coupon codes shown live on your public menu.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setOffers((prev) => [
                        ...prev,
                        {
                          id: `offer_${Date.now()}`,
                          badge: 'HOT OFFER',
                          title: '',
                          subtitle: '',
                          code: '',
                          discountType: 'percent',
                          discountValue: 10,
                          minOrderAmount: 0,
                          firstOrderOnly: false,
                          active: true,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex-shrink-0"
                  >
                    <Plus size={13} />
                    Add Offer
                  </button>
                </div>

                {offers.length === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    No offers added yet. Click &quot;Add Offer&quot; to create one.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {offers.map((offer, idx) => (
                      <div
                        key={offer.id}
                        className="p-3 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={offer.active}
                              onChange={(e) =>
                                setOffers((prev) =>
                                  prev.map((o, i) =>
                                    i === idx ? { ...o, active: e.target.checked } : o
                                  )
                                )
                              }
                              className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                            />
                            Active
                          </label>
                          <button
                            type="button"
                            onClick={() => setOffers((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition"
                            title="Remove offer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={offer.badge}
                            onChange={(e) =>
                              setOffers((prev) =>
                                prev.map((o, i) =>
                                  i === idx ? { ...o, badge: e.target.value } : o
                                )
                              )
                            }
                            placeholder="Badge (e.g. FLAT 20% OFF)"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-bold uppercase"
                          />
                          <input
                            type="text"
                            value={offer.code || ''}
                            onChange={(e) =>
                              setOffers((prev) =>
                                prev.map((o, i) =>
                                  i === idx ? { ...o, code: e.target.value } : o
                                )
                              )
                            }
                            placeholder="Coupon / Note (e.g. CB20)"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 uppercase"
                          />
                        </div>
                        <input
                          type="text"
                          value={offer.title}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, title: e.target.value } : o
                              )
                            )
                          }
                          placeholder="Offer Headline (e.g. Free Cold Drink on orders above ₹299)"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
                        />
                        <input
                          type="text"
                          value={offer.subtitle}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, subtitle: e.target.value } : o
                              )
                            )
                          }
                          placeholder="Short details (e.g. Valid on WhatsApp direct orders today)"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />

                        {/* Coupon Validation & Discount Rules */}
                        <div className="pt-1.5 border-t border-amber-200/60 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              value={offer.discountType || 'none'}
                              onChange={(e) =>
                                setOffers((prev) =>
                                  prev.map((o, i) =>
                                    i === idx
                                      ? { ...o, discountType: e.target.value as 'none' | 'percent' | 'flat' }
                                      : o
                                  )
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-medium"
                            >
                              <option value="none">Banner Only (No Discount)</option>
                              <option value="percent">% Off Cart</option>
                              <option value="flat">Flat ₹ Off Cart</option>
                            </select>
                            <input
                              type="number"
                              min={0}
                              max={offer.discountType === 'percent' ? 100 : undefined}
                              disabled={!offer.discountType || offer.discountType === 'none'}
                              value={offer.discountValue ?? 0}
                              onChange={(e) =>
                                setOffers((prev) =>
                                  prev.map((o, i) =>
                                    i === idx ? { ...o, discountValue: Number(e.target.value) || 0 } : o
                                  )
                                )
                              }
                              placeholder={offer.discountType === 'percent' ? 'Discount %' : 'Discount ₹'}
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                            <input
                              type="number"
                              min={0}
                              value={offer.minOrderAmount ?? 0}
                              onChange={(e) =>
                                setOffers((prev) =>
                                  prev.map((o, i) =>
                                    i === idx ? { ...o, minOrderAmount: Number(e.target.value) || 0 } : o
                                  )
                                )
                              }
                              placeholder="Min Order (₹)"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                          </div>
                          <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(offer.firstOrderOnly)}
                              onChange={(e) =>
                                setOffers((prev) =>
                                  prev.map((o, i) =>
                                    i === idx ? { ...o, firstOrderOnly: e.target.checked } : o
                                  )
                                )
                              }
                              className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                            />
                            First Order Only (validates customer phone against previous orders)
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── 4. Delivery Platforms & Google Reviews ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('platforms')}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">
                      Platforms &amp; Google Reviews
                    </span>
                    {enabledPlatformsCount > 0 && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                        {enabledPlatformsCount} Enabled
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    Zomato, Swiggy, Ownlly, Pluxee / Sodexo &amp; Google rating badge
                  </div>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={clsx(
                  'text-slate-400 transition-transform duration-200 flex-shrink-0',
                  openSection === 'platforms' && 'rotate-180 text-[#0D9488]'
                )}
              />
            </button>

            {openSection === 'platforms' && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                {/* Platforms */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="text-xs font-bold text-slate-800">Also Available On</div>

                  {/* Zomato */}
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={availableOnZomato}
                        onChange={(e) => setAvailableOnZomato(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                      />
                      Available on Zomato
                    </label>
                    {availableOnZomato && (
                      <input
                        type="url"
                        value={zomatoLink}
                        onChange={(e) => setZomatoLink(e.target.value)}
                        placeholder="https://www.zomato.com/... (optional)"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-400"
                      />
                    )}
                  </div>

                  {/* Swiggy */}
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={availableOnSwiggy}
                        onChange={(e) => setAvailableOnSwiggy(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                      />
                      Available on Swiggy
                    </label>
                    {availableOnSwiggy && (
                      <input
                        type="url"
                        value={swiggyLink}
                        onChange={(e) => setSwiggyLink(e.target.value)}
                        placeholder="https://www.swiggy.com/... (optional)"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    )}
                  </div>

                  {/* Ownlly */}
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={availableOnOwnlly}
                        onChange={(e) => setAvailableOnOwnlly(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Available on Ownlly
                    </label>
                    {availableOnOwnlly && (
                      <input
                        type="url"
                        value={ownllyLink}
                        onChange={(e) => setOwnllyLink(e.target.value)}
                        placeholder="https://ownlly.com/... (optional)"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                    )}
                  </div>

                  {/* Sodexo / Pluxee */}
                  <div className="space-y-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={availableOnPluxee}
                        onChange={(e) => setAvailableOnPluxee(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      Sodexo / Pluxee Available (Meal Card Accepted)
                    </label>
                  </div>
                </div>

                {/* Google Review Link, Rating & Count */}
                <div className="space-y-2.5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                      <Star size={13} className="text-amber-500 fill-amber-400" />
                      Google Review Link (optional)
                    </label>
                    <input
                      type="url"
                      value={googleReviewLink}
                      onChange={(e) => setGoogleReviewLink(e.target.value)}
                      placeholder="https://g.page/r/.../review"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Google Rating
                      </label>
                      <input
                        type="text"
                        value={googleRating}
                        onChange={(e) => setGoogleRating(e.target.value)}
                        placeholder="4.8"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Total Reviews
                      </label>
                      <input
                        type="text"
                        value={googleReviewCount}
                        onChange={(e) => setGoogleReviewCount(e.target.value)}
                        placeholder="19"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── 5. Billing, GST & FSSAI ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('billing')}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
                  <Receipt size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">Billing, GST &amp; FSSAI</span>
                    <span
                      className={clsx(
                        'text-[10px] font-extrabold px-2 py-0.5 rounded-full',
                        gstEnabled ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      {gstEnabled ? `GST ${taxRate}%` : 'GST Off'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    GST toggle, GSTIN, tax %, FSSAI number &amp; currency
                  </div>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={clsx(
                  'text-slate-400 transition-transform duration-200 flex-shrink-0',
                  openSection === 'billing' && 'rotate-180 text-[#0D9488]'
                )}
              />
            </button>

            {openSection === 'billing' && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                {/* Billing Tax Options */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gstEnabled}
                        onChange={(e) => setGstEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                      />
                      Enable GST / Tax on Orders &amp; Bills
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {gstEnabled ? 'GST is active' : 'GST hidden from POS & bills'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={clsx(!gstEnabled && 'opacity-50')}>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Store GST Number (GSTIN)
                      </label>
                      <input
                        type="text"
                        disabled={!gstEnabled}
                        value={gstNumber}
                        onChange={(e) => setGstNumber(e.target.value)}
                        placeholder="e.g. 19ABCDE1234F1Z5"
                        className="w-full px-3.5 py-2 text-sm uppercase bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100"
                      />
                    </div>
                    <div className={clsx(!gstEnabled && 'opacity-50')}>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Default GST / Tax (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.5"
                        disabled={!gstEnabled}
                        required={gstEnabled}
                        value={taxRate}
                        onChange={(e) => setTaxRate(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </div>

                {/* FSSAI & Currency */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Store FSSAI Number
                    </label>
                    <input
                      type="text"
                      value={fssaiNumber}
                      onChange={(e) => setFssaiNumber(e.target.value)}
                      placeholder="e.g. 12824019001234"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showFssaiOnBill}
                        onChange={(e) => setShowFssaiOnBill(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                      />
                      Include FSSAI No. on printed bills by default
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Currency</label>
                    <input
                      type="text"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Global Save Store Settings Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Changes across all sections are saved together.
            </span>
            <button
              type="submit"
              disabled={savingStore || uploadingLogo}
              className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm flex-shrink-0"
            >
              {savingStore ? 'Saving...' : 'Save Store Settings'}
            </button>
          </div>
        </form>

        {/* ── Right Column: Profile & Login Settings ── */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-11 h-11 rounded-full bg-teal-600 text-white font-bold text-base flex items-center justify-center flex-shrink-0">
              {(username || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-800 truncate">
                Profile &amp; Login
              </h2>
              <div className="inline-flex items-center gap-1 text-xs text-teal-700 font-medium capitalize">
                <ShieldCheck size={13} />
                {role} Account
              </div>
            </div>
          </div>

          {profileLoading ? (
            <div className="py-10 flex justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600" />
            </div>
          ) : (
            <>
              {profileError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                  {profileError}
                </div>
              )}
              {profileSaved && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                  <CheckCircle2 size={14} />
                  Profile &amp; login credentials updated.
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Username</label>
                  <div className="relative">
                    <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Login Email</label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Sign in using either your email or username.
                  </p>
                </div>
              </div>

              {/* Change Password Section */}
              <div className="pt-3 border-t border-slate-100 space-y-3.5">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wide">
                    <Lock size={14} className="text-[#0D9488]" />
                    Change Password
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Leave blank to keep your current password.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold transition shadow-sm"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

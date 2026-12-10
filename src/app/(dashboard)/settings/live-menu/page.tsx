'use client';

import { useEffect, useState, FormEvent } from 'react';
import {
  Globe,
  AlertTriangle,
  MessageCircle,
  Copy,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import clsx from 'clsx';
import { useToast } from '@/components/ToastProvider';
import { resolvePublicMenuUrl, type StoreStatus, type MenuTheme } from '@/lib/settings';
import { MENU_COLOR_SCHEMES, type MenuColorScheme } from '@/lib/themeColors';
import { formatTime12Hour } from '@/lib/schedule';
import { useStoreSettings } from '@/lib/useStoreSettings';

export default function LiveMenuSettingsPage() {
  const { settings, saving, error, saved, savePartial } = useStoreSettings();
  const [storeStatus, setStoreStatus] = useState<StoreStatus>(settings.storeStatus);
  const [storeStatusNote, setStoreStatusNote] = useState(settings.storeStatusNote);
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState(settings.autoScheduleEnabled);
  const [openTime, setOpenTime] = useState(settings.openTime);
  const [closeTime, setCloseTime] = useState(settings.closeTime);
  const [whatsappLink, setWhatsappLink] = useState(settings.whatsappLink);
  const [publicUrl, setPublicUrl] = useState(settings.publicUrl);
  const [menuTheme, setMenuTheme] = useState<MenuTheme>(settings.menuTheme || 'theme1');
  const [menuColorScheme, setMenuColorScheme] = useState<MenuColorScheme>(settings.menuColorScheme || 'emerald');

  const toast = useToast();

  useEffect(() => {
    setStoreStatus(settings.storeStatus || 'open');
    setStoreStatusNote(settings.storeStatusNote || '');
    setAutoScheduleEnabled(settings.autoScheduleEnabled !== false);
    setOpenTime(settings.openTime || '11:00');
    setCloseTime(settings.closeTime || '22:00');
    setWhatsappLink(settings.whatsappLink || '');
    setPublicUrl(settings.publicUrl || 'https://chinebadam-pos.vercel.app');
    setMenuTheme(settings.menuTheme === 'theme2' ? 'theme2' : 'theme1');
    setMenuColorScheme(settings.menuColorScheme || (settings.menuTheme === 'theme2' ? 'crimson' : 'emerald'));
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await savePartial({
        storeStatus,
        storeStatusNote: storeStatusNote.trim(),
        autoScheduleEnabled,
        openTime,
        closeTime,
        whatsappLink: whatsappLink.trim(),
        publicUrl: publicUrl.trim(),
        menuTheme,
        menuColorScheme,
      });
      try { localStorage.removeItem('chinebadam_public_menu_cache_v1'); } catch {}
      toast.success('Live status & public menu settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div
          className={clsx(
            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
            storeStatus === 'open' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
          )}
        >
          <Globe size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Live Status &amp; Public Menu</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Control open/close alerts, daily IST auto-schedule, WhatsApp ordering, and your public menu link.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5"
      >
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-4 py-3">
            {error}
          </div>
        )}
        {saved && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 size={14} />
            Live status &amp; menu settings saved.
          </div>
        )}

        {/* Step 1: Choose Color Combination (Applies to Selected Theme) */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              1. Choose Color Combination
            </label>
            <span className="text-[11px] font-semibold text-teal-700">
              {MENU_COLOR_SCHEMES.find((c) => c.id === menuColorScheme)?.name || 'Emerald & Gold'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {MENU_COLOR_SCHEMES.map((scheme) => {
              const active = menuColorScheme === scheme.id;
              return (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => setMenuColorScheme(scheme.id)}
                  className={clsx(
                    'text-left p-3 rounded-xl border-2 transition space-y-2',
                    active
                      ? 'border-[#0D9488] bg-white shadow-sm ring-1 ring-[#0D9488]/30'
                      : 'border-slate-200 bg-white/80 hover:border-slate-300'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {scheme.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 leading-tight">{scheme.name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{scheme.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            This color combination automatically applies to whichever menu theme you select below.
          </p>
        </div>

        {/* Step 2: Public Menu Theme Selector */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              2. Choose Menu Theme Layout
            </label>
            <span className="text-[11px] font-semibold text-teal-700">
              {menuTheme === 'theme2' ? 'Theme 2 Active' : 'Theme 1 Active'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMenuTheme('theme1')}
              className={clsx(
                'text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3',
                menuTheme === 'theme1'
                  ? 'border-[#0D9488] bg-[#E6F4F1]/60 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#14532d] to-[#0f766e] flex-shrink-0 flex items-center justify-center text-white text-xs font-black">
                T1
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Theme 1 — Green Sunburst</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Classic full-width category cards with animated hero &amp; sticky cart.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMenuTheme('theme2')}
              className={clsx(
                'text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3',
                menuTheme === 'theme2'
                  ? 'border-[#991B1B] bg-rose-50/70 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#6B0F1A] to-[#3A050C] border border-amber-300/60 flex-shrink-0 flex items-center justify-center text-amber-300 text-xs font-black">
                T2
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Theme 2 — Crimson Turntable</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Luxury deep-red background with rotating Lazy Susan platter &amp; zoom view.
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Live Store Availability Status */}
        <div
          className={clsx(
            'p-4 rounded-xl border space-y-2.5 transition',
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
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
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
            After <strong>{formatTime12Hour(closeTime)}</strong>, the public menu automatically shows
            &quot;Store is Closed Now&quot; and reopens automatically at{' '}
            <strong>{formatTime12Hour(openTime)}</strong> next morning.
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
        <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/80 space-y-2.5">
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

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Live Status & Menu'}
          </button>
        </div>
      </form>
    </div>
  );
}

'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Sparkles, Star, CheckCircle2 } from 'lucide-react';
import { PlatformBadges } from '@/components/PlatformBadges';
import { useToast } from '@/components/ToastProvider';
import { useStoreSettings } from '@/lib/useStoreSettings';

export default function PlatformsSettingsPage() {
  const { settings, saving, error, saved, savePartial } = useStoreSettings();
  const [availableOnZomato, setAvailableOnZomato] = useState(settings.availableOnZomato);
  const [zomatoLink, setZomatoLink] = useState(settings.zomatoLink);
  const [availableOnSwiggy, setAvailableOnSwiggy] = useState(settings.availableOnSwiggy);
  const [swiggyLink, setSwiggyLink] = useState(settings.swiggyLink);
  const [availableOnOwnlly, setAvailableOnOwnlly] = useState(settings.availableOnOwnlly);
  const [ownllyLink, setOwnllyLink] = useState(settings.ownllyLink);
  const [availableOnPluxee, setAvailableOnPluxee] = useState(settings.availableOnPluxee);
  const [googleReviewLink, setGoogleReviewLink] = useState(settings.googleReviewLink);
  const [googleRating, setGoogleRating] = useState(settings.googleRating);
  const [googleReviewCount, setGoogleReviewCount] = useState(settings.googleReviewCount);

  const toast = useToast();

  useEffect(() => {
    setAvailableOnZomato(Boolean(settings.availableOnZomato));
    setZomatoLink(settings.zomatoLink || '');
    setAvailableOnSwiggy(Boolean(settings.availableOnSwiggy));
    setSwiggyLink(settings.swiggyLink || '');
    setAvailableOnOwnlly(Boolean(settings.availableOnOwnlly));
    setOwnllyLink(settings.ownllyLink || '');
    setAvailableOnPluxee(Boolean(settings.availableOnPluxee));
    setGoogleReviewLink(settings.googleReviewLink || '');
    setGoogleRating(settings.googleRating || '4.8');
    setGoogleReviewCount(settings.googleReviewCount || '19');
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await savePartial({
        availableOnZomato,
        zomatoLink: zomatoLink.trim(),
        availableOnSwiggy,
        swiggyLink: swiggyLink.trim(),
        availableOnOwnlly,
        ownllyLink: ownllyLink.trim(),
        availableOnPluxee,
        googleReviewLink: googleReviewLink.trim(),
        googleRating: googleRating.trim() || '4.8',
        googleReviewCount: googleReviewCount.trim() || '19',
      });
      toast.success('Platforms & Google Review settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save platform settings');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
          <Sparkles size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Platforms &amp; Google Reviews</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Configure Zomato, Swiggy, Ownly, and Pluxee / Sodexo brand badges and your Google rating widget.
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
            Platforms &amp; reviews saved successfully.
          </div>
        )}

        {/* Platforms */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3.5">
          <div className="text-xs font-bold text-slate-800">Also Available On (Public Menu Badges)</div>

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
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-400"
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
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            )}
          </div>

          {/* Ownly */}
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnOwnlly}
                onChange={(e) => setAvailableOnOwnlly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Available on Ownly
            </label>
            {availableOnOwnlly && (
              <input
                type="url"
                value={ownllyLink}
                onChange={(e) => setOwnllyLink(e.target.value)}
                placeholder="https://www.ownly.in/... (optional)"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            )}
          </div>

          {/* Sodexo / Pluxee */}
          <div className="pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnPluxee}
                onChange={(e) => setAvailableOnPluxee(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Pluxee / Sodexo Available (Meal Card Accepted)
            </label>
          </div>

          {(availableOnZomato || availableOnSwiggy || availableOnOwnlly || availableOnPluxee) && (
            <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">Live Brand Badges:</span>
              <PlatformBadges
                size="sm"
                store={{
                  availableOnZomato,
                  availableOnSwiggy,
                  availableOnOwnlly,
                  availableOnPluxee,
                }}
              />
            </div>
          )}
        </div>

        {/* Google Review Link, Rating & Count */}
        <div className="space-y-3">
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">Google Rating</label>
              <input
                type="text"
                value={googleRating}
                onChange={(e) => setGoogleRating(e.target.value)}
                placeholder="4.8"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Total Reviews</label>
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

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Platforms & Reviews'}
          </button>
        </div>
      </form>
    </div>
  );
}

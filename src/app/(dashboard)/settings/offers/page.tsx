'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Tag, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import type { StoreOffer } from '@/lib/settings';
import { useStoreSettings } from '@/lib/useStoreSettings';

export default function OffersSettingsPage() {
  const { settings, saving, error, saved, savePartial } = useStoreSettings();
  const [offers, setOffers] = useState<StoreOffer[]>(settings.offers || []);
  const toast = useToast();

  useEffect(() => {
    setOffers(Array.isArray(settings.offers) ? settings.offers : []);
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await savePartial({ offers });
      toast.success('Offers & coupons saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save offers');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Tag size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Offers &amp; Coupons</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Manage moving promo banners and live cart coupon validation rules.
            </p>
          </div>
        </div>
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
                repeatWithinDays: 0,
                active: true,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-sm"
        >
          <Plus size={14} />
          Add Offer
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-4"
      >
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-4 py-3">
            {error}
          </div>
        )}
        {saved && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 size={14} />
            Offers &amp; coupons saved successfully.
          </div>
        )}

        {offers.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No offers added yet. Click &quot;Add Offer&quot; to create a banner promo or coupon code.
          </div>
        ) : (
          <div className="space-y-3">
            {offers.map((offer, idx) => (
              <div
                key={offer.id}
                className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offer.active}
                      onChange={(e) =>
                        setOffers((prev) =>
                          prev.map((o, i) => (i === idx ? { ...o, active: e.target.checked } : o))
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
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={offer.badge}
                    onChange={(e) =>
                      setOffers((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, badge: e.target.value } : o))
                      )
                    }
                    placeholder="Badge (e.g. FLAT 20% OFF)"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-bold uppercase"
                  />
                  <input
                    type="text"
                    value={offer.code || ''}
                    onChange={(e) =>
                      setOffers((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, code: e.target.value } : o))
                      )
                    }
                    placeholder="Coupon Code (e.g. NEW10)"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 uppercase font-semibold"
                  />
                </div>

                <input
                  type="text"
                  value={offer.title}
                  onChange={(e) =>
                    setOffers((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, title: e.target.value } : o))
                    )
                  }
                  placeholder="Offer Headline (e.g. 10% off on first order)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
                />
                <input
                  type="text"
                  value={offer.subtitle}
                  onChange={(e) =>
                    setOffers((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, subtitle: e.target.value } : o))
                    )
                  }
                  placeholder="Short details (e.g. Valid on WhatsApp direct orders today)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                />

                {/* Coupon Validation & Discount Rules */}
                <div className="pt-2 border-t border-amber-200/60 space-y-2">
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
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-medium"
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
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-slate-100 disabled:text-slate-400"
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
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(offer.firstOrderOnly)}
                        onChange={(e) =>
                          setOffers((prev) =>
                            prev.map((o, i) =>
                              i === idx
                                ? {
                                    ...o,
                                    firstOrderOnly: e.target.checked,
                                    repeatWithinDays: e.target.checked ? 0 : o.repeatWithinDays,
                                  }
                                : o
                            )
                          )
                        }
                        className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                      />
                      First Order Only (validates customer phone against previous orders)
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Number(offer.repeatWithinDays || 0) > 0}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? {
                                      ...o,
                                      repeatWithinDays: e.target.checked ? 7 : 0,
                                      firstOrderOnly: e.target.checked ? false : o.firstOrderOnly,
                                    }
                                  : o
                              )
                            )
                          }
                          className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                        />
                        Repeat Order Only — ordered within last
                      </label>
                      {Number(offer.repeatWithinDays || 0) > 0 && (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={offer.repeatWithinDays ?? 7}
                            onChange={(e) =>
                              setOffers((prev) =>
                                prev.map((o, i) =>
                                  i === idx
                                    ? { ...o, repeatWithinDays: Math.max(1, Number(e.target.value) || 7) }
                                    : o
                                )
                              )
                            }
                            className="w-16 px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold text-center"
                          />
                          <span className="text-[11px] text-slate-500 font-medium">days</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Offers & Coupons'}
          </button>
        </div>
      </form>
    </div>
  );
}

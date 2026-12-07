'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Receipt, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';
import { useToast } from '@/components/ToastProvider';
import { useStoreSettings } from '@/lib/useStoreSettings';

export default function BillingSettingsPage() {
  const { settings, saving, error, setError, saved, savePartial } = useStoreSettings();
  const [gstEnabled, setGstEnabled] = useState(settings.gstEnabled);
  const [gstNumber, setGstNumber] = useState(settings.gstNumber);
  const [taxRate, setTaxRate] = useState(String(settings.taxRate));
  const [fssaiNumber, setFssaiNumber] = useState(settings.fssaiNumber);
  const [showFssaiOnBill, setShowFssaiOnBill] = useState(settings.showFssaiOnBill);
  const [currency, setCurrency] = useState(settings.currency);

  const toast = useToast();

  useEffect(() => {
    setGstEnabled(settings.gstEnabled !== false);
    setGstNumber(settings.gstNumber || '');
    setTaxRate(String(settings.taxRate ?? 5));
    setFssaiNumber(settings.fssaiNumber || '');
    setShowFssaiOnBill(settings.showFssaiOnBill !== false);
    setCurrency(settings.currency || 'INR (₹)');
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const taxNum = Number(taxRate);
    if (Number.isNaN(taxNum) || taxNum < 0 || taxNum > 50) {
      setError('Tax rate must be between 0% and 50%.');
      return;
    }
    try {
      await savePartial({
        gstEnabled,
        gstNumber: gstNumber.trim().toUpperCase(),
        taxRate: taxNum,
        fssaiNumber: fssaiNumber.trim(),
        showFssaiOnBill,
        currency: currency.trim() || 'INR (₹)',
      });
      toast.success('Billing & tax settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save billing settings');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
          <Receipt size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Billing, GST &amp; FSSAI</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Configure GST billing rules, GSTIN, FSSAI license display, and currency.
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
            Billing &amp; tax settings saved successfully.
          </div>
        )}

        {/* Billing Tax Options */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3.5">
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

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Billing & Tax'}
          </button>
        </div>
      </form>
    </div>
  );
}

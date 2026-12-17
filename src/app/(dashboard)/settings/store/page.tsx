'use client';

import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import { Store, Upload, Trash2, Image as ImageIcon, Clock, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';
import { useToast } from '@/components/ToastProvider';
import { getToken } from '@/lib/auth';
import { uploadStoreLogo, type StoreType } from '@/lib/settings';
import { useStoreSettings } from '@/lib/useStoreSettings';
import OrderBridgeQR from '@/components/OrderBridgeQR';

export default function StoreProfileSettingsPage() {
  const { settings, saving, error, setError, saved, savePartial } = useStoreSettings();
  const [name, setName] = useState(settings.name);
  const [phone, setPhone] = useState(settings.phone);
  const [openingHours, setOpeningHours] = useState(settings.openingHours);
  const [address, setAddress] = useState(settings.address);
  const [logo, setLogo] = useState(settings.logo);
  const [storeType, setStoreType] = useState<StoreType>(settings.storeType);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const toast = useToast();

  useEffect(() => {
    setName(settings.name);
    setPhone(settings.phone);
    setOpeningHours(settings.openingHours || '');
    setAddress(settings.address);
    setLogo(settings.logo);
    setStoreType(settings.storeType);
  }, [settings]);

  async function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo file must be under 2 MB.');
      return;
    }

    const token = getToken();
    if (!token) return;

    setUploadingLogo(true);
    try {
      const res = await uploadStoreLogo(token, file);
      setLogo(res.logo);
      if (res.savedToDisk) {
        toast.success(`Logo saved to ${res.filePath} — click Save Changes to update DB`);
      } else {
        toast.info('Logo ready — click Save Changes to save in database');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload logo';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Store name must be at least 2 characters.');
      return;
    }
    try {
      await savePartial({
        name: name.trim(),
        phone: phone.trim(),
        openingHours: openingHours.trim(),
        address: address.trim(),
        logo,
        storeType,
      });
      toast.success('Store profile saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save store profile');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center flex-shrink-0">
          <Store size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Store Profile &amp; Branding</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Update your logo, store name, contact details, opening hours, and workflow mode.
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
            Store profile saved successfully.
          </div>
        )}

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
                    toast.info('Logo removed — click Save Changes to apply');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                >
                  <Trash2 size={13} />
                  Remove
                </button>
              )}
              <p className="w-full text-[11px] text-slate-400">
                PNG, JPG, WebP, or SVG (max 2 MB).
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
            Opening Hours (Display Text)
          </label>
          <input
            type="text"
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            placeholder="e.g. Open Daily: 11:00 AM – 10:00 PM"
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

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingLogo}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-bold transition shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Store Profile'}
          </button>
        </div>
      </form>

      <OrderBridgeQR />
    </div>
  );
}
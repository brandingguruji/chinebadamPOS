'use client';

import { useState, useEffect } from 'react';
import { Printer, X, FileText, Receipt, Maximize2, Minimize2 } from 'lucide-react';
import { loadStoreSettings } from '@/lib/settings';
import clsx from 'clsx';

export interface ReceiptData {
  orderNumber: string;
  date: string;
  orderType: string;
  tableNumber?: number;
  customerName?: string;
  paymentMethod: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  taxRate: number;
  tax: number;
  total: number;
  orderDate?: string;
  deliveryDate?: string;
  peopleCount?: number;
  advancePaid?: number;
  balanceDue?: number;
}

interface ThermalReceiptModalProps {
  receipt: ReceiptData | null;
  onClose: () => void;
}

export function ThermalReceiptModal({ receipt, onClose }: ThermalReceiptModalProps) {
  const [billFormat, setBillFormat] = useState<'thermal' | 'fullpage'>('thermal');
  const [includeFssai, setIncludeFssai] = useState<boolean>(true);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<boolean>(false);

  useEffect(() => {
    if (receipt) {
      const s = loadStoreSettings();
      setIncludeFssai(Boolean(s.showFssaiOnBill));
      setLogoError(false);
    }
  }, [receipt]);

  if (!receipt) return null;

  const store = loadStoreSettings();
  const showGst = Boolean(store.gstEnabled) && Number(store.taxRate || 0) > 0 && Number(receipt.taxRate || 0) > 0;
  const showFssai = includeFssai && Boolean(store.fssaiNumber);
  const showLogo = Boolean(store.logo) && !logoError;

  const displayTax = showGst ? Number(receipt.tax || 0) : 0;
  const displayTotal = showGst
    ? Number(receipt.total || 0)
    : Number(receipt.subtotal || receipt.total || 0);

  function handlePrint() {
    window.print();
  }

  return (
    <div
      className={clsx(
        'fixed inset-0 z-[80] bg-slate-900/50 flex items-center justify-center',
        isFullScreen ? 'p-0' : 'p-3 sm:p-4'
      )}
    >
      {/* Dynamic @page rule matching selected print format */}
      <style>{`
        @media print {
          @page {
            size: ${billFormat === 'thermal' ? '58mm auto' : 'A4 portrait'};
            margin: ${billFormat === 'thermal' ? '0' : '10mm'};
          }
        }
      `}</style>

      <div
        className={clsx(
          'bg-white shadow-2xl w-full overflow-hidden flex flex-col transition-all',
          isFullScreen
            ? 'h-[100dvh] max-h-[100dvh] max-w-none rounded-none'
            : billFormat === 'fullpage'
            ? 'max-w-3xl max-h-[92dvh] rounded-2xl'
            : 'max-w-sm max-h-[92dvh] rounded-2xl'
        )}
      >
        {/* Modal Top Bar */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-800">Bill Preview &amp; Print</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsFullScreen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              title={isFullScreen ? 'Exit Full Screen' : 'Full Screen View'}
            >
              {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span className="hidden sm:inline">{isFullScreen ? 'Exit Full' : 'Full Screen'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close preview"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Format Switcher + FSSAI Checkbox Controls */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          {/* Thermal vs Full Page Switch */}
          <div className="inline-flex bg-slate-200/70 p-0.5 rounded-xl">
            <button
              type="button"
              onClick={() => setBillFormat('thermal')}
              className={clsx(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition',
                billFormat === 'thermal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <Receipt size={13} />
              Thermal (58mm)
            </button>
            <button
              type="button"
              onClick={() => setBillFormat('fullpage')}
              className={clsx(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition',
                billFormat === 'fullpage'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <FileText size={13} />
              Full Page (A4)
            </button>
          </div>

          {/* FSSAI Checkbox */}
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeFssai}
              onChange={(e) => setIncludeFssai(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
            />
            Include FSSAI No.
            {!store.fssaiNumber && (
              <span className="text-[10px] font-normal text-slate-400">(not set)</span>
            )}
          </label>
        </div>

        {/* Scrollable Receipt Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 flex justify-center items-start">
          {billFormat === 'thermal' ? (
            /* ── THERMAL 58MM RECEIPT ── */
            <div
              id="thermal-receipt"
              className={clsx(
                'bg-white text-black font-mono leading-[1.35] shadow-sm border border-slate-200 transition-all',
                isFullScreen
                  ? 'w-full max-w-md p-6 text-sm rounded-xl'
                  : 'w-[58mm] p-3 text-[11px]'
              )}
            >
              {/* Header: Logo + Store Name + Address + GST (if enabled) + FSSAI (if checked) */}
              <div className="text-center mb-2">
                {showLogo && (
                  <img
                    src={store.logo}
                    alt={store.name}
                    onError={() => setLogoError(true)}
                    className={clsx(
                      'object-contain mx-auto mb-1 grayscale',
                      isFullScreen ? 'w-16 h-16' : 'w-12 h-12'
                    )}
                  />
                )}
                <div
                  className={clsx(
                    'font-bold uppercase tracking-wide',
                    isFullScreen ? 'text-lg' : 'text-[14px]'
                  )}
                >
                  {store.name}
                </div>
                {store.address && (
                  <div
                    className={clsx(
                      'whitespace-pre-line mt-0.5',
                      isFullScreen ? 'text-xs' : 'text-[10px]'
                    )}
                  >
                    {store.address}
                  </div>
                )}
                {store.phone && (
                  <div className={isFullScreen ? 'text-xs' : 'text-[10px]'}>Ph: {store.phone}</div>
                )}
                {showGst && store.gstNumber && (
                  <div
                    className={clsx(
                      'font-semibold mt-0.5',
                      isFullScreen ? 'text-xs' : 'text-[10px]'
                    )}
                  >
                    GSTIN: {store.gstNumber}
                  </div>
                )}
                {showFssai && (
                  <div className={clsx('font-semibold', isFullScreen ? 'text-xs' : 'text-[10px]')}>
                    FSSAI: {store.fssaiNumber}
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Order Meta */}
              <div className={clsx('space-y-0.5', isFullScreen ? 'text-xs' : 'text-[10px]')}>
                <div className="flex justify-between">
                  <span>Bill: {receipt.orderNumber}</span>
                  <span>{receipt.orderType}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date: {receipt.date}</span>
                  {receipt.tableNumber ? <span>Table #{receipt.tableNumber}</span> : null}
                </div>
                {receipt.customerName && receipt.customerName !== 'Walk-in' && (
                  <div>Cust: {receipt.customerName}</div>
                )}
                {receipt.orderDate && <div>Order Date: {receipt.orderDate}</div>}
                {receipt.deliveryDate && <div>Delivery: {receipt.deliveryDate}</div>}
                {receipt.peopleCount ? <div>People: {receipt.peopleCount} pax</div> : null}
                <div>Pay: {receipt.paymentMethod}</div>
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Column Headers */}
              <div
                className={clsx(
                  'flex justify-between font-bold pb-1',
                  isFullScreen ? 'text-xs' : 'text-[10px]'
                )}
              >
                <span className="flex-1">ITEM</span>
                <span className="w-8 text-center">QTY</span>
                <span className="w-16 text-right">AMT</span>
              </div>

              {/* Items */}
              <div className="space-y-1.5">
                {receipt.items.map((item, idx) => (
                  <div
                    key={idx}
                    className={clsx(
                      'flex justify-between items-start',
                      isFullScreen ? 'text-xs' : 'text-[10px]'
                    )}
                  >
                    <span className="flex-1 pr-1 break-words">{item.name}</span>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <span className="w-16 text-right">
                      {(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Totals */}
              <div className={clsx('space-y-1', isFullScreen ? 'text-xs' : 'text-[10px]')}>
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{Number(receipt.subtotal || 0).toFixed(2)}</span>
                </div>
                {showGst && (
                  <div className="flex justify-between">
                    <span>GST ({receipt.taxRate}%)</span>
                    <span>₹{displayTax.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-dashed border-black my-1.5" />
                <div
                  className={clsx(
                    'flex justify-between font-bold',
                    isFullScreen ? 'text-base' : 'text-[13px]'
                  )}
                >
                  <span>TOTAL</span>
                  <span>₹{displayTotal.toFixed(2)}</span>
                </div>
                {receipt.advancePaid !== undefined && (
                  <>
                    <div className="flex justify-between">
                      <span>Advance Paid</span>
                      <span>₹{Number(receipt.advancePaid || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>Balance Due</span>
                      <span>₹{Number(receipt.balanceDue ?? 0).toFixed(2)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="border-t border-dashed border-black my-2.5" />

              <div className={clsx('text-center', isFullScreen ? 'text-xs' : 'text-[10px]')}>
                <div>Thank you! Visit again</div>
              </div>
            </div>
          ) : (
            /* ── FULL PAGE (A4) INVOICE BILL ── */
            <div
              id="fullpage-receipt"
              className="w-full max-w-[210mm] bg-white text-slate-900 p-6 sm:p-8 shadow-md border border-slate-200 rounded-xl space-y-6"
            >
              {/* Top Store & Invoice Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-800 pb-5">
                <div className="flex items-start gap-4">
                  {showLogo && (
                    <img
                      src={store.logo}
                      alt={store.name}
                      onError={() => setLogoError(true)}
                      className="w-16 h-16 object-contain rounded-xl border border-slate-200 p-1"
                    />
                  )}
                  <div>
                    <h1 className="text-2xl font-extrabold uppercase tracking-tight text-slate-900">
                      {store.name}
                    </h1>
                    {store.address && (
                      <p className="text-xs text-slate-600 whitespace-pre-line mt-1 max-w-xs">
                        {store.address}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-700 mt-1.5">
                      {store.phone && <span>Phone: {store.phone}</span>}
                      {showGst && store.gstNumber && (
                        <span className="font-semibold">GSTIN: {store.gstNumber}</span>
                      )}
                      {showFssai && (
                        <span className="font-semibold">FSSAI No: {store.fssaiNumber}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-black uppercase tracking-wider text-teal-700">
                    {showGst ? 'Tax Invoice' : 'Bill / Invoice'}
                  </div>
                  <div className="text-sm font-bold text-slate-800 mt-1">
                    Bill No: {receipt.orderNumber}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Date: {receipt.date}</div>
                  <div className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    {receipt.orderType}
                    {receipt.tableNumber ? ` · Table #${receipt.tableNumber}` : ''}
                  </div>
                </div>
              </div>

              {/* Customer & Event/Order Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Billed To
                  </div>
                  <div className="text-sm font-bold text-slate-800">
                    {receipt.customerName || 'Walk-in Customer'}
                  </div>
                  {receipt.peopleCount ? (
                    <div className="text-slate-600">Total Guests: {receipt.peopleCount} pax</div>
                  ) : null}
                </div>
                <div className="space-y-1 sm:text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Order Details
                  </div>
                  <div className="font-semibold text-slate-800">
                    Payment Mode: {receipt.paymentMethod}
                  </div>
                  {receipt.orderDate && (
                    <div className="text-slate-600">Order Date: {receipt.orderDate}</div>
                  )}
                  {receipt.deliveryDate && (
                    <div className="text-slate-600 font-semibold">
                      Delivery: {receipt.deliveryDate}
                    </div>
                  )}
                </div>
              </div>

              {/* Full Itemized Table */}
              <div className="overflow-hidden border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white text-left">
                      <th className="px-4 py-2.5 font-semibold w-10">#</th>
                      <th className="px-4 py-2.5 font-semibold">Item Description</th>
                      <th className="px-4 py-2.5 font-semibold text-center w-16">Qty</th>
                      <th className="px-4 py-2.5 font-semibold text-right w-24">Rate (₹)</th>
                      <th className="px-4 py-2.5 font-semibold text-right w-28">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receipt.items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                        <td className="px-4 py-2.5 text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{item.name}</td>
                        <td className="px-4 py-2.5 text-center font-medium text-slate-700">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {Number(item.unitPrice || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                          {(Number(item.unitPrice || 0) * item.quantity).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary Box */}
              <div className="flex justify-end">
                <div className="w-full sm:w-72 space-y-2 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-800">
                      ₹{Number(receipt.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                  {showGst && (
                    <div className="flex justify-between text-slate-600">
                      <span>GST ({receipt.taxRate}%)</span>
                      <span className="font-semibold text-slate-800">₹{displayTax.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-300">
                    <span>Grand Total</span>
                    <span>₹{displayTotal.toFixed(2)}</span>
                  </div>
                  {receipt.advancePaid !== undefined && (
                    <>
                      <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                        <span>Advance Paid</span>
                        <span>₹{Number(receipt.advancePaid || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-rose-700 font-extrabold">
                        <span>Balance Due</span>
                        <span>₹{Number(receipt.balanceDue ?? 0).toFixed(2)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div>Thank you for dining with {store.name}! Visit again.</div>
                <div className="text-[11px] text-slate-400">Computer-generated bill</div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Bar: Full Screen Checkbox + Print / Close Buttons */}
        <div className="px-4 pt-2.5 pb-1 border-t border-slate-100 bg-white flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isFullScreen}
              onChange={(e) => setIsFullScreen(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
            />
            Full Screen Bill
          </label>
          <span className="text-[11px] text-slate-400">
            {billFormat === 'thermal' ? '58mm Thermal' : 'A4 Full Page'}
          </span>
        </div>
        <div className="p-3 grid grid-cols-2 gap-2 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold shadow-sm"
          >
            <Printer size={14} />
            {billFormat === 'thermal' ? 'Print Thermal (58mm)' : 'Print Full Page (A4)'}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { buildWhatsAppBillUrl, type BillShareOrder } from '@/lib/whatsappBill';

export default function WhatsAppBillButton({ order }: { order: BillShareOrder }) {
  const waUrl = buildWhatsAppBillUrl(order);

  // Only render when a valid phone number is present
  if (!waUrl) return null;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
    >
      Share Bill (WA)
    </a>
  );
}

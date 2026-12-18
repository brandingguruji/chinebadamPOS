export type BillShareOrder = {
  orderNumber?: string | number;
  _id?: string;
  customerName?: string;
  phone?: string;
  customerPhone?: string;
  itemsSummary?: string;
  items?: Array<{ name: string; qty?: number; quantity?: number; price?: number }>;
  total?: number;
  partnerPrice?: number | null;
  channel?: string;
};

export function formatIndianPhoneForWhatsApp(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export function buildWhatsAppBillUrl(
  order: BillShareOrder,
  storeName = 'Chinebadam'
): string | null {
  const phone = formatIndianPhoneForWhatsApp(order.phone || order.customerPhone);
  if (!phone) return null;

  const orderId = order.orderNumber || order._id?.slice(-6) || 'N/A';
  const amount = order.total ?? order.partnerPrice ?? 0;

  const itemLines =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
          .map((item) => {
            const qty = item.qty ?? item.quantity ?? 1;
            const lineTotal = item.price ? ` - ₹${item.price * qty}` : '';
            return `• ${qty}x ${item.name}${lineTotal}`;
          })
          .join('\n')
      : order.itemsSummary || 'Order bill';

  const message = [
    `*${storeName}*`,
    `Order #${orderId}`,
    order.customerName ? `Customer: ${order.customerName}` : null,
    '',
    itemLines,
    '',
    `*Total: ₹${Number(amount).toFixed(2)}*`,
    '',
    'Thank you for ordering with us!',
  ]
    .filter((line) => line !== null)
    .join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

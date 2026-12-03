import { CustomerModel } from '@/lib/models';

const GENERIC_NAMES = new Set(['walk-in', 'walkin', 'online customer', 'online', 'guest', 'customer', '']);

export function normalizePhone(raw?: string): string {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function extractNameAndPhone(rawName?: string, rawPhone?: string): { name: string; phone: string } {
  let name = String(rawName ?? '').trim();
  let phone = String(rawPhone ?? '').trim();

  // If phone is embedded in name like "Pallabi (+919647491724)" or "Rahul 9876543210"
  if (!phone && name) {
    const parenMatch = name.match(/\(([+\d\s-]{7,})\)/);
    if (parenMatch) {
      phone = parenMatch[1].trim();
      name = name.replace(parenMatch[0], '').trim();
    } else {
      const digitsOnly = name.replace(/[^\d]/g, '');
      if (digitsOnly.length >= 10 && /^[+\d\s-]+$/.test(name)) {
        phone = name;
        name = `Customer ${digitsOnly.slice(-4)}`;
      }
    }
  }

  return { name, phone };
}

export async function upsertCustomerFromOrder(params: {
  name?: string;
  phone?: string;
  amount: number;
  source: 'POS' | 'Bulk' | 'Website';
  visitDate?: Date;
}) {
  const { name, phone } = extractNameAndPhone(params.name, params.phone);
  const normPhone = normalizePhone(phone);
  const cleanName = name.trim();
  const isGeneric = GENERIC_NAMES.has(cleanName.toLowerCase());

  // Skip anonymous walk-ins with no phone number
  if (isGeneric && !normPhone) {
    return null;
  }

  const displayName = !isGeneric ? cleanName : `Customer ${normPhone.slice(-4)}`;
  const amount = Math.max(0, Number(params.amount) || 0);
  const visitDate = params.visitDate || new Date();

  // Find existing customer by normalized 10-digit phone or exact case-insensitive name
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let existing: any = null;
  if (normPhone) {
    const regex = new RegExp(`${normPhone}$`);
    existing = await CustomerModel.findOne({ phone: { $regex: regex } });
    if (!existing) {
      const allWithPhone = await CustomerModel.find({ phone: { $ne: '' } });
      existing = allWithPhone.find((c) => normalizePhone(c.phone) === normPhone) || null;
    }
  }
  if (!existing && !isGeneric) {
    const escaped = displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    existing = await CustomerModel.findOne({ name: { $regex: new RegExp(`^${escaped}$`, 'i') } });
  }

  if (existing) {
    const nextSources = Array.from(new Set([...(existing.sources || []), params.source]));
    existing.totalOrders = Number(existing.totalOrders || 0) + 1;
    existing.totalSpent = parseFloat((Number(existing.totalSpent || 0) + amount).toFixed(2));
    existing.sources = nextSources;
    if (phone && !existing.phone) existing.phone = phone;
    if (!isGeneric && existing.name.startsWith('Customer ')) existing.name = displayName;
    if (!existing.lastVisit || new Date(visitDate) > new Date(existing.lastVisit)) {
      existing.lastVisit = visitDate;
    }
    await existing.save();
    return existing;
  }

  return CustomerModel.create({
    name: displayName,
    phone: phone || '—',
    email: '',
    totalOrders: 1,
    totalSpent: parseFloat(amount.toFixed(2)),
    sources: [params.source],
    lastVisit: visitDate,
  });
}

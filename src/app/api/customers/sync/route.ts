import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { serializeDoc } from '@/lib/seed';
import { BulkOrderModel, OrderModel, CustomerModel } from '@/lib/models';
import { verifyToken } from '@/lib/jwt';
import { extractNameAndPhone, normalizePhone } from '@/lib/customers';

async function requireAuth(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    return await verifyToken(authHeader.slice(7));
  } catch {
    return null;
  }
}

const GENERIC_NAMES = new Set(['walk-in', 'walkin', 'online customer', 'online', 'guest', 'customer', '']);

export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectDB();

    const [bulkOrders, normalOrders, existingCustomers] = await Promise.all([
      BulkOrderModel.find({ status: { $ne: 'Cancelled' } }).lean(),
      OrderModel.find().lean(),
      CustomerModel.find().lean(),
    ]);

    // Aggregate all orders by normalized phone (or lowercased name if no phone)
    type Agg = {
      name: string;
      phone: string;
      totalOrders: number;
      totalSpent: number;
      sources: Set<string>;
      lastVisit: Date;
    };

    const aggMap = new Map<string, Agg>();

    const addRecord = (
      rawName: string | undefined,
      rawPhone: string | undefined,
      amount: number,
      source: 'Bulk' | 'POS' | 'Website',
      dateVal?: string | Date
    ) => {
      const { name, phone } = extractNameAndPhone(rawName, rawPhone);
      const normPhone = normalizePhone(phone);
      const isGeneric = GENERIC_NAMES.has(name.toLowerCase());
      if (isGeneric && !normPhone) return;

      const key = normPhone ? `p:${normPhone}` : `n:${name.toLowerCase()}`;
      const visit = dateVal ? new Date(dateVal) : new Date();
      const safeVisit = Number.isNaN(visit.getTime()) ? new Date() : visit;

      const existing = aggMap.get(key);
      if (existing) {
        existing.totalOrders += 1;
        existing.totalSpent = parseFloat((existing.totalSpent + (Number(amount) || 0)).toFixed(2));
        existing.sources.add(source);
        if (phone && !existing.phone) existing.phone = phone;
        if (!isGeneric && existing.name.startsWith('Customer ')) existing.name = name;
        if (safeVisit > existing.lastVisit) existing.lastVisit = safeVisit;
      } else {
        aggMap.set(key, {
          name: !isGeneric ? name : `Customer ${normPhone.slice(-4)}`,
          phone: phone || '—',
          totalOrders: 1,
          totalSpent: parseFloat((Number(amount) || 0).toFixed(2)),
          sources: new Set([source]),
          lastVisit: safeVisit,
        });
      }
    };

    for (const b of bulkOrders) {
      addRecord(b.customerName, b.phone, Number(b.totalPrice || 0), 'Bulk', b.createdAt || b.orderDate);
    }

    for (const o of normalOrders) {
      const src = o.sourceQueryNumber ? 'Website' : 'POS';
      addRecord(o.customerName, undefined, Number(o.total || 0), src, o.createdAt);
    }

    let syncedCount = 0;
    for (const [, agg] of aggMap.entries()) {
      const normPhone = normalizePhone(agg.phone);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let match: any = null;
      if (normPhone) {
        match = existingCustomers.find((c) => normalizePhone(c.phone) === normPhone) || null;
      }
      if (!match) {
        match =
          existingCustomers.find(
            (c) => String(c.name || '').trim().toLowerCase() === agg.name.toLowerCase()
          ) || null;
      }

      if (match) {
        const mergedSources = Array.from(new Set([...(match.sources || []), ...Array.from(agg.sources)]));
        await CustomerModel.findByIdAndUpdate(match._id, {
          name: match.name || agg.name,
          phone: match.phone && match.phone !== '—' ? match.phone : agg.phone,
          totalOrders: Math.max(Number(match.totalOrders || 0), agg.totalOrders),
          totalSpent: Math.max(Number(match.totalSpent || 0), agg.totalSpent),
          sources: mergedSources,
          lastVisit: agg.lastVisit,
        });
      } else {
        await CustomerModel.create({
          name: agg.name,
          phone: agg.phone,
          email: '',
          totalOrders: agg.totalOrders,
          totalSpent: agg.totalSpent,
          sources: Array.from(agg.sources),
          lastVisit: agg.lastVisit,
        });
      }
      syncedCount++;
    }

    const updatedList = await CustomerModel.find().sort({ lastVisit: -1, createdAt: -1 }).lean();
    return NextResponse.json({
      syncedCount,
      customers: updatedList.map(serializeDoc),
    });
  } catch (err) {
    console.error('Customer sync error:', err);
    return NextResponse.json({ error: 'Failed to sync customers from orders' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

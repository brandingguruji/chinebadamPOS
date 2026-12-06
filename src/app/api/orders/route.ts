import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { serializeDoc } from '@/lib/seed';
import { OrderModel, TableModel, DishModel, StoreSettingsModel } from '@/lib/models';
import { verifyToken } from '@/lib/jwt';
import { upsertCustomerFromOrder } from '@/lib/customers';

async function requireAuth(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    return await verifyToken(authHeader.slice(7));
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status');
  const dateParam = searchParams.get('date');
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const conditions: any[] = [];
  if (statusParam) {
    conditions.push({ status: { $in: statusParam.split(',') } });
  }

  const parseISTDayStart = (s: string) => {
    const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00.000+05:30`);
  };
  const parseISTDayEnd = (s: string) => {
    const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return new Date(`${m[1]}-${m[2]}-${m[3]}T23:59:59.999+05:30`);
  };

  let rangeStart: Date | null = null;
  let rangeEnd: Date | null = null;

  if (fromParam || toParam) {
    if (fromParam) rangeStart = parseISTDayStart(fromParam);
    if (toParam) rangeEnd = parseISTDayEnd(toParam);
  } else if (dateParam && dateParam !== 'all') {
    if (dateParam.startsWith('range:')) {
      const [, fStr, tStr] = dateParam.split(':');
      if (fStr) rangeStart = parseISTDayStart(fStr);
      if (tStr) rangeEnd = parseISTDayEnd(tStr);
    } else {
      rangeStart = parseISTDayStart(dateParam);
      rangeEnd = parseISTDayEnd(dateParam);
    }
  }

  if (rangeStart || rangeEnd) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dateCond: Record<string, any> = {};
    if (rangeStart) dateCond.$gte = rangeStart;
    if (rangeEnd) dateCond.$lte = rangeEnd;
    conditions.push({
      $or: [{ createdAt: dateCond }, { date: dateCond }],
    });
  }

  const query = conditions.length > 0 ? { $and: conditions } : {};
  const docs = await OrderModel.find(query).sort({ createdAt: -1 }).lean();
  return NextResponse.json(docs.map(serializeDoc));
}

export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectDB();
    const { tableId, items, paymentMethod, status, customerName, orderType, paymentStatus, pickupTime } = await request.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'At least one item is required' }, { status: 400 });
    }

    let resolvedTableId = 'takeaway';
    let resolvedTableNumber = 0;

    if (tableId && tableId !== 'takeaway') {
      const table = await TableModel.findById(tableId);
      if (!table) {
        return NextResponse.json({ error: 'Selected table not found' }, { status: 404 });
      }
      resolvedTableId = String(table._id);
      resolvedTableNumber = table.number;
      await TableModel.findByIdAndUpdate(tableId, { status: 'Occupied' });
    }

    const allDishes = await DishModel.find();
    const enrichedItems = items.map((item: { dishId: string; quantity: number; unitPrice?: number; dishName?: string }) => {
      const dish = allDishes.find((d) => String(d._id) === item.dishId);
      return {
        dishId: item.dishId,
        dishName: item.dishName ?? dish?.name ?? 'Unknown',
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice ?? dish?.price ?? 0),
      };
    });

    const subtotal = parseFloat(
      enrichedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0).toFixed(2)
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storeSettings: any = await StoreSettingsModel.findOne({ key: 'store_settings' }).lean();
    const gstEnabled = storeSettings?.gstEnabled !== undefined ? Boolean(storeSettings.gstEnabled) : true;
    const taxRate = gstEnabled ? Number(storeSettings?.taxRate ?? 5) : 0;
    const tax = parseFloat(((subtotal * taxRate) / 100).toFixed(2));
    const donation = 0;
    const total = parseFloat((subtotal + tax + donation).toFixed(2));

    const count = await OrderModel.countDocuments();
    const orderNumber = `#F${String(count + 27).padStart(4, '0')}`;

    const created = await OrderModel.create({
      orderNumber,
      tableId: resolvedTableId,
      tableNumber: resolvedTableNumber,
      orderType: orderType ?? (resolvedTableId === 'takeaway' ? 'Take Away' : 'Dine In'),
      customerName: customerName?.trim() || 'Walk-in',
      status: status ?? 'InKitchen',
      paymentStatus: paymentStatus ?? 'Paid',
      pickupTime: pickupTime ?? '',
      items: enrichedItems,
      subtotal,
      tax,
      donation,
      total,
      paymentMethod: paymentMethod ?? 'Cash',
    });

    await upsertCustomerFromOrder({
      name: customerName,
      amount: total,
      source: 'POS',
    }).catch((err) => console.error('Customer upsert (POS) error:', err));

    return NextResponse.json(serializeDoc(created), { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

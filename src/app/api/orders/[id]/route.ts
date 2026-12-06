import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { serializeDoc } from '@/lib/seed';
import { OrderModel } from '@/lib/models';
import { verifyToken } from '@/lib/jwt';

async function requireAuth(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    return await verifyToken(authHeader.slice(7));
  } catch {
    return null;
  }
}

function parseOrderDate(raw: unknown): Date | null {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  // Date-only format YYYY-MM-DD -> store as 12:00 PM IST so UTC/IST timezone never shifts the day
  const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    return new Date(`${ymd[1]}-${ymd[2]}-${ymd[3]}T12:00:00.000+05:30`);
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await connectDB();
  const doc = await OrderModel.findById(params.id);
  if (!doc) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json(serializeDoc(doc));
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    await connectDB();
    const existing = await OrderModel.findById(params.id);
    if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const body = await request.json();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = { ...body };
    let parsedCustomDate: Date | null = null;

    if (body.createdAt || body.date) {
      const d = parseOrderDate(body.createdAt ?? body.date);
      if (!d) {
        return NextResponse.json({ error: 'Invalid order date' }, { status: 400 });
      }
      parsedCustomDate = d;
      delete updateData.createdAt;
      delete updateData.date;
    }

    const prevTotal = Number(existing.total || 0);
    const reason = String(body.editReason ?? '').trim();

    if (body.total !== undefined) {
      const newTotal = Number(body.total);
      if (Number.isNaN(newTotal) || newTotal < 0) {
        return NextResponse.json({ error: 'Total amount must be 0 or greater' }, { status: 400 });
      }
      if (Math.abs(newTotal - prevTotal) > 0.001) {
        if (reason.length < 3) {
          return NextResponse.json(
            { error: 'Please provide a reason for changing the order price.' },
            { status: 400 }
          );
        }
        if (existing.originalTotal === undefined || existing.originalTotal === null) {
          updateData.originalTotal = prevTotal;
        }
      }
      updateData.total = parseFloat(newTotal.toFixed(2));
      if (body.subtotal === undefined) {
        updateData.subtotal = parseFloat(Math.max(0, newTotal - Number(existing.tax || 0)).toFixed(2));
      }
    }

    if (reason) {
      updateData.editReason = reason;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateOp: Record<string, any> = { $set: updateData };
    if (reason) {
      updateOp.$push = {
        editHistory: {
          reason,
          previousTotal: prevTotal,
          newTotal: updateData.total !== undefined ? updateData.total : prevTotal,
          editedAt: new Date(),
        },
      };
    }

    let updated = await OrderModel.findByIdAndUpdate(params.id, updateOp, { new: true });
    if (!updated) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    // Bypass Mongoose's immutable `createdAt` constraint by updating MongoDB directly
    if (parsedCustomDate) {
      await OrderModel.collection.updateOne(
        { _id: existing._id },
        { $set: { createdAt: parsedCustomDate, date: parsedCustomDate } }
      );
      updated = await OrderModel.findById(params.id);
    }

    return NextResponse.json(serializeDoc(updated));
  } catch (err) {
    console.error('Order PUT error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await connectDB();
  const deleted = await OrderModel.findByIdAndDelete(params.id);
  if (!deleted) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ message: 'Order deleted' });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

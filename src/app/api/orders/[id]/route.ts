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
    let hasCustomDate = false;

    if (body.createdAt) {
      const parsedDate = new Date(body.createdAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: 'Invalid order date' }, { status: 400 });
      }
      updateData.createdAt = parsedDate;
      updateData.date = parsedDate;
      updateData.updatedAt = new Date();
      hasCustomDate = true;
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

    const updated = await OrderModel.findByIdAndUpdate(params.id, updateOp, {
      new: true,
      timestamps: !hasCustomDate,
    });
    if (!updated) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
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

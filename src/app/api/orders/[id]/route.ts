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

    const updated = await OrderModel.findByIdAndUpdate(
      params.id,
      { $set: updateData },
      { new: true, timestamps: !hasCustomDate }
    );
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

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ensureSeeded, serializeDoc } from '@/lib/seed';
import {
  UserModel,
  StockModel,
  DishModel,
  CategoryModel,
  TableModel,
} from '@/lib/models';
import { verifyToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(authHeader.slice(7));
    await connectDB();
    await ensureSeeded();

    const userDoc =
      (await UserModel.findById(payload.userId)
        .select('username email role')
        .lean()
        .catch(() => null)) ||
      (await UserModel.findOne({ username: payload.username })
        .select('username email role')
        .lean());

    if (!userDoc) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const [rawStocks, rawDishes, rawCategories, rawTables] = await Promise.all([
      StockModel.find().sort({ quantity: 1, name: 1 }).lean(),
      DishModel.find().sort({ createdAt: -1 }).lean(),
      CategoryModel.find().sort({ name: 1 }).lean(),
      TableModel.find().sort({ number: 1 }).lean(),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const u: any = userDoc;

    return NextResponse.json({
      user: {
        id: String(u._id),
        username: u.username,
        email: u.email || '',
        role: u.role,
      },
      stocks: rawStocks.map(serializeDoc),
      dishes: rawDishes.map(serializeDoc),
      categories: rawCategories.map(serializeDoc),
      tables: rawTables.map(serializeDoc),
    });
  } catch (err) {
    console.error('Admin bootstrap GET error:', err);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

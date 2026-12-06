import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { OrderModel, TableModel, OrderQueryModel, AnalyticsEventModel } from '@/lib/models';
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

function getISTDateString(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function buildDateRangeQuery(dateParam: string | null) {
  if (!dateParam || dateParam === 'all') return {};
  const parts = dateParam.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return {};
  const [y, m, d] = parts;
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
  return {
    $or: [
      { createdAt: { $gte: start, $lt: end } },
      { date: { $gte: start, $lt: end } },
    ],
  };
}

export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get('date');

  // Build last 7 days list (YYYY-MM-DD in IST)
  const last7Dates: string[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const dt = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    last7Dates.push(getISTDateString(dt));
  }
  // Use 8-day buffer so UTC/IST boundary never drops an order in the 7-day window
  const eightDaysAgo = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
  const isWithinLast7 = Boolean(dateParam && last7Dates.includes(dateParam));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let orders: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let analyticsEvents: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let orderQueries: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let recentOrders: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let recentAnalytics: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let recentQueries: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let tables: any[] = [];

  if (isWithinLast7 && dateParam) {
    // Fast path (Today / Yesterday / last 7 days): only 4 DB queries total instead of 7!
    [recentOrders, tables, recentAnalytics, recentQueries] = await Promise.all([
      OrderModel.find({
        $or: [{ createdAt: { $gte: eightDaysAgo } }, { date: { $gte: eightDaysAgo } }],
      })
        .select('status paymentStatus total totalAmount createdAt date')
        .lean(),
      TableModel.find().select('status').lean(),
      AnalyticsEventModel.find({ date: { $in: last7Dates } })
        .select('type date visitorId')
        .lean(),
      OrderQueryModel.find({ createdAt: { $gte: eightDaysAgo } })
        .select('createdAt')
        .lean(),
    ]);

    orders = recentOrders.filter((o) => {
      const dt = o.createdAt || o.date;
      return dt && getISTDateString(new Date(dt)) === dateParam;
    });
    analyticsEvents = recentAnalytics.filter((e) => e.date === dateParam);
    orderQueries = recentQueries.filter(
      (q) => q.createdAt && getISTDateString(new Date(q.createdAt)) === dateParam
    );
  } else {
    // Custom older date or All Time
    const orderQuery = buildDateRangeQuery(dateParam);
    const analyticsFilter = dateParam && dateParam !== 'all' ? { date: dateParam } : {};

    [orders, tables, analyticsEvents, orderQueries, recentAnalytics, recentOrders, recentQueries] =
      await Promise.all([
        OrderModel.find(orderQuery)
          .select('status paymentStatus total totalAmount createdAt date')
          .lean(),
        TableModel.find().select('status').lean(),
        AnalyticsEventModel.find(analyticsFilter).select('type date visitorId').lean(),
        OrderQueryModel.find(orderQuery).select('createdAt').lean(),
        AnalyticsEventModel.find({ date: { $in: last7Dates } })
          .select('type date visitorId')
          .lean(),
        OrderModel.find({ createdAt: { $gte: eightDaysAgo } })
          .select('status paymentStatus createdAt')
          .lean(),
        OrderQueryModel.find({ createdAt: { $gte: eightDaysAgo } })
          .select('createdAt')
          .lean(),
      ]);
  }

  const activeStatuses = ['InKitchen', 'WaitList', 'Ready'];
  const totalOrders = orders.length;
  const paidOrders = orders.filter((o) => o.status === 'Served' && o.paymentStatus !== 'Unpaid');
  const totalRevenue = paidOrders.reduce(
    (sum, o) => sum + Number(o.total || o.totalAmount || 0),
    0
  );
  const activeOrders = orders.filter((o) => activeStatuses.includes(o.status)).length;
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'Occupied').length;

  // Analytics metrics for selected period
  const visitEvents = analyticsEvents.filter((e) => e.type === 'visit');
  const waEvents = analyticsEvents.filter((e) => e.type === 'whatsapp_query');
  const uniqueVisitorSet = new Set(
    visitEvents.map((e) => String(e.visitorId || '')).filter(Boolean)
  );
  const clientVisits = visitEvents.length;
  const uniqueVisitors = uniqueVisitorSet.size || clientVisits;
  const whatsappQueries = Math.max(waEvents.length, orderQueries.length);
  const clientsBought = paidOrders.length;

  // Daily breakdown for last 7 days
  const dailyAnalytics = last7Dates.map((dayStr) => {
    const dayVisits = recentAnalytics.filter((e) => e.date === dayStr && e.type === 'visit');
    const dayUnique = new Set(dayVisits.map((e) => String(e.visitorId || '')).filter(Boolean)).size;
    const dayWaEvents = recentAnalytics.filter(
      (e) => e.date === dayStr && e.type === 'whatsapp_query'
    ).length;
    const dayQueries = recentQueries.filter(
      (q) => q.createdAt && getISTDateString(new Date(q.createdAt)) === dayStr
    ).length;
    const dayBought = recentOrders.filter(
      (o) =>
        o.createdAt &&
        getISTDateString(new Date(o.createdAt)) === dayStr &&
        o.status === 'Served' &&
        o.paymentStatus !== 'Unpaid'
    ).length;

    return {
      date: dayStr,
      visits: dayVisits.length,
      uniqueVisitors: dayUnique || dayVisits.length,
      whatsappQueries: Math.max(dayWaEvents, dayQueries),
      ordersBought: dayBought,
    };
  });

  return NextResponse.json({
    totalOrders,
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    activeOrders,
    totalTables,
    occupiedTables,
    clientVisits,
    uniqueVisitors,
    whatsappQueries,
    clientsBought,
    dailyAnalytics,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

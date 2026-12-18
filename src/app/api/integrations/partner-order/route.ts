import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let cachedClient: MongoClient | null = null;

async function getDb() {
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable');
  }
  if (!cachedClient) {
    cachedClient = new MongoClient(uri);
    await cachedClient.connect();
  }
  return cachedClient.db();
}

function detectChannel(packageName: string, title: string, text: string): string {
  const hay = `${packageName} ${title} ${text}`.toLowerCase();
  if (hay.includes('zomato')) return 'Zomato';
  if (hay.includes('swiggy')) return 'Swiggy';
  if (hay.includes('ownly')) return 'Ownly';
  return packageName === 'sms.inbox' ? 'SMS' : 'Partner';
}

function extractOrderId(text: string): string | null {
  const match = text.match(/(?:order\s*(?:id|no|#)?\s*[:#-]?\s*)([A-Z0-9-]{4,20})/i);
  return match ? match[1].toUpperCase() : null;
}

function extractAmount(text: string): number | null {
  const match = text.match(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);
  if (!match) return null;
  const val = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(val) ? val : null;
}

function buildDedupeKey(payload: {
  channel: string;
  packageName: string;
  title: string;
  text: string;
  externalOrderId: string | null;
  timestamp: number;
}) {
  if (payload.externalOrderId) {
    return `${payload.packageName}:${payload.externalOrderId}`;
  }
  const dayBucket = new Date(payload.timestamp).toISOString().slice(0, 10);
  const raw = `${payload.packageName}|${payload.title.trim()}|${payload.text.trim()}|${dayBucket}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const expectedSecret = process.env.PARTNER_WEBHOOK_SECRET;
    const rawHeader =
      req.headers.get('x-webhook-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
      '';

    if (!expectedSecret) {
      return NextResponse.json(
        { error: 'Server missing PARTNER_WEBHOOK_SECRET' },
        { status: 500 }
      );
    }

    const cleanHeader = rawHeader.trim();
    const cleanExpected = expectedSecret.trim();

    if (cleanHeader !== cleanExpected) {
      console.warn('[Partner Order 401 Debug]', {
        hasHeader: Boolean(rawHeader),
        rawLen: rawHeader.length,
        trimmedLen: cleanHeader.length,
        expectedLen: cleanExpected.length,
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const packageName = String(body.packageName || '').trim();
    const title = String(body.title || '').trim();
    const text = String(body.text || '').trim();
    const timestamp = Number(body.timestamp) || Date.now();

    const combinedText = `${title} ${text}`;
    const channel = detectChannel(packageName, title, text);
    const externalOrderId = extractOrderId(combinedText);
    const partnerPrice = extractAmount(combinedText);

    const dedupeKey = buildDedupeKey({
      channel,
      packageName,
      title,
      text,
      externalOrderId,
      timestamp,
    });

    const db = await getDb();
    const ordersCollection = db.collection('orders');

    const existing = await ordersCollection.findOne({ dedupeKey });
    if (existing) {
      return NextResponse.json(
        {
          ok: true,
          duplicate: true,
          message: 'Order already exists in DB, skipped',
          orderId: existing._id,
          dedupeKey,
        },
        { status: 200 }
      );
    }

    const newOrder = {
      source: 'partner_bridge',
      importType: packageName === 'sms.inbox' ? 'sms_import' : 'notification',
      channel,
      packageName,
      externalOrderId,
      dedupeKey,
      title,
      text,
      itemsSummary: text || title || 'Imported partner order',
      status: 'pending',
      partnerPrice,
      posMenuPrice: null,
      total: partnerPrice ?? 0,
      receivedAt: new Date(timestamp),
      createdAt: new Date(),
    };

    const result = await ordersCollection.insertOne(newOrder);

    return NextResponse.json(
      {
        ok: true,
        duplicate: false,
        message: 'New order saved to DB',
        orderId: result.insertedId,
        channel,
        partnerPrice,
        dedupeKey,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Partner Order Webhook Error]', error);
    return NextResponse.json(
      { error: 'Failed to process partner order' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: '/api/integrations/partner-order',
    status: 'ready',
  });
}

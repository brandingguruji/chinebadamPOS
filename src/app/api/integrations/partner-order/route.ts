import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const expectedSecret = process.env.PARTNER_WEBHOOK_SECRET;
    const authHeader =
      req.headers.get('x-webhook-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    if (!expectedSecret) {
      return NextResponse.json(
        { error: 'Server missing PARTNER_WEBHOOK_SECRET' },
        { status: 500 }
      );
    }

    if (authHeader !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { channel, title, text, packageName, timestamp } = body;

    // TODO: Persist the order into your MongoDB / POS orders collection
    console.log('[Partner Order Received]', {
      channel,
      title,
      text,
      packageName,
      timestamp,
    });

    return NextResponse.json(
      {
        ok: true,
        message: 'Order received by Chinebadam POS',
        receivedAt: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Partner Order Webhook Error]', error);
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: '/api/integrations/partner-order',
    status: 'ready',
  });
}

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { AnalyticsEventModel } from '@/lib/models';

function isLocalHost(request: NextRequest): boolean {
  const host = (request.headers.get('host') || '').toLowerCase();
  const origin = (request.headers.get('origin') || '').toLowerCase();
  const combined = `${host} ${origin}`;
  return (
    combined.includes('localhost') ||
    combined.includes('127.0.0.1') ||
    combined.includes('[::1]') ||
    /(?:^|[:/])192\.168\./.test(combined) ||
    /(?:^|[:/])10\.\d+\./.test(combined)
  );
}

function getISTDateString(d = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${day}`;
}

export async function POST(request: NextRequest) {
  try {
    if (isLocalHost(request)) {
      return NextResponse.json({ ok: true, skipped: 'local' }, { status: 200 });
    }

    await connectDB();
    const body = await request.json().catch(() => ({}));
    const type = body.type === 'whatsapp_query' ? 'whatsapp_query' : 'visit';
    const visitorId = String(body.visitorId ?? '').trim().slice(0, 64);
    const path = String(body.path ?? '/').trim().slice(0, 120);
    const rawDate = String(body.date ?? '').trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getISTDateString();

    await AnalyticsEventModel.create({
      type,
      date,
      visitorId,
      path,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('Public analytics POST error:', err);
    return NextResponse.json({ error: 'Failed to record analytics' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

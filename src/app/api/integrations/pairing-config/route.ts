import { NextResponse } from 'next/server';

export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://chinebadam-pos.vercel.app');

  const secret = (process.env.PARTNER_WEBHOOK_SECRET || '').trim();

  return NextResponse.json({
    webhookUrl: `${baseUrl.replace(/\/$/, '')}/api/integrations/partner-order`,
    secret,
    allowedPackages: [
      'com.application.zomato',
      'in.swiggy.android',
      'com.ownly.store',
    ],
  });
}

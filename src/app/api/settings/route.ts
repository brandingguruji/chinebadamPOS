import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { StoreSettingsModel } from '@/lib/models';
import { verifyToken } from '@/lib/jwt';
import { DEFAULT_SETTINGS } from '@/lib/settings';
import { VALID_COLOR_SCHEMES, type MenuColorScheme } from '@/lib/themeColors';

async function requireAuth(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    return await verifyToken(authHeader.slice(7));
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    await connectDB();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const doc: any = await StoreSettingsModel.findOne({ key: 'store_settings' }).lean();
    if (!doc) {
      return NextResponse.json(DEFAULT_SETTINGS);
    }
    return NextResponse.json({
      name: doc.name ?? DEFAULT_SETTINGS.name,
      logo: doc.logo ?? '',
      address: doc.address ?? '',
      phone: doc.phone ?? '',
      whatsappLink: doc.whatsappLink ?? '',
      googleReviewLink: doc.googleReviewLink ?? '',
      googleRating: doc.googleRating ?? '4.8',
      googleReviewCount: doc.googleReviewCount ?? '19',
      publicUrl: doc.publicUrl ?? DEFAULT_SETTINGS.publicUrl,
      openingHours: doc.openingHours ?? '',
      storeStatus: doc.storeStatus ?? 'open',
      storeStatusNote: doc.storeStatusNote ?? '',
      autoScheduleEnabled: doc.autoScheduleEnabled !== undefined ? Boolean(doc.autoScheduleEnabled) : true,
      openTime: doc.openTime ?? '11:00',
      closeTime: doc.closeTime ?? '22:00',
      availableOnZomato: Boolean(doc.availableOnZomato),
      zomatoLink: doc.zomatoLink ?? '',
      availableOnSwiggy: Boolean(doc.availableOnSwiggy),
      swiggyLink: doc.swiggyLink ?? '',
      availableOnOwnlly: Boolean(doc.availableOnOwnlly),
      ownllyLink: doc.ownllyLink ?? '',
      availableOnPluxee: Boolean(doc.availableOnPluxee),
      gstEnabled: doc.gstEnabled !== undefined ? Boolean(doc.gstEnabled) : true,
      gstNumber: doc.gstNumber ?? '',
      fssaiNumber: doc.fssaiNumber ?? '',
      showFssaiOnBill: doc.showFssaiOnBill !== undefined ? Boolean(doc.showFssaiOnBill) : true,
      taxRate: doc.taxRate !== undefined ? Number(doc.taxRate) : DEFAULT_SETTINGS.taxRate,
      currency: doc.currency ?? DEFAULT_SETTINGS.currency,
      storeType:
        doc.storeType === 'small' || doc.storeType === 'medium' || doc.storeType === 'big'
          ? doc.storeType
          : DEFAULT_SETTINGS.storeType,
      menuTheme: doc.menuTheme === 'theme2' ? 'theme2' : 'theme1',
      menuColorScheme: VALID_COLOR_SCHEMES.includes(doc.menuColorScheme as MenuColorScheme)
        ? doc.menuColorScheme
        : doc.menuTheme === 'theme2'
        ? 'crimson'
        : 'emerald',
      offers: Array.isArray(doc.offers) ? doc.offers : [],
    });
  } catch (err) {
    console.error('Settings GET error:', err);
    return NextResponse.json(DEFAULT_SETTINGS);
  }
}

export async function PUT(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectDB();
    const body = await request.json();

    const name = String(body.name ?? DEFAULT_SETTINGS.name).trim();
    const taxRate = Number(body.taxRate ?? DEFAULT_SETTINGS.taxRate);
    const storeType =
      body.storeType === 'small' || body.storeType === 'medium' || body.storeType === 'big'
        ? body.storeType
        : DEFAULT_SETTINGS.storeType;

    if (name.length < 2) {
      return NextResponse.json({ error: 'Store name must be at least 2 characters' }, { status: 400 });
    }
    if (Number.isNaN(taxRate) || taxRate < 0 || taxRate > 50) {
      return NextResponse.json({ error: 'Tax rate must be between 0% and 50%' }, { status: 400 });
    }

    const updatePayload = {
      key: 'store_settings',
      name,
      logo: String(body.logo ?? ''),
      address: String(body.address ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
      whatsappLink: String(body.whatsappLink ?? '').trim(),
      googleReviewLink: String(body.googleReviewLink ?? '').trim(),
      googleRating: String(body.googleRating ?? '4.8').trim() || '4.8',
      googleReviewCount: String(body.googleReviewCount ?? '19').trim() || '19',
      publicUrl: String(body.publicUrl ?? DEFAULT_SETTINGS.publicUrl).trim(),
      openingHours: String(body.openingHours ?? '').trim(),
      storeStatus: String(body.storeStatus ?? 'open').trim() || 'open',
      storeStatusNote: String(body.storeStatusNote ?? '').trim(),
      autoScheduleEnabled: body.autoScheduleEnabled !== undefined ? Boolean(body.autoScheduleEnabled) : true,
      openTime: String(body.openTime ?? '11:00').trim() || '11:00',
      closeTime: String(body.closeTime ?? '22:00').trim() || '22:00',
      availableOnZomato: Boolean(body.availableOnZomato),
      zomatoLink: String(body.zomatoLink ?? '').trim(),
      availableOnSwiggy: Boolean(body.availableOnSwiggy),
      swiggyLink: String(body.swiggyLink ?? '').trim(),
      availableOnOwnlly: Boolean(body.availableOnOwnlly),
      ownllyLink: String(body.ownllyLink ?? '').trim(),
      availableOnPluxee: Boolean(body.availableOnPluxee),
      gstEnabled: body.gstEnabled !== undefined ? Boolean(body.gstEnabled) : true,
      gstNumber: String(body.gstNumber ?? '').trim().toUpperCase(),
      fssaiNumber: String(body.fssaiNumber ?? '').trim(),
      showFssaiOnBill: body.showFssaiOnBill !== undefined ? Boolean(body.showFssaiOnBill) : true,
      taxRate,
      currency: String(body.currency ?? DEFAULT_SETTINGS.currency).trim() || DEFAULT_SETTINGS.currency,
      storeType,
      menuTheme: body.menuTheme === 'theme2' ? 'theme2' : 'theme1',
      menuColorScheme: VALID_COLOR_SCHEMES.includes(body.menuColorScheme as MenuColorScheme)
        ? body.menuColorScheme
        : body.menuTheme === 'theme2'
        ? 'crimson'
        : 'emerald',
      offers: Array.isArray(body.offers)
        ? body.offers
            .filter((o: { title?: string }) => String(o?.title ?? '').trim().length > 0)
            .map((o: {
              id?: string;
              title?: string;
              subtitle?: string;
              badge?: string;
              code?: string;
              discountType?: string;
              discountValue?: number | string;
              minOrderAmount?: number | string;
              firstOrderOnly?: boolean;
              repeatWithinDays?: number | string;
              active?: boolean;
            }, idx: number) => {
              const dType =
                o.discountType === 'percent' || o.discountType === 'flat' ? o.discountType : 'none';
              const dVal = Math.max(0, Number(o.discountValue) || 0);
              const minAmt = Math.max(0, Number(o.minOrderAmount) || 0);
              return {
                id: String(o.id || `offer_${Date.now()}_${idx}`),
                title: String(o.title ?? '').trim(),
                subtitle: String(o.subtitle ?? '').trim(),
                badge: String(o.badge ?? 'OFFER').trim().toUpperCase() || 'OFFER',
                code: String(o.code ?? '').trim().toUpperCase(),
                discountType: dType,
                discountValue: dType === 'percent' ? Math.min(100, dVal) : dVal,
                minOrderAmount: minAmt,
                firstOrderOnly: Boolean(o.firstOrderOnly),
                repeatWithinDays: Boolean(o.firstOrderOnly) ? 0 : Math.max(0, Math.floor(Number(o.repeatWithinDays) || 0)),
                active: o.active !== false,
              };
            })
        : [],
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saved: any = await StoreSettingsModel.findOneAndUpdate(
      { key: 'store_settings' },
      { $set: updatePayload },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({
      name: saved.name,
      logo: saved.logo ?? '',
      address: saved.address ?? '',
      phone: saved.phone ?? '',
      whatsappLink: saved.whatsappLink ?? '',
      googleReviewLink: saved.googleReviewLink ?? '',
      googleRating: saved.googleRating ?? '4.8',
      googleReviewCount: saved.googleReviewCount ?? '19',
      publicUrl: saved.publicUrl ?? DEFAULT_SETTINGS.publicUrl,
      openingHours: saved.openingHours ?? '',
      storeStatus: saved.storeStatus ?? 'open',
      storeStatusNote: saved.storeStatusNote ?? '',
      autoScheduleEnabled: saved.autoScheduleEnabled !== undefined ? Boolean(saved.autoScheduleEnabled) : true,
      openTime: saved.openTime ?? '11:00',
      closeTime: saved.closeTime ?? '22:00',
      availableOnZomato: Boolean(saved.availableOnZomato),
      zomatoLink: saved.zomatoLink ?? '',
      availableOnSwiggy: Boolean(saved.availableOnSwiggy),
      swiggyLink: saved.swiggyLink ?? '',
      availableOnOwnlly: Boolean(saved.availableOnOwnlly),
      ownllyLink: saved.ownllyLink ?? '',
      availableOnPluxee: Boolean(saved.availableOnPluxee),
      gstEnabled: saved.gstEnabled !== undefined ? Boolean(saved.gstEnabled) : true,
      gstNumber: saved.gstNumber ?? '',
      fssaiNumber: saved.fssaiNumber ?? '',
      showFssaiOnBill: saved.showFssaiOnBill !== undefined ? Boolean(saved.showFssaiOnBill) : true,
      taxRate: Number(saved.taxRate ?? 5),
      currency: saved.currency ?? 'INR (₹)',
      storeType: saved.storeType ?? 'big',
      menuTheme: saved.menuTheme === 'theme2' ? 'theme2' : 'theme1',
      menuColorScheme: VALID_COLOR_SCHEMES.includes(saved.menuColorScheme as MenuColorScheme)
        ? saved.menuColorScheme
        : saved.menuTheme === 'theme2'
        ? 'crimson'
        : 'emerald',
      offers: Array.isArray(saved.offers) ? saved.offers : [],
    });
  } catch (err) {
    console.error('Settings PUT error:', err);
    return NextResponse.json({ error: 'Failed to save store settings' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

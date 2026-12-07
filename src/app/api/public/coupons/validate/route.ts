import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { StoreSettingsModel, CustomerModel, OrderModel, BulkOrderModel } from '@/lib/models';
import { normalizePhone } from '@/lib/customers';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const rawCode = String(body.code ?? '').trim().toUpperCase();
    const subtotal = Math.max(0, Number(body.subtotal) || 0);
    const rawPhone = String(body.phone ?? '').trim();

    if (!rawCode) {
      return NextResponse.json({ valid: false, error: 'Please enter a coupon code.' }, { status: 400 });
    }
    if (subtotal <= 0) {
      return NextResponse.json({ valid: false, error: 'Add items to your cart before applying a coupon.' }, { status: 400 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const settings: any = await StoreSettingsModel.findOne({ key: 'store_settings' }).lean();
    const offers = Array.isArray(settings?.offers) ? settings.offers : [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const offer = offers.find(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (o: any) => o && o.active !== false && String(o.code ?? '').trim().toUpperCase() === rawCode
    );

    if (!offer) {
      return NextResponse.json(
        { valid: false, error: `Coupon "${rawCode}" is invalid or expired.` },
        { status: 404 }
      );
    }

    const minOrderAmount = Math.max(0, Number(offer.minOrderAmount) || 0);
    if (minOrderAmount > 0 && subtotal < minOrderAmount) {
      return NextResponse.json(
        {
          valid: false,
          error: `Add ₹${(minOrderAmount - subtotal).toFixed(0)} more (min order ₹${minOrderAmount}) to use ${rawCode}.`,
        },
        { status: 400 }
      );
    }

    // Check first-order-only rule (also auto-detected for legacy offers mentioning "first order" if not explicitly configured)
    const isFirstOrderOnly =
      offer.firstOrderOnly === true ||
      (offer.firstOrderOnly === undefined &&
        /first\s*order/i.test(`${offer.title || ''} ${offer.subtitle || ''}`));

    if (isFirstOrderOnly) {
      const normPhone = normalizePhone(rawPhone);
      if (normPhone.length < 10) {
        return NextResponse.json(
          {
            valid: false,
            error: `Enter your 10-digit phone number above to validate first-order coupon ${rawCode}.`,
          },
          { status: 400 }
        );
      }

      const phoneRegex = new RegExp(`${normPhone}$`);
      const [existingCustomer, existingOrder, existingBulk] = await Promise.all([
        CustomerModel.findOne({ phone: { $regex: phoneRegex }, totalOrders: { $gt: 0 } }).lean(),
        OrderModel.findOne({ customerName: { $regex: normPhone } }).lean(),
        BulkOrderModel.findOne({ phone: { $regex: phoneRegex }, status: { $ne: 'Cancelled' } }).lean(),
      ]);

      if (existingCustomer || existingOrder || existingBulk) {
        return NextResponse.json(
          {
            valid: false,
            error: `Coupon ${rawCode} is valid for first-time customers only.`,
          },
          { status: 400 }
        );
      }
    }

    // Check repeat-order-within-X-days rule (also auto-detected for legacy offers mentioning "repeat order" + "week")
    let repeatWithinDays = Math.max(0, Math.floor(Number(offer.repeatWithinDays) || 0));
    if (
      !isFirstOrderOnly &&
      repeatWithinDays === 0 &&
      offer.repeatWithinDays === undefined &&
      /repeat\s*order/i.test(`${offer.title || ''} ${offer.subtitle || ''}`) &&
      /week|7\s*day/i.test(`${offer.title || ''} ${offer.subtitle || ''}`)
    ) {
      repeatWithinDays = 7;
    }

    if (!isFirstOrderOnly && repeatWithinDays > 0) {
      const normPhone = normalizePhone(rawPhone);
      if (normPhone.length < 10) {
        return NextResponse.json(
          {
            valid: false,
            error: `Enter your 10-digit phone number above to validate repeat-order coupon ${rawCode}.`,
          },
          { status: 400 }
        );
      }

      const cutoffDate = new Date(Date.now() - repeatWithinDays * 24 * 60 * 60 * 1000);
      const phoneRegex = new RegExp(`${normPhone}$`);

      const [recentCustomer, recentOrder, recentBulk] = await Promise.all([
        CustomerModel.findOne({
          phone: { $regex: phoneRegex },
          totalOrders: { $gt: 0 },
          lastVisit: { $gte: cutoffDate },
        }).lean(),
        OrderModel.findOne({
          customerName: { $regex: normPhone },
          $or: [{ createdAt: { $gte: cutoffDate } }, { date: { $gte: cutoffDate } }],
        }).lean(),
        BulkOrderModel.findOne({
          phone: { $regex: phoneRegex },
          status: { $ne: 'Cancelled' },
          createdAt: { $gte: cutoffDate },
        }).lean(),
      ]);

      if (!recentCustomer && !recentOrder && !recentBulk) {
        return NextResponse.json(
          {
            valid: false,
            error: `Coupon ${rawCode} is valid only for repeat orders within ${repeatWithinDays} days of your last order.`,
          },
          { status: 400 }
        );
      }
    }

    // Calculate discount (supports configured discountType/discountValue, plus smart fallback for legacy offers)
    let discountType: 'none' | 'percent' | 'flat' =
      offer.discountType === 'percent' || offer.discountType === 'flat' ? offer.discountType : 'none';
    let discountValue = Math.max(0, Number(offer.discountValue) || 0);

    if (discountType === 'none' && discountValue === 0) {
      const text = `${offer.title || ''} ${offer.badge || ''} ${offer.subtitle || ''}`;
      const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
      const flatMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*off/i);
      if (pctMatch) {
        discountType = 'percent';
        discountValue = Math.min(100, Number(pctMatch[1]) || 0);
      } else if (flatMatch) {
        discountType = 'flat';
        discountValue = Number(flatMatch[1]) || 0;
      }
    }

    let discount = 0;
    if (discountType === 'percent' && discountValue > 0) {
      discount = Math.min(subtotal, parseFloat(((subtotal * discountValue) / 100).toFixed(2)));
    } else if (discountType === 'flat' && discountValue > 0) {
      discount = Math.min(subtotal, parseFloat(discountValue.toFixed(2)));
    }

    const finalTotal = Math.max(0, parseFloat((subtotal - discount).toFixed(2)));

    return NextResponse.json({
      valid: true,
      code: rawCode,
      title: offer.title || rawCode,
      discountType,
      discountValue,
      minOrderAmount,
      firstOrderOnly: isFirstOrderOnly,
      repeatWithinDays,
      discount,
      finalTotal,
    });
  } catch (err) {
    console.error('Coupon validate error:', err);
    return NextResponse.json({ valid: false, error: 'Failed to validate coupon.' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

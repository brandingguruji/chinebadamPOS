import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { serializeDoc } from '@/lib/seed';
import { StoreSettingsModel, CategoryModel, DishModel } from '@/lib/models';
import { DEFAULT_SETTINGS } from '@/lib/settings';
import { VALID_COLOR_SCHEMES, type MenuColorScheme } from '@/lib/themeColors';
import { normalizeImageUrl } from '@/lib/images';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();

    const [settingsDoc, rawCategories, rawDishes] = await Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      StoreSettingsModel.findOne({ key: 'store_settings' }).lean() as Promise<any>,
      CategoryModel.find().sort({ name: 1 }).lean(),
      DishModel.find({ available: { $ne: false } }).sort({ category: 1, name: 1 }).lean(),
    ]);

    const dishes = rawDishes.map((d) => {
      const s = serializeDoc(d);
      if (s && s.image) s.image = normalizeImageUrl(s.image, 500);
      return s;
    });
    const dbCategories = rawCategories.map(serializeDoc).filter((c) => c?.name);
    const categoryImageMap = new Map<string, string>();
    for (const c of dbCategories) {
      if (c.name && c.image) {
        categoryImageMap.set(c.name, normalizeImageUrl(c.image, 400));
      }
    }

    const dbCategoryNames = dbCategories.map((c) => c.name);
    const dishCategoryNames = dishes.map((d) => d.category).filter(Boolean);

    // Combine categories preserving DB order, then any extra categories found on dishes
    const uniqueCategories = Array.from(new Set([...dbCategoryNames, ...dishCategoryNames]));

    const categories = uniqueCategories
      .map((catName) => {
        const catDishes = dishes.filter((d) => d.category === catName);
        const catImage = categoryImageMap.get(catName) || '';
        const firstDishImage = catDishes.find((d) => d.image)?.image || '';
        return {
          name: catName,
          count: catDishes.length,
          image: catImage || firstDishImage,
        };
      })
      .filter((c) => c.count > 0);

    const store = {
      name: settingsDoc?.name ?? DEFAULT_SETTINGS.name,
      logo: normalizeImageUrl(settingsDoc?.logo ?? '', 300),
      address: settingsDoc?.address ?? '',
      phone: settingsDoc?.phone ?? '',
      whatsappLink: settingsDoc?.whatsappLink ?? '',
      googleReviewLink: settingsDoc?.googleReviewLink ?? '',
      googleRating: settingsDoc?.googleRating ?? '4.8',
      googleReviewCount: settingsDoc?.googleReviewCount ?? '19',
      openingHours: settingsDoc?.openingHours ?? '',
      storeStatus: settingsDoc?.storeStatus ?? 'open',
      storeStatusNote: settingsDoc?.storeStatusNote ?? '',
      autoScheduleEnabled: settingsDoc?.autoScheduleEnabled !== undefined ? Boolean(settingsDoc.autoScheduleEnabled) : true,
      openTime: settingsDoc?.openTime ?? '11:00',
      closeTime: settingsDoc?.closeTime ?? '22:00',
      availableOnZomato: Boolean(settingsDoc?.availableOnZomato),
      zomatoLink: settingsDoc?.zomatoLink ?? '',
      availableOnSwiggy: Boolean(settingsDoc?.availableOnSwiggy),
      swiggyLink: settingsDoc?.swiggyLink ?? '',
      availableOnOwnlly: Boolean(settingsDoc?.availableOnOwnlly),
      ownllyLink: settingsDoc?.ownllyLink ?? '',
      availableOnPluxee: Boolean(settingsDoc?.availableOnPluxee),
      taxRate: settingsDoc?.taxRate !== undefined ? Number(settingsDoc.taxRate) : DEFAULT_SETTINGS.taxRate,
      currency: settingsDoc?.currency ?? DEFAULT_SETTINGS.currency,
      menuTheme: settingsDoc?.menuTheme === 'theme2' ? 'theme2' : 'theme1',
      menuColorScheme: VALID_COLOR_SCHEMES.includes(settingsDoc?.menuColorScheme as MenuColorScheme)
        ? settingsDoc.menuColorScheme
        : settingsDoc?.menuTheme === 'theme2'
        ? 'crimson'
        : 'emerald',
      offers: Array.isArray(settingsDoc?.offers)
        ? settingsDoc.offers.filter((o: { active?: boolean; title?: string }) => o?.active !== false && o?.title)
        : [],
    };

    return NextResponse.json(
      { store, categories, dishes },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (err) {
    console.error('Public menu GET error:', err);
    return NextResponse.json({ error: 'Failed to load menu' }, { status: 500 });
  }
}

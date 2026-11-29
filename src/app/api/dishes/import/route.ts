import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { DishModel, CategoryModel } from '@/lib/models';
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

interface ImportRow {
  id?: string;
  name?: string;
  category?: string;
  price?: number | string;
  description?: string;
  image?: string;
  available?: boolean | string;
}

function parseBool(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? 'true').trim().toLowerCase();
  if (s === 'false' || s === '0' || s === 'no' || s === 'unavailable') return false;
  return true;
}

export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectDB();
    const body = await request.json();
    const items: ImportRow[] = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json({ error: 'No menu items provided to import' }, { status: 400 });
    }

    // 1. Ensure all categories exist in MongoDB (case-insensitive match)
    const existingCats = await CategoryModel.find().lean();
    const catMap = new Map<string, string>();
    for (const c of existingCats) {
      if (c.name) catMap.set(String(c.name).trim().toLowerCase(), String(c.name).trim());
    }

    let categoriesCreated = 0;
    const uniqueIncomingCats = Array.from(
      new Set(
        items
          .map((row) => String(row.category ?? '').trim())
          .filter((c) => c.length >= 2)
      )
    );

    for (const catName of uniqueIncomingCats) {
      const key = catName.toLowerCase();
      if (!catMap.has(key)) {
        await CategoryModel.create({ name: catName, image: '' });
        catMap.set(key, catName);
        categoriesCreated++;
      }
    }

    // 2. Upsert dishes (match by valid id first, else by case-insensitive name)
    const existingDishes = await DishModel.find().lean();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dishById = new Map<string, any>();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dishByName = new Map<string, any>();

    for (const d of existingDishes) {
      dishById.set(String(d._id), d);
      if (d.name) {
        dishByName.set(String(d.name).trim().toLowerCase(), d);
      }
    }

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (let idx = 0; idx < items.length; idx++) {
      const row = items[idx];
      const rowNum = idx + 2; // CSV row number (assuming header on row 1)
      const name = String(row.name ?? '').trim();
      const rawCat = String(row.category ?? '').trim();
      const price = Number(row.price);
      const description = String(row.description ?? '').trim();
      const image = String(row.image ?? '').trim();
      const available = parseBool(row.available);

      if (name.length < 2) {
        skippedCount++;
        errors.push(`Row ${rowNum}: Skipped (dish name is too short)`);
        continue;
      }
      if (!rawCat) {
        skippedCount++;
        errors.push(`Row ${rowNum} (${name}): Skipped (missing category)`);
        continue;
      }
      if (Number.isNaN(price) || price <= 0) {
        skippedCount++;
        errors.push(`Row ${rowNum} (${name}): Skipped (invalid price)`);
        continue;
      }

      const canonicalCategory = catMap.get(rawCat.toLowerCase()) || rawCat;
      const rawId = String(row.id ?? '').trim();

      let match = rawId && mongoose.Types.ObjectId.isValid(rawId) ? dishById.get(rawId) : undefined;
      if (!match) {
        match = dishByName.get(name.toLowerCase());
      }

      if (match) {
        await DishModel.findByIdAndUpdate(match._id, {
          name,
          category: canonicalCategory,
          price,
          description,
          image,
          available,
        });
        updatedCount++;
      } else {
        const created = await DishModel.create({
          name,
          category: canonicalCategory,
          price,
          description,
          image,
          available,
        });
        dishById.set(String(created._id), created);
        dishByName.set(name.toLowerCase(), created);
        createdCount++;
      }
    }

    return NextResponse.json({
      createdCount,
      updatedCount,
      categoriesCreated,
      skippedCount,
      errors: errors.slice(0, 10),
    });
  } catch (err) {
    console.error('Dish import error:', err);
    return NextResponse.json({ error: 'Failed to import menu items' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

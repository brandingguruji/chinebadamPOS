import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { ensureSeeded } from '@/lib/seed';
import { UserModel } from '@/lib/models';
import { signToken } from '@/lib/jwt';

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface AttemptEntry {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __loginAttempts?: Map<string, AttemptEntry>;
};
const attemptsMap = globalForRateLimit.__loginAttempts ?? new Map<string, AttemptEntry>();
globalForRateLimit.__loginAttempts = attemptsMap;

function getClientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown-ip';
}

function pruneExpired(now: number) {
  if (attemptsMap.size < 200) return;
  for (const [key, entry] of attemptsMap.entries()) {
    if (entry.resetAt <= now) {
      attemptsMap.delete(key);
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body.username ?? body.email ?? '').trim();
    const password = String(body.password ?? '');

    if (!identifier || !password) {
      return NextResponse.json({ error: 'Email/Username and password are required' }, { status: 400 });
    }

    const now = Date.now();
    pruneExpired(now);
    const rateKey = `${getClientIp(request)}:${identifier.toLowerCase()}`;
    const current = attemptsMap.get(rateKey);

    if (current && current.resetAt > now && current.count >= MAX_ATTEMPTS) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minute(s).`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSec) },
        }
      );
    }

    await ensureSeeded();

    const lower = identifier.toLowerCase();
    const user = await UserModel.findOne({
      $or: [{ username: identifier }, { email: lower }, { email: identifier }],
    });

    const valid = user ? await bcryptjs.compare(password, user.passwordHash) : false;

    if (!user || !valid) {
      const prevCount = current && current.resetAt > now ? current.count : 0;
      const nextCount = prevCount + 1;
      const resetAt = current && current.resetAt > now ? current.resetAt : now + WINDOW_MS;
      attemptsMap.set(rateKey, { count: nextCount, resetAt });

      const remaining = Math.max(0, MAX_ATTEMPTS - nextCount);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Invalid credentials (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`
              : 'Too many failed login attempts. Please wait 15 minutes and try again.',
        },
        { status: 401 }
      );
    }

    attemptsMap.delete(rateKey);

    const userId = String(user._id);
    const token = await signToken({ userId, username: user.username, role: user.role });

    const res = NextResponse.json({
      token,
      user: { id: userId, username: user.username, email: user.email || '', role: user.role },
    });
    res.cookies.set('chinebadam_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
      secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https',
    });
    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Database or server error. Check MONGODB_URI.' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

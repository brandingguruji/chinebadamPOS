export const SETTINGS_KEY = 'chinebadam_pos_settings';

export type StoreType = 'small' | 'medium' | 'big';
export type MenuTheme = 'theme1' | 'theme2';
export type { MenuColorScheme } from '@/lib/themeColors';
import { VALID_COLOR_SCHEMES, type MenuColorScheme } from '@/lib/themeColors';
export interface StoreOffer {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  code?: string;
  discountType?: 'none' | 'percent' | 'flat';
  discountValue?: number;
  minOrderAmount?: number;
  firstOrderOnly?: boolean;
  repeatWithinDays?: number;
  active: boolean;
}

export type StoreStatus = 'open' | 'closed_today' | 'temp_closed' | 'staff_issue' | 'high_demand' | 'holiday';

export interface StoreSettings {
  name: string;
  logo: string;
  address: string;
  phone: string;
  whatsappLink: string;
  googleReviewLink: string;
  googleRating: string;
  googleReviewCount: string;
  publicUrl: string;
  openingHours: string;
  storeStatus: StoreStatus;
  storeStatusNote: string;
  autoScheduleEnabled: boolean;
  openTime: string;
  closeTime: string;
  availableOnZomato: boolean;
  zomatoLink: string;
  availableOnSwiggy: boolean;
  swiggyLink: string;
  availableOnOwnlly: boolean;
  ownllyLink: string;
  availableOnPluxee: boolean;
  gstEnabled: boolean;
  gstNumber: string;
  fssaiNumber: string;
  showFssaiOnBill: boolean;
  taxRate: number;
  currency: string;
  storeType: StoreType;
  menuTheme: MenuTheme;
  menuColorScheme: MenuColorScheme;
  offers: StoreOffer[];
}

export const DEFAULT_SETTINGS: StoreSettings = {
  name: 'Chinebadam',
  logo: '',
  address: '',
  phone: '',
  whatsappLink: '',
  googleReviewLink: '',
  googleRating: '4.8',
  googleReviewCount: '19',
  publicUrl: 'https://chinebadam-pos.vercel.app',
  openingHours: '',
  storeStatus: 'open',
  storeStatusNote: '',
  autoScheduleEnabled: true,
  openTime: '11:00',
  closeTime: '22:00',
  availableOnZomato: false,
  zomatoLink: '',
  availableOnSwiggy: false,
  swiggyLink: '',
  availableOnOwnlly: false,
  ownllyLink: '',
  availableOnPluxee: false,
  gstEnabled: true,
  gstNumber: '',
  fssaiNumber: '',
  showFssaiOnBill: true,
  taxRate: 5,
  currency: 'INR (₹)',
  storeType: 'big',
  menuTheme: 'theme1',
  menuColorScheme: 'emerald',
  offers: [],
};

function normalizeSettings(raw: Partial<StoreSettings> | null | undefined): StoreSettings {
  if (!raw) return DEFAULT_SETTINGS;
  const validType: StoreType =
    raw.storeType === 'small' || raw.storeType === 'medium' || raw.storeType === 'big'
      ? raw.storeType
      : DEFAULT_SETTINGS.storeType;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    storeType: validType,
    menuTheme: raw.menuTheme === 'theme2' ? 'theme2' : 'theme1',
    menuColorScheme: VALID_COLOR_SCHEMES.includes(raw.menuColorScheme as MenuColorScheme)
      ? (raw.menuColorScheme as MenuColorScheme)
      : raw.menuTheme === 'theme2'
      ? 'crimson'
      : 'emerald',
    storeStatus:
      raw.storeStatus === 'open' ||
      raw.storeStatus === 'closed_today' ||
      raw.storeStatus === 'temp_closed' ||
      raw.storeStatus === 'staff_issue' ||
      raw.storeStatus === 'high_demand' ||
      raw.storeStatus === 'holiday'
        ? raw.storeStatus
        : 'open',
    storeStatusNote: String(raw.storeStatusNote ?? ''),
    autoScheduleEnabled:
      raw.autoScheduleEnabled !== undefined
        ? Boolean(raw.autoScheduleEnabled)
        : DEFAULT_SETTINGS.autoScheduleEnabled,
    openTime: String(raw.openTime || DEFAULT_SETTINGS.openTime),
    closeTime: String(raw.closeTime || DEFAULT_SETTINGS.closeTime),
    gstEnabled: raw.gstEnabled !== undefined ? Boolean(raw.gstEnabled) : DEFAULT_SETTINGS.gstEnabled,
    showFssaiOnBill: raw.showFssaiOnBill !== undefined ? Boolean(raw.showFssaiOnBill) : DEFAULT_SETTINGS.showFssaiOnBill,
    taxRate: raw.taxRate !== undefined ? Number(raw.taxRate) : DEFAULT_SETTINGS.taxRate,
    offers: Array.isArray(raw.offers) ? raw.offers : [],
  };
}

export function loadStoreSettings(): StoreSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoreSettings(settings: StoreSettings): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeSettings(settings);
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
  window.dispatchEvent(new Event('pos-settings-updated'));
}

export async function fetchStoreSettingsFromDB(): Promise<StoreSettings> {
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    if (!res.ok) return loadStoreSettings();
    const data = await res.json();
    const normalized = normalizeSettings(data);
    saveStoreSettings(normalized);
    return normalized;
  } catch {
    return loadStoreSettings();
  }
}

export async function saveStoreSettingsToDB(
  token: string,
  settings: StoreSettings
): Promise<StoreSettings> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to save settings' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  const saved = normalizeSettings(await res.json());
  saveStoreSettings(saved);
  return saved;
}

export async function uploadStoreLogo(
  token: string,
  file: File
): Promise<{ logo: string; savedToDisk: boolean; filePath?: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/settings/logo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to upload logo' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const DEFAULT_PUBLIC_URL = 'https://chinebadam-pos.vercel.app';

export function resolvePublicMenuUrl(customUrl?: string): string {
  const cleaned = (customUrl || '').trim().replace(/\/+$/, '');
  if (cleaned && !/localhost|127\.0\.0\.1/i.test(cleaned)) {
    return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  }
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin && !/localhost|127\.0\.0\.1/i.test(origin)) {
      return origin;
    }
  }
  return DEFAULT_PUBLIC_URL;
}

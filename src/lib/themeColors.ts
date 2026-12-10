export type MenuColorScheme =
  | 'emerald'
  | 'crimson'
  | 'royal'
  | 'terracotta'
  | 'espresso'
  | 'plum';

export interface ThemePalette {
  id: MenuColorScheme;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  // Theme 1 (Sunburst) tokens
  t1HeroBg: string;
  t1FooterBg: string;
  t1PageBg: string;
  t1Primary: string;
  t1PrimaryHover: string;
  t1AccentText: string;
  t1OfferBg: string;
  // Theme 2 (Turntable) tokens
  t2PageBg: string;
  t2NavBg: string;
  t2CardBg: string;
  t2CardActiveBg: string;
  t2FooterBg: string;
  t2Accent: string;
  t2AccentText: string;
  t2OfferBg: string;
  t2RingColor: string;
  // Editorial Footer Blend tokens (matches bottom of t2PageBg & t1FooterBg seamlessly)
  footerBaseHex: string;
  footerDeepHex: string;
  footerMidRgba: string;
  footerLightRgba: string;
  footerMobileTopRgba: string;
  footerMobileMidRgba: string;
}

export const MENU_COLOR_SCHEMES: ThemePalette[] = [
  {
    id: 'emerald',
    name: 'Emerald & Gold',
    subtitle: 'Fresh cafe green with warm gold',
    swatches: ['#14532d', '#0f766e', '#f59e0b'],
    t1HeroBg: 'linear-gradient(135deg, #14532d 0%, #15803d 50%, #0f766e 100%)',
    t1FooterBg: 'linear-gradient(135deg, #0f2e22 0%, #134e4a 55%, #0f172a 100%)',
    t1PageBg: '#FFFDF7',
    t1Primary: '#059669',
    t1PrimaryHover: '#047857',
    t1AccentText: '#047857',
    t1OfferBg: 'linear-gradient(90deg, #f59e0b 0%, #f97316 50%, #f43f5e 100%)',
    t2PageBg: 'linear-gradient(180deg, #0c3b2e 0%, #092c22 50%, #061c16 100%)',
    t2NavBg: 'rgba(15, 76, 58, 0.92)',
    t2CardBg: 'rgba(8, 43, 33, 0.92)',
    t2CardActiveBg: 'rgba(15, 76, 58, 0.92)',
    t2FooterBg: '#061c16',
    t2Accent: '#fbbf24',
    t2AccentText: '#06281e',
    t2OfferBg: 'linear-gradient(90deg, #0f5132 0%, #b45309 50%, #0f5132 100%)',
    t2RingColor: '#0f766e',
    footerBaseHex: '#061c16',
    footerDeepHex: '#04120e',
    footerMidRgba: 'rgba(6, 28, 22, 0.74)',
    footerLightRgba: 'rgba(6, 28, 22, 0.14)',
    footerMobileTopRgba: 'rgba(6, 28, 22, 0.93)',
    footerMobileMidRgba: 'rgba(6, 28, 22, 0.82)',
  },
  {
    id: 'crimson',
    name: 'Crimson & Gold',
    subtitle: 'Luxury deep red with golden highlights',
    swatches: ['#660B18', '#7A1120', '#fbbf24'],
    t1HeroBg: 'linear-gradient(135deg, #660B18 0%, #881337 50%, #4A0710 100%)',
    t1FooterBg: 'linear-gradient(135deg, #4A0710 0%, #660B18 55%, #2C040A 100%)',
    t1PageBg: '#FFFBF7',
    t1Primary: '#be123c',
    t1PrimaryHover: '#9f1239',
    t1AccentText: '#9f1239',
    t1OfferBg: 'linear-gradient(90deg, #991b1b 0%, #d97706 50%, #991b1b 100%)',
    t2PageBg: 'linear-gradient(180deg, #660B18 0%, #4A0710 50%, #2C040A 100%)',
    t2NavBg: 'rgba(122, 17, 32, 0.92)',
    t2CardBg: 'rgba(61, 6, 14, 0.92)',
    t2CardActiveBg: 'rgba(122, 17, 32, 0.92)',
    t2FooterBg: '#2C040A',
    t2Accent: '#fbbf24',
    t2AccentText: '#3A050C',
    t2OfferBg: 'linear-gradient(90deg, #991B1B 0%, #B45309 50%, #991B1B 100%)',
    t2RingColor: '#b91c1c',
    footerBaseHex: '#2C040A',
    footerDeepHex: '#1b0206',
    footerMidRgba: 'rgba(44, 4, 10, 0.74)',
    footerLightRgba: 'rgba(44, 4, 10, 0.14)',
    footerMobileTopRgba: 'rgba(44, 4, 10, 0.93)',
    footerMobileMidRgba: 'rgba(44, 4, 10, 0.82)',
  },
  {
    id: 'royal',
    name: 'Royal Navy & Amber',
    subtitle: 'Modern midnight blue with bright amber',
    swatches: ['#0f172a', '#1e3a8a', '#f59e0b'],
    t1HeroBg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
    t1FooterBg: 'linear-gradient(135deg, #0b1120 0%, #172554 55%, #0f172a 100%)',
    t1PageBg: '#F8FAFC',
    t1Primary: '#1d4ed8',
    t1PrimaryHover: '#1e40af',
    t1AccentText: '#1e40af',
    t1OfferBg: 'linear-gradient(90deg, #1d4ed8 0%, #d97706 50%, #1d4ed8 100%)',
    t2PageBg: 'linear-gradient(180deg, #0f172a 0%, #172554 50%, #090d16 100%)',
    t2NavBg: 'rgba(30, 58, 138, 0.92)',
    t2CardBg: 'rgba(15, 23, 42, 0.92)',
    t2CardActiveBg: 'rgba(30, 58, 138, 0.92)',
    t2FooterBg: '#090d16',
    t2Accent: '#fbbf24',
    t2AccentText: '#0f172a',
    t2OfferBg: 'linear-gradient(90deg, #1e3a8a 0%, #b45309 50%, #1e3a8a 100%)',
    t2RingColor: '#2563eb',
    footerBaseHex: '#090d16',
    footerDeepHex: '#05080e',
    footerMidRgba: 'rgba(9, 13, 22, 0.74)',
    footerLightRgba: 'rgba(9, 13, 22, 0.14)',
    footerMobileTopRgba: 'rgba(9, 13, 22, 0.93)',
    footerMobileMidRgba: 'rgba(9, 13, 22, 0.82)',
  },
  {
    id: 'terracotta',
    name: 'Terracotta & Spice',
    subtitle: 'Warm burnt orange with saffron gold',
    swatches: ['#7c2d12', '#c2410c', '#facc15'],
    t1HeroBg: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 50%, #9a3412 100%)',
    t1FooterBg: 'linear-gradient(135deg, #431407 0%, #7c2d12 55%, #270c04 100%)',
    t1PageBg: '#FFFBF5',
    t1Primary: '#ea580c',
    t1PrimaryHover: '#c2410c',
    t1AccentText: '#c2410c',
    t1OfferBg: 'linear-gradient(90deg, #ea580c 0%, #eab308 50%, #dc2626 100%)',
    t2PageBg: 'linear-gradient(180deg, #7c2d12 0%, #5c1f0b 50%, #331005 100%)',
    t2NavBg: 'rgba(154, 52, 18, 0.92)',
    t2CardBg: 'rgba(67, 20, 7, 0.92)',
    t2CardActiveBg: 'rgba(154, 52, 18, 0.92)',
    t2FooterBg: '#331005',
    t2Accent: '#facc15',
    t2AccentText: '#431407',
    t2OfferBg: 'linear-gradient(90deg, #9a3412 0%, #ca8a04 50%, #9a3412 100%)',
    t2RingColor: '#ea580c',
    footerBaseHex: '#331005',
    footerDeepHex: '#200903',
    footerMidRgba: 'rgba(51, 16, 5, 0.74)',
    footerLightRgba: 'rgba(51, 16, 5, 0.14)',
    footerMobileTopRgba: 'rgba(51, 16, 5, 0.93)',
    footerMobileMidRgba: 'rgba(51, 16, 5, 0.82)',
  },
  {
    id: 'espresso',
    name: 'Espresso & Caramel',
    subtitle: 'Retro cafe brown with warm caramel',
    swatches: ['#3e2723', '#5d4037', '#f59e0b'],
    t1HeroBg: 'linear-gradient(135deg, #2b1810 0%, #4e342e 50%, #3e2723 100%)',
    t1FooterBg: 'linear-gradient(135deg, #1f110b 0%, #3e2723 55%, #170d09 100%)',
    t1PageBg: '#FDF8F3',
    t1Primary: '#92400e',
    t1PrimaryHover: '#78350f',
    t1AccentText: '#78350f',
    t1OfferBg: 'linear-gradient(90deg, #78350f 0%, #d97706 50%, #78350f 100%)',
    t2PageBg: 'linear-gradient(180deg, #3e2723 0%, #2b1810 50%, #1a0e09 100%)',
    t2NavBg: 'rgba(78, 52, 46, 0.92)',
    t2CardBg: 'rgba(38, 22, 16, 0.92)',
    t2CardActiveBg: 'rgba(78, 52, 46, 0.92)',
    t2FooterBg: '#1a0e09',
    t2Accent: '#f59e0b',
    t2AccentText: '#2b1810',
    t2OfferBg: 'linear-gradient(90deg, #5d4037 0%, #b45309 50%, #5d4037 100%)',
    t2RingColor: '#8d6e63',
    footerBaseHex: '#1a0e09',
    footerDeepHex: '#100805',
    footerMidRgba: 'rgba(26, 14, 9, 0.74)',
    footerLightRgba: 'rgba(26, 14, 9, 0.14)',
    footerMobileTopRgba: 'rgba(26, 14, 9, 0.93)',
    footerMobileMidRgba: 'rgba(26, 14, 9, 0.82)',
  },
  {
    id: 'plum',
    name: 'Midnight Plum & Gold',
    subtitle: 'Rich royal purple with soft gold',
    swatches: ['#3b0764', '#6b21a8', '#fbbf24'],
    t1HeroBg: 'linear-gradient(135deg, #3b0764 0%, #6b21a8 50%, #581c87 100%)',
    t1FooterBg: 'linear-gradient(135deg, #2e1065 0%, #4c1d95 55%, #1e1b4b 100%)',
    t1PageBg: '#FAF8FF',
    t1Primary: '#7e22ce',
    t1PrimaryHover: '#6b21a8',
    t1AccentText: '#6b21a8',
    t1OfferBg: 'linear-gradient(90deg, #7e22ce 0%, #db2777 50%, #d97706 100%)',
    t2PageBg: 'linear-gradient(180deg, #3b0764 0%, #2e1065 50%, #190633 100%)',
    t2NavBg: 'rgba(88, 28, 135, 0.92)',
    t2CardBg: 'rgba(46, 16, 101, 0.92)',
    t2CardActiveBg: 'rgba(88, 28, 135, 0.92)',
    t2FooterBg: '#190633',
    t2Accent: '#fbbf24',
    t2AccentText: '#2e1065',
    t2OfferBg: 'linear-gradient(90deg, #6b21a8 0%, #be185d 50%, #6b21a8 100%)',
    t2RingColor: '#9333ea',
    footerBaseHex: '#190633',
    footerDeepHex: '#0f0320',
    footerMidRgba: 'rgba(25, 6, 51, 0.74)',
    footerLightRgba: 'rgba(25, 6, 51, 0.14)',
    footerMobileTopRgba: 'rgba(25, 6, 51, 0.93)',
    footerMobileMidRgba: 'rgba(25, 6, 51, 0.82)',
  },
];

export const VALID_COLOR_SCHEMES: MenuColorScheme[] = MENU_COLOR_SCHEMES.map((c) => c.id);

export function getThemePalette(
  scheme?: string,
  theme: 'theme1' | 'theme2' = 'theme1'
): ThemePalette {
  const found = MENU_COLOR_SCHEMES.find((c) => c.id === scheme);
  if (found) return found;
  return theme === 'theme2' ? MENU_COLOR_SCHEMES[1] : MENU_COLOR_SCHEMES[0];
}

import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Chinebadam POS',
  description: 'Chinebadam Admin Point of Sale Station',
  manifest: '/manifest-pos.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'CB POS',
  },
  icons: {
    icon: '/icons/pos-192.png',
    apple: '/icons/pos-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0D9488',
};

export default function PosLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

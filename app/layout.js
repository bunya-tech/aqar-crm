import './globals.css';
import localFont from 'next/font/local';

const cairo = localFont({
  src: [
    { path: './fonts/Cairo-400.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Cairo-600.ttf', weight: '600', style: 'normal' },
    { path: './fonts/Cairo-700.ttf', weight: '700', style: 'normal' },
    { path: './fonts/Cairo-800.ttf', weight: '800', style: 'normal' },
  ],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata = {
  title: 'عقار — إدارة العملاء',
  description: 'نظام إدارة عملاء ووحدات عقارية',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0C1524',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body>{children}</body>
    </html>
  );
}

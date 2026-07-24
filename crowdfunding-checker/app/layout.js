import './globals.css';

export const metadata = {
  title: 'クラファン新着チェッカー',
  description: '国内クラウドファンディング横断・新着プロジェクト一覧（個人用）',
  robots: { index: false, follow: false },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0b0f',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}

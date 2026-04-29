import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://saenskinmaker.hikamer.f5.si'),
  title: 'SAENSキン ジェネレーター',
  description: '音声ファイルから自動でひらがなを検出し、SAENSキンを作るブラウザ完結型ツール',
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    url: 'https://saenskinmaker.hikamer.f5.si',
    siteName: 'SAENSキン ジェネレーター',
    title: 'SAENSキン ジェネレーター',
    description: '音声ファイルから自動でひらがなを検出し、SAENSキンを作るブラウザ完結型ツール',
    images: ['/opengraph-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SAENSキン ジェネレーター',
    description: '音声ファイルから自動でひらがなを検出し、SAENSキンを作るブラウザ完結型ツール',
    images: ['/opengraph-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

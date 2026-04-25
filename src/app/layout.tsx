import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SAENSキン ジェネレーター',
  description: '音声ファイルから自動でひらがなを検出し、SAENSキンを作るブラウザ完結型ツール',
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

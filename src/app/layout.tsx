import type { Metadata } from 'next';
import './globals.css';
import { HkmProBanner } from './HkmPro';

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
        <HkmProBanner />
              <script src="https://hikakinmaniacoin.hikamer.f5.si/ad.js" data-user-id="cmo8lk1kj0000aggyuhzgv5vk" async></script>
      </body>
    </html>
  );
}

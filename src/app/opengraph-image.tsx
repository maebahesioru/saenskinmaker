import { ImageResponse } from 'next/og';

export const alt = 'SAENSキン ジェネレーター';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1a2e', backgroundImage: 'linear-gradient(135deg, #16213e 0%, #0f3460 50%, #533483 100%)' }}>
        <div style={{ fontSize: 80, fontWeight: 'bold', color: '#e94560', marginBottom: 20 }}>SAENSキン</div>
        <div style={{ fontSize: 48, color: '#ffffff', textAlign: 'center' }}>ジェネレーター</div>
      </div>
    ),
    { ...size }
  );
}

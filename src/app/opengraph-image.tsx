import { ImageResponse } from 'next/og';
import { profile } from '../../lib/profile';

// The card shown when a link to the site is shared (and in some search results).
export const alt = `${profile.name}, ${profile.headline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '72px 80px',
          background: 'linear-gradient(160deg, #2a1a10 0%, #120b07 60%, #0a0604 100%)',
          color: '#fdf6e9',
        }}
      >
        <div style={{ fontSize: 30, color: '#e9b872', letterSpacing: 2 }}>erudi.vercel.app</div>
        <div style={{ fontSize: 92, fontWeight: 700, marginTop: 18, lineHeight: 1.05 }}>{profile.name}</div>
        <div style={{ fontSize: 42, marginTop: 14, color: 'rgba(253,246,233,0.85)' }}>{profile.headline}</div>
        <div style={{ fontSize: 30, marginTop: 34, color: 'rgba(253,246,233,0.6)' }}>
          {`${profile.location} · NestJS · FastAPI · Next.js · AWS · PostgreSQL`}
        </div>
      </div>
    ),
    size,
  );
}

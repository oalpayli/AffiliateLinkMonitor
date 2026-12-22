import { ImageResponse } from 'next/og';

export const alt = 'Affiliate Link Monitor — hourly checks for blogs, Linktree, Pinterest and YouTube';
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
                    justifyContent: 'center',
                    padding: '80px',
                    background: 'linear-gradient(135deg, #020617 0%, #1e1b4b 100%)',
                    color: '#ffffff',
                    fontFamily: 'sans-serif',
                }}
            >
                <div style={{ display: 'flex', fontSize: 28, color: '#a78bfa', marginBottom: 24 }}>
                    affiliatelinkmonitoring.com
                </div>
                <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, lineHeight: 1.1, marginBottom: 28 }}>
                    Affiliate Link Monitoring
                </div>
                <div style={{ display: 'flex', fontSize: 36, color: '#cbd5e1', lineHeight: 1.35, maxWidth: 980 }}>
                    Hourly checks for the links on your blog, Linktree, Pinterest and YouTube. Get an email when one breaks or goes out of stock.
                </div>
            </div>
        ),
        size
    );
}

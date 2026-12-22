import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Support — Contact Us',
    description: 'Questions about Affiliate Link Monitor? Contact support, browse common answers, and get help with monitors, scans and billing.',
    alternates: { canonical: 'https://www.affiliatelinkmonitoring.com/support' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}

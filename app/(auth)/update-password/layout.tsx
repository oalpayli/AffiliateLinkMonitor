import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Update Password',
    description: 'Update your Affiliate Link Monitor password.',
    robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}

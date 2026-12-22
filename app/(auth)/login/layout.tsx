import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Log In',
    description: 'Log in to Affiliate Link Monitor.',
    robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}

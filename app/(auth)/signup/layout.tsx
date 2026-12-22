import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Sign Up Free',
    description: 'Create a free Affiliate Link Monitor account.',
    robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}

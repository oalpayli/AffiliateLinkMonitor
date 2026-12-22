'use client';

import { AuthProvider } from '@/components/auth/AuthProvider';
import { Toaster } from 'sonner';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// PostHog loads client-side only, as a SIBLING of the page — never as a wrapper.
// Wrapping children in an `ssr: false` component makes Next.js skip server rendering
// for every page (BAILOUT_TO_CLIENT_SIDE_RENDERING), so crawlers saw empty HTML.
// `usePostHog()` falls back to the global posthog-js instance without a provider.
const PostHogTracker = dynamic(
    () => import('@/components/PostHogProvider').then(mod => mod.PostHogTracker),
    { ssr: false }
);

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider>
            {children}
            <Suspense fallback={null}>
                <PostHogTracker />
            </Suspense>
            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        background: '#1e293b',
                        border: '1px solid #334155',
                        color: '#e2e8f0',
                    },
                }}
            />
        </AuthProvider>
    );
}

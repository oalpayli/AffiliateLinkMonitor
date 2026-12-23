'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { AnalyticsEvent } from '@/lib/analytics/events';
import { loadPostHog, startRecording } from '@/lib/analytics/client';

/**
 * Starts PostHog after hydration and keeps its identity in sync with Supabase auth.
 * Renders nothing. Pageviews and pageleaves are captured by the SDK itself
 * (capture_pageview: 'history_change'), so no router hooks are needed here.
 *
 * Mounted lazily (ssr: false) as a sibling in Providers.tsx, never as a wrapper,
 * so pages keep server rendering.
 */
export function PostHogTracker() {
    const { user, loading } = useAuth();
    const identifiedAs = useRef<string | null>(null);

    // Initialise as soon as the page is interactive: this sends the first pageview
    useEffect(() => {
        void loadPostHog();
    }, []);

    useEffect(() => {
        if (loading) return;
        let cancelled = false;

        void loadPostHog().then(ph => {
            if (!ph || cancelled) return;

            if (user) {
                // Merges this tab's anonymous events into the user, and links every
                // later session of the same user: this is what makes retention work.
                if (ph.get_distinct_id() !== user.id) {
                    ph.identify(
                        user.id,
                        {
                            email: user.email ?? null,
                            auth_provider: (user.app_metadata?.provider as string | undefined) ?? null,
                        },
                        { signed_up_at: user.created_at }
                    );
                }
                identifiedAs.current = user.id;
                startRecording();
                return;
            }

            // Signed out in this tab: close the identified session
            if (identifiedAs.current) {
                ph.capture(AnalyticsEvent.UserLoggedOut);
                ph.reset();
                identifiedAs.current = null;
                return;
            }

            // Session expired or ended elsewhere while this tab still carried the user's id
            if (ph.get_property('$user_state') === 'identified') {
                ph.reset();
            }
        });

        return () => {
            cancelled = true;
        };
    }, [user, loading]);

    return null;
}

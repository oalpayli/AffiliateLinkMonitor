'use client';

import Link from 'next/link';
import { track, AnalyticsEvent } from '@/lib/analytics/client';

interface TrackableLinkProps {
    href: string;
    ctaLocation: string;
    ctaText: string;
    pageName: string;
    className?: string;
    children: React.ReactNode;
}

export default function TrackableLink({ href, ctaLocation, ctaText, pageName, className, children }: TrackableLinkProps) {
    return (
        <Link
            href={href}
            onClick={() => track(AnalyticsEvent.CtaClicked, {
                cta_location: ctaLocation,
                cta_text: ctaText,
                page_name: pageName,
            })}
            className={className}
        >
            {children}
        </Link>
    );
}

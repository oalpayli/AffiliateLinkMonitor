import type { Metadata } from 'next';
import LinkHealthScanner from './LinkHealthScanner';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';

export const metadata: Metadata = {
    title: 'Free Affiliate Link Health Scanner',
    description: 'Free tool that scans any webpage for broken affiliate links, 404 errors and out-of-stock products, with a link health score in seconds.',
    keywords: [
        'affiliate link health scanner',
        'free link checker',
        'broken link scanner',
        'affiliate link checker free',
        'website link health check',
        'free broken link checker',
        'link health report',
        'scan affiliate links',
    ],
    alternates: {
        canonical: 'https://www.affiliatelinkmonitoring.com/tools/link-health-scanner',
    },
    openGraph: {
        images: [DEFAULT_OG_IMAGE],
        title: 'Free Affiliate Link Health Scanner',
        description: 'Scan any webpage for broken links, 404 errors, and out-of-stock products. Free & instant.',
        url: 'https://www.affiliatelinkmonitoring.com/tools/link-health-scanner',
    },
};

export default function LinkHealthScannerPage() {
    return <LinkHealthScanner />;
}

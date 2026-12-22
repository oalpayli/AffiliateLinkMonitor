import type { Metadata } from 'next';
import AudiencePage from '@/components/AudiencePage';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';

export const metadata: Metadata = {
    title: 'Amazon Associates Link Monitoring — Automated Alerts',
    description: 'Monitor Amazon Associates links automatically. Get an email when products go out of stock or links return 404. Free plan includes 10 pages.',
    keywords: ['affiliate link monitor amazon associates', 'amazon associates link monitor', 'amazon affiliate link checker', 'amazon associates broken link alert'],
    alternates: { canonical: 'https://www.affiliatelinkmonitoring.com/for/amazon-associates' },
    openGraph: {
        images: [DEFAULT_OG_IMAGE],
        title: 'Affiliate Link Monitor for Amazon Associates',
        description: 'Protect your Amazon commissions with automated link monitoring. Email alerts for out-of-stock products, 404s and removed listings.',
        url: 'https://www.affiliatelinkmonitoring.com/for/amazon-associates',
    },
};

const config = {
    audienceName: 'Amazon Associates',
    slug: 'amazon-associates',
    headline: 'Affiliate Link Monitor for Amazon Associates',
    subheadline: 'Amazon is the most popular affiliate program — and the most prone to silent link failures. Products go out of stock, ASINs change, accounts get flagged. We email you as soon as a scan catches it, so you can fix it before losing more commissions.',
    badge: 'Built for Amazon Affiliates',
    painPoints: [
        { title: '"Currently Unavailable" kills commissions silently', desc: 'A product can go out of stock for days or weeks. Your affiliate link still loads — it just earns nothing. Amazon doesn\'t notify you. ~15% of Amazon affiliate links encounter this within 6 months.' },
        { title: 'ASIN changes break your links permanently', desc: 'When Amazon replaces a product with a new model, the original ASIN may return a 404 or redirect to an unrelated product. Your commission tracking stops working completely.' },
        { title: 'Tag expiration and account issues', desc: 'Amazon Associates tags can become invalid if your account is suspended, flagged, or if you\'re promoting outside approved channels. The link still works — it just doesn\'t track to your account.' },
    ],
    features: [
        'Detect Amazon "Currently Unavailable" status — not just 404s',
        'Alert when a product is removed or discontinued',
        'Monitor across all Amazon country stores (US, UK, DE, TR, etc.)',
        'Detect invalid or expired Amazon Associates tags',
        'Hourly monitoring for high-traffic product reviews (Pro)',
        'Bulk import via CSV — add hundreds of links at once',
        'Email alert as soon as a scan finds a problem',
        'Dashboard with status history per link',
        'Works with any site platform — no WordPress plugin needed',
        'Free plan: 10 monitors, daily scans',
    ],
    relatedTool: { label: 'Try Free Amazon Link Checker', href: '/tools/amazon-broken-link-checker' },
    relatedBlog: { label: 'Why Amazon Associates Links Stop Working (and How to Fix Them)', href: '/blog/amazon-associates-links-stop-working' },
    relatedMonitor: { label: 'Full Amazon Affiliate Link Monitoring Guide', href: '/monitor/amazon-affiliate-links' },
    canonicalUrl: 'https://www.affiliatelinkmonitoring.com/for/amazon-associates',
};

export default function AmazonAssociatesPage() {
    return <AudiencePage config={config} />;
}

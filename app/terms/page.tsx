import type { Metadata } from 'next';
import Link from 'next/link';
import { Scale } from 'lucide-react';
import LegalPage, { type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
    title: 'Terms of Service',
    description: 'The terms that govern your use of Affiliate Link Monitor, including plans, billing, refunds and acceptable use.',
    alternates: { canonical: 'https://www.affiliatelinkmonitoring.com/terms' },
};

const CONTACT = 'info@affiliatelinkmonitoring.com';

const sections: LegalSection[] = [
    {
        title: 'The Service',
        body: (
            <>
                <p>
                    Affiliate Link Monitor (affiliatelinkmonitoring.com, the &quot;Service&quot;) checks the links on web pages you
                    choose — on a schedule or on demand — and reports broken links, out-of-stock or removed products, and links it
                    could not verify. A &quot;monitor&quot; is one page URL; every link on that page is checked on each scan.
                </p>
                <p>
                    The Service is operated by Oğuzhan Alpaylı, an individual based in Türkiye (&quot;we&quot;, &quot;us&quot;).
                    By creating an account or using the Service you agree to these terms. If you use it on behalf of a company,
                    you confirm you can bind that company to them.
                </p>
            </>
        ),
    },
    {
        title: 'Your account',
        body: (
            <ul>
                <li>You must provide a valid email address and keep your login details secure.</li>
                <li>You are responsible for activity under your account.</li>
                <li>You must be at least 16 years old to use the Service.</li>
            </ul>
        ),
    },
    {
        title: 'Acceptable use',
        body: (
            <>
                <p>You may only add pages you own or are authorised to check. You agree not to:</p>
                <ul>
                    <li>use the Service to overload, attack or scrape third-party sites beyond normal link checking;</li>
                    <li>circumvent plan limits, rate limits or security measures, or resell the Service without our permission;</li>
                    <li>use the Service for anything unlawful.</li>
                </ul>
                <p>We may suspend accounts that break these rules or put the Service at risk.</p>
            </>
        ),
    },
    {
        title: 'Plans, billing and refunds',
        body: (
            <ul>
                <li>The Free plan is free with the limits shown on the <Link href="/pricing">pricing page</Link>. We may change free limits with notice.</li>
                <li>The Pro plan is billed monthly in advance through Dodo Payments, our merchant of record, and renews automatically until cancelled.</li>
                <li>You can cancel at any time from your account settings. Pro features stay active until the end of the paid period.</li>
                <li>If you are not happy, email us within 14 days of your first Pro payment for a full refund. See our <Link href="/refund">Refund Policy</Link>.</li>
                <li>We will give at least 30 days&apos; notice by email before changing the price of an existing subscription.</li>
            </ul>
        ),
    },
    {
        title: 'Accuracy of results',
        body: (
            <p>
                Link checks depend on third-party sites. Sites can block automated checks, change their pages, or respond
                differently to different visitors, so results may occasionally be incomplete or wrong. When a site blocks our
                checker we mark the link &quot;couldn&apos;t verify&quot; rather than broken. The Service helps you find problems
                faster; it does not guarantee that every broken link or lost commission will be detected.
            </p>
        ),
    },
    {
        title: 'Your data',
        body: (
            <p>
                You keep ownership of the URLs and data you add. You give us the permission we need to process them to run the
                Service. How we handle personal data is described in our <Link href="/privacy">Privacy Policy</Link>.
            </p>
        ),
    },
    {
        title: 'Availability and changes',
        body: (
            <p>
                We aim to keep the Service available but do not guarantee uninterrupted operation. We may change or discontinue
                features; if we discontinue the Pro plan we will refund any unused prepaid period.
            </p>
        ),
    },
    {
        title: 'Disclaimer and limitation of liability',
        body: (
            <>
                <p>
                    Except as required by law, the Service is provided &quot;as is&quot; without warranties of any kind. We are not
                    liable for lost profits, lost commissions or indirect damages arising from your use of the Service.
                </p>
                <p>
                    Our total liability for any claim is limited to the amount you paid us in the 12 months before the claim.
                    Nothing in these terms limits liability that cannot be limited by law, or your statutory rights as a consumer.
                </p>
            </>
        ),
    },
    {
        title: 'Ending the agreement',
        body: (
            <p>
                You can stop using the Service and ask us to delete your account at any time. We may end or suspend your access
                if you materially break these terms. Sections that by their nature should survive termination will do so.
            </p>
        ),
    },
    {
        title: 'Changes to these terms',
        body: (
            <p>
                We may update these terms. For material changes we will update the date above and email account holders before
                the changes take effect. Continuing to use the Service after that means you accept the updated terms.
            </p>
        ),
    },
    {
        title: 'Contact',
        body: (
            <p>
                Questions about these terms: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </p>
        ),
    },
];

export default function TermsOfService() {
    return (
        <LegalPage
            title="Terms of Service"
            icon={<Scale className="h-10 w-10 text-emerald-400" />}
            lastUpdated="December 22, 2026"
            intro={<p>Please read these terms before using Affiliate Link Monitor. They are written to be short and readable.</p>}
            sections={sections}
        />
    );
}

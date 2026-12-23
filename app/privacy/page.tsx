import type { Metadata } from 'next';
import { Shield } from 'lucide-react';
import LegalPage, { type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
    title: 'Privacy Policy',
    description: 'How Affiliate Link Monitor collects, uses and protects your data, which processors we use, and your rights under GDPR.',
    alternates: { canonical: 'https://www.affiliatelinkmonitoring.com/privacy' },
};

const CONTACT = 'info@affiliatelinkmonitoring.com';

const sections: LegalSection[] = [
    {
        title: 'Who we are',
        body: (
            <p>
                Affiliate Link Monitor (affiliatelinkmonitoring.com, the &quot;Service&quot;) is operated by Oğuzhan Alpaylı, an
                individual based in Türkiye, who is the data controller for the personal data described in this policy. You can
                reach us about anything privacy-related at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </p>
        ),
    },
    {
        title: 'What we collect',
        body: (
            <ul>
                <li><strong>Account data:</strong> your email address and a hashed password, or your Google account email and name if you sign in with Google.</li>
                <li><strong>Monitoring data:</strong> the page URLs you add, your chosen scan frequency and alert email, and the results of each scan (the links found on the page, their HTTP status and stock status). We do not store the text or images of your pages.</li>
                <li><strong>Free-tool scans:</strong> URLs you scan with our free tools, and your IP address, stored with a daily scan counter to apply free-tool limits.</li>
                <li><strong>Billing data:</strong> your subscription status and the customer and subscription IDs from our payment provider. Card details are handled by the payment provider and never reach our servers.</li>
                <li><strong>Usage data:</strong> pages viewed and product events (for example &quot;scan started&quot;), browser and device type, and approximate location derived from your IP address.</li>
                <li><strong>Error data:</strong> technical details of errors in the app, which can include the page and request that failed.</li>
                <li><strong>Messages:</strong> anything you send us by email or through the support form.</li>
            </ul>
        ),
    },
    {
        title: 'How we use it and our legal basis',
        body: (
            <ul>
                <li><strong>To provide the Service</strong> — run scans, send alert emails, manage your account and subscription (performance of a contract).</li>
                <li><strong>To send service emails</strong> — alerts, account and billing notices, and occasional emails about your plan limits (performance of a contract and legitimate interest). Email us any time to stop non-essential emails.</li>
                <li><strong>To prevent abuse</strong> — rate-limit free scans and protect the Service (legitimate interest).</li>
                <li><strong>To improve the product</strong> — understand which features are used and fix errors (legitimate interest).</li>
                <li><strong>To meet legal obligations</strong> — tax and accounting records (legal obligation).</li>
            </ul>
        ),
    },
    {
        title: 'Cookies and analytics',
        body: (
            <>
                <p>
                    We use PostHog for product analytics in a cookieless mode: data is kept in your browser&apos;s session storage only
                    for the current tab and is not used to track you across sites. Anonymous visitors do not get a persistent profile.
                    We also use Vercel Web Analytics, which does not use cookies.
                </p>
                <p>
                    When you have an account and are signed in, we link your product usage to your account ID and email address so we
                    can see which features work for our customers. We may also record how you use the app (session replay) when you
                    are signed in or after you start a scan; everything you type into form fields is masked and never recorded.
                </p>
                <p>
                    Signing in sets strictly necessary authentication cookies from Supabase so you stay logged in. We do not use
                    advertising cookies.
                </p>
            </>
        ),
    },
    {
        title: 'Processors we share data with',
        body: (
            <>
                <p>We do not sell your data. We share it only with service providers that process it on our behalf:</p>
                <ul>
                    <li><strong>Supabase</strong> — authentication and database hosting (EU, Ireland).</li>
                    <li><strong>Vercel</strong> — website hosting and cookieless web analytics.</li>
                    <li><strong>Inngest</strong> — runs scheduled scans; receives monitor IDs and URLs.</li>
                    <li><strong>Resend</strong> — delivers alert and account emails.</li>
                    <li><strong>Dodo Payments</strong> — processes payments and subscriptions as merchant of record.</li>
                    <li><strong>PostHog</strong> — product analytics (United States).</li>
                    <li><strong>Sentry</strong> — error monitoring.</li>
                    <li><strong>Google</strong> — only if you choose &quot;Sign in with Google&quot;.</li>
                </ul>
                <p>
                    Some of these providers process data outside the European Economic Area. Where they do, the transfer is covered
                    by the provider&apos;s Standard Contractual Clauses or the EU–US Data Privacy Framework.
                </p>
            </>
        ),
    },
    {
        title: 'How long we keep it',
        body: (
            <ul>
                <li>Account and monitoring data: while your account is active. When you ask us to delete your account, we delete it within 30 days.</li>
                <li>Free-tool scan results without an account: kept as scan records not linked to an account; the IP-based scan counter is used only for rate limiting.</li>
                <li>Billing records: kept by us and our payment provider for as long as tax law requires.</li>
            </ul>
        ),
    },
    {
        title: 'Your rights',
        body: (
            <>
                <p>
                    Depending on where you live (including under the GDPR and UK GDPR), you can ask to access, correct, delete or
                    export your personal data, object to or restrict how we use it, and withdraw consent where we rely on it.
                    Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and we will respond within 30 days.
                </p>
                <p>
                    You also have the right to complain to your local data protection authority.
                </p>
            </>
        ),
    },
    {
        title: 'Security',
        body: (
            <p>
                All traffic to the Service uses HTTPS. Passwords are hashed by our authentication provider, access to production
                systems is restricted, and payment data is handled entirely by our payment provider. No system is perfectly
                secure; if a breach affects your personal data we will notify you and the relevant authority as the law requires.
            </p>
        ),
    },
    {
        title: 'Children',
        body: <p>The Service is not directed at children under 16 and we do not knowingly collect their data.</p>,
    },
    {
        title: 'Changes to this policy',
        body: (
            <p>
                If we make material changes we will update the date above and, for significant changes, email account holders
                before they take effect.
            </p>
        ),
    },
];

export default function PrivacyPolicy() {
    return (
        <LegalPage
            title="Privacy Policy"
            icon={<Shield className="h-10 w-10 text-emerald-400" />}
            lastUpdated="December 22, 2026"
            intro={
                <p>
                    This policy explains what personal data Affiliate Link Monitor collects when you use our website, free tools
                    and monitoring service, why we collect it, who we share it with, and the choices you have.
                </p>
            }
            sections={sections}
        />
    );
}

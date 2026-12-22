import type { Metadata } from 'next';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import LegalPage, { type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
    title: 'Refund Policy',
    description: 'Refunds for Affiliate Link Monitor Pro: a full refund within 14 days of your first payment, and how cancellation works.',
    alternates: { canonical: 'https://www.affiliatelinkmonitoring.com/refund' },
};

const CONTACT = 'info@affiliatelinkmonitoring.com';

// Mirrors "Plans, billing and refunds" and "Availability and changes" in /terms.
// Keep the two pages in sync.
const sections: LegalSection[] = [
    {
        title: '14-day money-back guarantee',
        body: (
            <p>
                If you are not happy with Pro, email us within <strong>14 days of your first Pro payment</strong> and we will
                refund that payment in full. You don&apos;t need to give a reason.
            </p>
        ),
    },
    {
        title: 'How to request a refund',
        body: (
            <>
                <p>
                    Email <a href={`mailto:${CONTACT}?subject=Refund%20request`}>{CONTACT}</a> from the email address on your
                    account and tell us you would like a refund.
                </p>
                <p>
                    Payments are processed by Dodo Payments, our merchant of record, so the refund is issued through Dodo
                    Payments.
                </p>
            </>
        ),
    },
    {
        title: 'Cancelling your subscription',
        body: (
            <ul>
                <li>Pro is billed monthly in advance and renews automatically until you cancel.</li>
                <li>You can cancel at any time from your account settings.</li>
                <li>After you cancel, Pro features stay active until the end of the period you have already paid for, and you are not charged again.</li>
            </ul>
        ),
    },
    {
        title: 'If we discontinue Pro',
        body: (
            <p>If we discontinue the Pro plan, we will refund any unused prepaid period.</p>
        ),
    },
    {
        title: 'Your statutory rights',
        body: (
            <p>
                This policy does not limit any rights you have as a consumer under the law of your country. Full terms are in
                our <Link href="/terms">Terms of Service</Link>.
            </p>
        ),
    },
];

export default function RefundPolicy() {
    return (
        <LegalPage
            title="Refund Policy"
            icon={<RotateCcw className="h-10 w-10 text-emerald-400" />}
            lastUpdated="December 22, 2026"
            intro={<p>How refunds and cancellations work for Affiliate Link Monitor Pro.</p>}
            sections={sections}
        />
    );
}

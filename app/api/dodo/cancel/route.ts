import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { dodo } from '@/lib/dodo';
import { AnalyticsEvent } from '@/lib/analytics/events';
import { captureServerEventAfter } from '@/lib/analytics/server';

/**
 * Cancel the user's Dodo Payments subscription at the end of the current
 * billing period. Dodo is told first; our database is only updated once Dodo
 * has accepted the change, so the UI never claims a cancellation that did not
 * happen (and the customer is not charged again).
 */
export async function POST() {
    try {
        const user = await requireAuth();
        const userId = user.id;

        const subscription = await prisma.userSubscription.findUnique({
            where: { userId },
        });

        if (!subscription?.dodoSubscriptionId) {
            return NextResponse.json({ error: 'No active subscription' }, { status: 404 });
        }

        const updated = await dodo.subscriptions.update(subscription.dodoSubscriptionId, {
            cancel_at_next_billing_date: true,
        });

        const periodEnd = updated.next_billing_date
            ? new Date(updated.next_billing_date)
            : subscription.dodoCurrentPeriodEnd;

        await prisma.userSubscription.update({
            where: { userId },
            data: {
                dodoCancelAtPeriodEnd: true,
                dodoCurrentPeriodEnd: periodEnd,
            },
        });

        console.log('[DODO_CANCEL] Subscription set to cancel at period end:', {
            userId,
            subscriptionId: subscription.dodoSubscriptionId,
            periodEnd,
        });

        captureServerEventAfter({
            distinctId: userId,
            event: AnalyticsEvent.SubscriptionCancelRequested,
            properties: { period_end: periodEnd ? new Date(periodEnd).toISOString() : null },
            set: { subscription_cancel_at_period_end: true },
        });

        return NextResponse.json({ success: true, periodEnd });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
        console.error('[DODO_CANCEL]', error);
        if (error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json(
            { error: 'Could not cancel the subscription. Please try again or contact info@affiliatelinkmonitoring.com.' },
            { status: 500 }
        );
    }
}

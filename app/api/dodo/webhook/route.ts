import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { dodo } from '@/lib/dodo';
import { getUserIdByEmail } from '@/lib/supabase-admin';
import { AnalyticsEvent } from '@/lib/analytics/events';
import { captureServerEvent, type ServerCaptureInput } from '@/lib/analytics/server';

// Analytics-only lookups. They return null instead of throwing: a failed lookup must
// never turn a webhook into a 500, which would make Dodo retry it.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function userIdForSubscription(subscriptionId: any): Promise<string | null> {
    if (!subscriptionId || typeof subscriptionId !== 'string') return null;
    try {
        const row = await prisma.userSubscription.findFirst({
            where: { dodoSubscriptionId: subscriptionId },
            select: { userId: true },
        });
        return row?.userId ?? null;
    } catch (error) {
        console.error('[analytics] subscription user lookup failed', error);
        return null;
    }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function resolveUserId(data: any): Promise<string | null> {
    const fromMetadata = data?.client_reference_id || data?.custom_data?.userId ||
        data?.metadata?.userId || data?.metadata?.client_reference_id;
    if (fromMetadata) return fromMetadata;
    const fromSubscription = await userIdForSubscription(data?.subscription_id);
    if (fromSubscription) return fromSubscription;
    if (!data?.customer?.email) return null;
    try {
        return (await getUserIdByEmail(data.customer.email)) ?? null;
    } catch (error) {
        console.error('[analytics] customer email lookup failed', error);
        return null;
    }
}

/** Dodo amounts are integers in the smallest currency unit (cents). */
function toMajorUnits(amount: unknown): number | null {
    return typeof amount === 'number' && Number.isFinite(amount) ? amount / 100 : null;
}

export async function POST(req: Request) {
    const body = await req.text();
    const headerList = await headers();

    const webhookSecret = process.env.DODO_WEBHOOK_SECRET;
    if (!webhookSecret) {
        // Fail closed: never accept unsigned events, otherwise anyone could grant themselves Pro.
        console.error('[DODO WEBHOOK] DODO_WEBHOOK_SECRET is not configured; rejecting event');
        return new NextResponse('Webhook not configured', { status: 500 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let event: any;

    try {
        // Verifies the Standard Webhooks signature (webhook-id / webhook-timestamp / webhook-signature)
        // and rejects tampered bodies and stale (replayed) timestamps.
        event = dodo.webhooks.unwrap(body, {
            headers: Object.fromEntries(headerList.entries()),
            key: webhookSecret,
        });
    } catch (error: unknown) {
        console.error('[DODO WEBHOOK] Signature verification failed:', error instanceof Error ? error.message : error);
        return new NextResponse('Invalid webhook signature', { status: 401 });
    }

    const data = event.data || event;
    const eventType = event.event_name || event.type;

    console.log('[DODO WEBHOOK]', eventType, data?.subscription_id || data?.payment_id || data?.id);

    // Dodo retries a webhook with the same webhook-id, so it keys analytics dedupe
    const webhookId = headerList.get('webhook-id') || `${eventType}:${data?.payment_id || data?.subscription_id || data?.id}`;
    const analytics: ServerCaptureInput[] = [];

    try {
        // Handle payment success / subscription created
        if (eventType === 'payment.succeeded' || eventType === 'subscription.created') {
            const payment = data;

            // Try multiple fields where userId might be
            let userId = payment.client_reference_id ||
                payment.custom_data?.userId ||
                payment.metadata?.userId ||
                payment.metadata?.client_reference_id;


            // If no userId in metadata, try to find user by email via Supabase Admin
            if (!userId && payment.customer?.email) {
                console.log('[WEBHOOK] No userId in metadata, looking up by customer email');
                userId = await getUserIdByEmail(payment.customer.email);
            }

            if (!userId) {
                console.error('No userId in payment metadata and could not find user by email');
                return new NextResponse("User id is required", { status: 400 });
            }

            // Prefer Dodo's own billing date; fall back to one month from now
            let currentPeriodEnd = payment.next_billing_date ? new Date(payment.next_billing_date) : null;
            if (!currentPeriodEnd || Number.isNaN(currentPeriodEnd.getTime())) {
                currentPeriodEnd = new Date();
                currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1);
            }

            // For analytics: tells a new activation from a renewal. Null if the lookup fails.
            const previous = await prisma.userSubscription.findUnique({
                where: { userId },
                select: { dodoStatus: true },
            }).catch(() => null);

            await prisma.userSubscription.upsert({
                where: { userId },
                create: {
                    userId,
                    dodoCustomerId: payment.customer?.customer_id || payment.customer?.email,
                    dodoSubscriptionId: payment.subscription_id || payment.id,
                    dodoProductId: payment.product_id,
                    dodoVariantId: payment.variant_id,
                    dodoCurrentPeriodEnd: currentPeriodEnd,
                    dodoStatus: 'active',
                    dodoCancelAtPeriodEnd: false,
                },
                update: {
                    dodoCustomerId: payment.customer?.customer_id || payment.customer?.email,
                    dodoSubscriptionId: payment.subscription_id || payment.id,
                    dodoProductId: payment.product_id,
                    dodoVariantId: payment.variant_id,
                    dodoCurrentPeriodEnd: currentPeriodEnd,
                    dodoStatus: 'active',
                    dodoCancelAtPeriodEnd: false,
                },
            });

            console.log('[WEBHOOK] Subscription activated for user:', userId);

            if (eventType === 'payment.succeeded') {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.PaymentSucceeded,
                    properties: {
                        // `revenue` + `currency` are what PostHog revenue analytics reads
                        revenue: toMajorUnits(payment.total_amount),
                        currency: payment.currency ?? null,
                        payment_id: payment.payment_id ?? null,
                        subscription_id: payment.subscription_id ?? null,
                        is_first_payment: previous?.dodoStatus !== 'active',
                    },
                    dedupeKey: webhookId,
                });
            }
            // Only a real transition counts, so renewals don't inflate activations
            if (previous?.dodoStatus !== 'active') {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.SubscriptionActivated,
                    properties: { previous_status: previous?.dodoStatus ?? null, trigger: eventType },
                    set: { plan: 'pro', subscription_status: 'active' },
                    setOnce: { first_paid_at: new Date().toISOString() },
                    dedupeKey: webhookId,
                });
            }
        }

        // Handle subscription updated
        if (eventType === 'subscription.updated') {
            const subscription = data;

            await prisma.userSubscription.updateMany({
                where: { dodoSubscriptionId: subscription.subscription_id },
                data: {
                    dodoStatus: subscription.status || 'active',
                    dodoCancelAtPeriodEnd: subscription.cancel_at_period_end || false,
                },
            });

            console.log('[WEBHOOK] Subscription updated:', subscription.subscription_id);

            const userId = await userIdForSubscription(subscription.subscription_id);
            if (userId) {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.SubscriptionUpdated,
                    properties: {
                        status: subscription.status ?? null,
                        cancel_at_period_end: !!subscription.cancel_at_period_end,
                    },
                    set: { subscription_status: subscription.status ?? null },
                    dedupeKey: webhookId,
                });
            }
        }

        // Handle subscription cancelled
        if (eventType === 'subscription.cancelled') {
            const subscription = data;

            await prisma.userSubscription.updateMany({
                where: { dodoSubscriptionId: subscription.subscription_id },
                data: {
                    dodoStatus: 'cancelled',
                    dodoCancelAtPeriodEnd: true,
                },
            });

            console.log('[WEBHOOK] Subscription cancelled:', subscription.subscription_id);

            const userId = await userIdForSubscription(subscription.subscription_id);
            if (userId) {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.SubscriptionCancelled,
                    set: { subscription_status: 'cancelled' },
                    dedupeKey: webhookId,
                });
            }
        }

        // Handle subscription expired
        if (eventType === 'subscription.expired') {
            const subscription = data;

            await prisma.userSubscription.updateMany({
                where: { dodoSubscriptionId: subscription.subscription_id },
                data: {
                    dodoStatus: 'expired',
                },
            });

            console.log('[WEBHOOK] Subscription expired:', subscription.subscription_id);

            const userId = await userIdForSubscription(subscription.subscription_id);
            if (userId) {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.SubscriptionExpired,
                    set: { plan: 'free', subscription_status: 'expired' },
                    dedupeKey: webhookId,
                });
            }
        }

        // Analytics-only: these change no data here, but they are churn and revenue signals
        if (eventType === 'subscription.on_hold' || eventType === 'subscription.failed') {
            const userId = await userIdForSubscription(data?.subscription_id);
            if (userId) {
                analytics.push({
                    distinctId: userId,
                    event: AnalyticsEvent.SubscriptionUpdated,
                    properties: { status: eventType.replace('subscription.', ''), dodo_event: eventType },
                    set: { subscription_status: eventType.replace('subscription.', '') },
                    dedupeKey: webhookId,
                });
            }
        }
        if (eventType === 'payment.failed') {
            analytics.push({
                distinctId: await resolveUserId(data),
                event: AnalyticsEvent.PaymentFailed,
                properties: {
                    amount: toMajorUnits(data?.total_amount),
                    currency: data?.currency ?? null,
                    subscription_id: data?.subscription_id ?? null,
                },
                dedupeKey: webhookId,
            });
        }
        if (eventType === 'refund.succeeded') {
            analytics.push({
                distinctId: await resolveUserId(data),
                event: AnalyticsEvent.RefundSucceeded,
                properties: {
                    // Negative so summing `revenue` gives net revenue
                    revenue: (() => { const v = toMajorUnits(data?.amount); return v === null ? null : -v; })(),
                    currency: data?.currency ?? null,
                    payment_id: data?.payment_id ?? null,
                },
                dedupeKey: webhookId,
            });
        }

        // Awaited (not after()): payment events must not be lost, and Dodo doesn't
        // mind a slightly slower 200. captureServerEvent never throws.
        await Promise.all(analytics.map(captureServerEvent));

        return new NextResponse(null, { status: 200 });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
        console.error('[WEBHOOK ERROR]', error);
        return new NextResponse(`Webhook handler failed: ${error.message}`, { status: 500 });
    }
}

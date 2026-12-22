import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { dodo } from '@/lib/dodo';
import { getUserIdByEmail } from '@/lib/supabase-admin';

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
        }

        return new NextResponse(null, { status: 200 });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
        console.error('[WEBHOOK ERROR]', error);
        return new NextResponse(`Webhook handler failed: ${error.message}`, { status: 500 });
    }
}

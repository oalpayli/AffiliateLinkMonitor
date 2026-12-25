import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { absoluteUrl, dodo } from '@/lib/dodo';

/**
 * Pro product id. Set DODO_PRODUCT_ID, or it is read from the `/buy/pdt_…` part of the
 * existing DODO_PAYMENT_LINK so no extra env var is needed.
 */
function getProductId(): string | null {
    const explicit = process.env.DODO_PRODUCT_ID?.trim();
    if (explicit) return explicit;
    const link = process.env.DODO_PAYMENT_LINK || process.env.DODO_PAYMENT_LINK_URL || '';
    return link.match(/\/buy\/(pdt_[A-Za-z0-9]+)/)?.[1] ?? null;
}

export async function POST() {
    try {
        const user = await requireAuth();

        if (!user.email) {
            return new NextResponse('Email required', { status: 400 });
        }

        const existing = await prisma.userSubscription.findUnique({ where: { userId: user.id } });
        if (existing?.dodoStatus === 'active') {
            return new NextResponse('User already has an active subscription', { status: 409 });
        }

        const productId = getProductId();
        if (!productId) {
            console.error('[DODO_CHECKOUT] No product id: set DODO_PRODUCT_ID or DODO_PAYMENT_LINK');
            return new NextResponse('Checkout is not configured', { status: 500 });
        }

        // A checkout session (instead of a static payment link) lets us attach the user id as
        // metadata — the webhook reads it to activate the right account — and returns a precise
        // API error if the product or account is not ready, instead of a generic "not found" page.
        const session = await dodo.checkoutSessions.create({
            product_cart: [{ product_id: productId, quantity: 1 }],
            customer: { email: user.email },
            metadata: { userId: user.id },
            return_url: absoluteUrl('/dashboard?upgraded=1'),
        });

        if (!session.checkout_url) {
            console.error('[DODO_CHECKOUT] Session created without a checkout_url', session.session_id);
            return new NextResponse('Checkout unavailable', { status: 502 });
        }

        return NextResponse.json({ url: session.checkout_url });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
        if (error?.message === 'Unauthorized') {
            return new NextResponse('Unauthorized', { status: 401 });
        }
        // Dodo API errors carry a status and message; log them for debugging but never echo to the client.
        console.error('[DODO_CHECKOUT]', error?.status ?? '', error?.message ?? error);
        return new NextResponse('Checkout unavailable', { status: 502 });
    }
}

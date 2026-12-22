import { cache } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

type SubscriptionRow = {
    dodoSubscriptionId: string | null;
    dodoCurrentPeriodEnd: Date | null;
    dodoStatus: string | null;
    dodoCancelAtPeriodEnd: boolean;
};

function isActive(sub: SubscriptionRow | null): boolean {
    return !!(
        sub &&
        sub.dodoStatus === 'active' &&
        sub.dodoSubscriptionId &&
        sub.dodoCurrentPeriodEnd &&
        sub.dodoCurrentPeriodEnd.getTime() > Date.now()
    );
}

/** Subscription row and Pro status for a user, in one query. */
export const getSubscriptionStatus = cache(async (userId: string) => {
    const subscription = await prisma.userSubscription.findUnique({
        where: { userId },
        select: {
            dodoSubscriptionId: true,
            dodoCurrentPeriodEnd: true,
            dodoStatus: true,
            dodoCancelAtPeriodEnd: true,
        },
    });

    return { isPro: isActive(subscription), subscription };
});

/**
 * Whether the user has an active Pro subscription.
 * Pass the user when you already have it to skip another Supabase Auth call.
 */
export const checkSubscription = async (user?: { id: string } | null) => {
    const current = user === undefined ? await getCurrentUser() : user;
    if (!current) return false;

    const { isPro } = await getSubscriptionStatus(current.id);
    return isPro;
};

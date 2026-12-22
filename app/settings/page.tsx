import { getSubscriptionStatus } from '@/lib/subscription';
import { getCurrentUser } from '@/lib/auth';
import SettingsClient from '@/components/SettingsClient';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
    const user = await getCurrentUser();

    if (!user) {
        redirect('/login');
    }

    // One query for both the Pro flag and the billing details
    let isPro = false;
    let subscriptionData = null;

    try {
        const status = await getSubscriptionStatus(user.id);
        isPro = status.isPro;

        if (isPro && status.subscription?.dodoSubscriptionId) {
            subscriptionData = {
                periodEnd: status.subscription.dodoCurrentPeriodEnd,
                isCancelled: status.subscription.dodoCancelAtPeriodEnd || false
            };
        }
    } catch (error) {
        console.error('Error fetching subscription data:', error);
        // Continue as free plan without subscription data
    }

    return <SettingsClient isPro={isPro} subscriptionData={subscriptionData} />;
}

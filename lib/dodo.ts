import DodoPayments from 'dodopayments';

const apiKey = process.env.DODO_API_KEY || process.env.DODO_PAYMENTS_API_KEY;

if (!apiKey) {
    console.error('DODO_API_KEY is missing!');
}

// Live mode only on the real production deployment. Vercel Preview builds also run with
// NODE_ENV=production, so they must be told apart via VERCEL_ENV (Preview/Development use test keys).
const isLiveDeployment = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'production'
    : process.env.NODE_ENV === 'production';

export const dodo = new DodoPayments({
    bearerToken: apiKey!,
    environment: isLiveDeployment ? 'live_mode' : 'test_mode',
});

export function absoluteUrl(path: string) {
    return `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${path}`;
}

export const PRO_VARIANT_ID = process.env.DODO_VARIANT_ID!;

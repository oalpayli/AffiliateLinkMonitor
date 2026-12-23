import 'server-only';
import { after } from 'next/server';
import type { AnalyticsEventName, AnalyticsProperties } from './events';

/**
 * Server-side PostHog capture over the plain HTTP capture API.
 *
 * Why not posthog-node: it batches events in memory, and on Vercel the function
 * freezes as soon as the response is sent, so batched events are lost unless every
 * caller remembers to flush. One fetch per event is simpler and these events are rare.
 *
 * Server events carry the facts the browser cannot be trusted with: new accounts,
 * payments, monitor creation. Ad blockers cannot drop them.
 */

const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Only production sends by default, so local runs and preview deploys never
// pollute the data. Set POSTHOG_SERVER_CAPTURE=1 to test elsewhere, or =0 as a kill switch.
function isEnabled(): boolean {
    if (!KEY) return false;
    const flag = process.env.POSTHOG_SERVER_CAPTURE;
    if (flag === '0') return false;
    if (flag === '1') return true;
    return process.env.VERCEL_ENV === 'production';
}

export type ServerCaptureInput = {
    /** Supabase user id for signed-in users. Omit for anonymous server events. */
    distinctId?: string | null;
    event: AnalyticsEventName;
    properties?: AnalyticsProperties;
    /** Person properties that may change (plan, email). Ignored for anonymous events. */
    set?: AnalyticsProperties;
    /** Person properties written once (signed_up_at). Ignored for anonymous events. */
    setOnce?: AnalyticsProperties;
    /**
     * Stable key for events a sender may retry (webhooks). The same key always maps to
     * the same event uuid, and PostHog keeps one copy, so a retried payment isn't counted twice.
     */
    dedupeKey?: string;
};

async function uuidFromKey(key: string): Promise<string> {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
    const bytes = digest.slice(0, 16);
    bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5-style (name-based)
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Sends one event. Never throws and gives up after 3 seconds: analytics must not break a request. */
export async function captureServerEvent(input: ServerCaptureInput): Promise<void> {
    if (!isEnabled()) return;

    const anonymous = !input.distinctId;
    const properties: Record<string, unknown> = {
        ...input.properties,
        $lib: 'server',
        app_env: 'production',
    };
    if (anonymous) {
        // An anonymous event must not create a person profile
        properties.$process_person_profile = false;
    } else {
        if (input.set) properties.$set = input.set;
        if (input.setOnce) properties.$set_once = input.setOnce;
    }

    try {
        const res = await fetch(`${HOST}/i/v0/e/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                api_key: KEY,
                event: input.event,
                distinct_id: input.distinctId || crypto.randomUUID(),
                ...(input.dedupeKey ? { uuid: await uuidFromKey(`${input.event}:${input.dedupeKey}`) } : {}),
                properties,
                timestamp: new Date().toISOString(),
            }),
            signal: AbortSignal.timeout(3000),
            cache: 'no-store',
        });
        if (!res.ok) {
            console.error('[analytics] capture rejected', input.event, res.status);
        }
    } catch (error) {
        console.error('[analytics] capture failed', input.event, error instanceof Error ? error.message : error);
    }
}

/**
 * Sends the event after the response is finished, so users never wait on analytics.
 * Best-effort: use the awaited captureServerEvent for payment events from webhooks.
 */
export function captureServerEventAfter(input: ServerCaptureInput): void {
    if (!isEnabled()) return;
    after(() => captureServerEvent(input));
}

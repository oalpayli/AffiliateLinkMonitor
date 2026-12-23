'use client';

import type { PostHog } from 'posthog-js';
import { AnalyticsEvent, type AnalyticsEventName, type AnalyticsProperties } from './events';

/**
 * Client-side tracking. posthog-js is loaded with a dynamic import on first use,
 * so components can call track() without pulling the SDK into the page's initial
 * bundle (it would otherwise compete with LCP on the landing page).
 */

type BrowserModule = typeof import('./posthog-browser');

let modulePromise: Promise<BrowserModule> | null = null;

function loadModule(): Promise<BrowserModule> {
    if (!modulePromise) modulePromise = import('./posthog-browser');
    return modulePromise;
}

/** Resolves to the initialised PostHog instance, or null when analytics is off. */
export async function loadPostHog(): Promise<PostHog | null> {
    if (typeof window === 'undefined') return null;
    try {
        return (await loadModule()).getPostHog();
    } catch {
        return null;
    }
}

/** Starts session replay for this page load (signed-in users, or a visitor who scans). */
export function startRecording(): void {
    if (typeof window === 'undefined') return;
    loadModule().then(m => m.startRecording()).catch(() => { });
}

/** Captures one event. Fire-and-forget: never throws, never blocks the UI. */
export function track(event: AnalyticsEventName, properties?: AnalyticsProperties): void {
    if (typeof window === 'undefined') return;
    // A visitor who starts a scan is engaged enough to be worth a replay
    if (event === AnalyticsEvent.ScanStarted) startRecording();
    loadPostHog()
        .then(ph => ph?.capture(event, properties))
        .catch(() => { });
}

/**
 * Links this tab's anonymous history to a new account the moment it is created,
 * even before email confirmation gives it a session.
 */
export function identifyUser(userId: string, properties?: AnalyticsProperties): void {
    if (typeof window === 'undefined') return;
    loadPostHog()
        .then(ph => {
            if (ph && ph.get_distinct_id() !== userId) ph.identify(userId, properties);
        })
        .catch(() => { });
}

/** Supabase error details that are safe to send (no email, no password). */
export function authErrorProperties(error: unknown): AnalyticsProperties {
    const e = error as { code?: string; status?: number; message?: string } | null;
    return {
        error_code: e?.code ?? null,
        error_status: typeof e?.status === 'number' ? e.status : null,
        error_message: typeof e?.message === 'string' ? e.message.slice(0, 200) : null,
    };
}

const firedOnce = new Set<string>();

/** Captures an event at most once per page load per key (focus, first keystroke). */
export function trackOnce(key: string, event: AnalyticsEventName, properties?: AnalyticsProperties): void {
    if (firedOnce.has(key)) return;
    firedOnce.add(key);
    track(event, properties);
}

export { AnalyticsEvent };

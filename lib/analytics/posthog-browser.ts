import posthog from 'posthog-js';
import { PRODUCTION_HOST } from './events';

/**
 * The one place posthog-js is initialised. Importing this module runs init, so
 * every caller goes through loadPostHog() (lib/analytics/client.ts) and never
 * touches an uninitialised instance.
 *
 * Privacy model (matches /privacy):
 * - Anonymous visitors: sessionStorage only, no cookies, no person profile. A new
 *   tab is a new anonymous visitor.
 * - Signed-in users: identify(user.id) links their sessions, so retention works.
 * - Session replay starts only for signed-in users or once a visitor starts a scan,
 *   with every input masked.
 */

/** Same-origin path that proxies to PostHog (see next.config.ts rewrites and proxy.ts matcher). */
export const POSTHOG_PROXY_PATH = '/alm-r';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const INTERNAL_FLAG = 'alm_internal';

function appEnv(hostname: string): 'production' | 'preview' | 'development' {
    if (hostname === PRODUCTION_HOST) return 'production';
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'development';
    return 'preview';
}

/**
 * Visit any page with ?alm_internal=1 once per browser to mark your own traffic
 * (?alm_internal=0 clears it). Stored as one localStorage flag on your device only.
 */
function readInternalFlag(): boolean {
    try {
        const param = new URLSearchParams(window.location.search).get(INTERNAL_FLAG);
        if (param === '1') localStorage.setItem(INTERNAL_FLAG, '1');
        if (param === '0') localStorage.removeItem(INTERNAL_FLAG);
        return localStorage.getItem(INTERNAL_FLAG) === '1';
    } catch {
        return false;
    }
}

/**
 * Scrapers that run a real browser engine pass PostHog's user-agent bot list.
 * 2026 data: ~20% of sessions were "Firefox 109 / Windows / 800px wide", one
 * pageview each, never a scan. Tag rather than drop so the call stays reviewable.
 */
function isSuspectedBot(): boolean {
    const ua = navigator.userAgent;
    if (/HeadlessChrome|PhantomJS|Puppeteer|Playwright/i.test(ua)) return true;
    return ua.includes('Firefox/109.0') && window.screen?.width === 800;
}

let initialised = false;

function init(): typeof posthog | null {
    if (initialised) return posthog;
    if (typeof window === 'undefined' || !KEY) return null;
    // Automated browsers (Playwright, Selenium, crawlers) report navigator.webdriver.
    // Their events are never real users, so they are not sent at all.
    if (navigator.webdriver) return null;

    const env = appEnv(window.location.hostname);

    posthog.init(KEY, {
        api_host: POSTHOG_PROXY_PATH,
        ui_host: 'https://us.posthog.com',

        persistence: 'sessionStorage',
        person_profiles: 'identified_only',

        // SPA navigations are pageviews; pageleave gives time-on-page and bounce rate
        capture_pageview: 'history_change',
        capture_pageleave: true,
        autocapture: true,
        rageclick: true,
        capture_dead_clicks: false,
        capture_performance: { web_vitals: true, network_timing: false },
        // Sentry already handles errors; capturing them twice would only spend quota
        capture_exceptions: false,

        disable_session_recording: true, // started on purpose by startRecording()
        session_recording: {
            maskAllInputs: true,
            maskTextSelector: '.ph-mask',
        },

        disable_surveys: true,
        disable_conversations: true,
        disable_web_experiments: true,
        opt_in_site_apps: false,
    });

    posthog.register({
        app_env: env,
        is_internal: readInternalFlag(),
        is_suspected_bot: isSuspectedBot(),
    });

    // Local development never sends anything unless you opt in from the console:
    // posthog.opt_in_capturing()
    if (env === 'development' && !posthog.has_opted_in_capturing()) {
        posthog.opt_out_capturing();
    }

    initialised = true;
    return posthog;
}

export function getPostHog(): typeof posthog | null {
    return init();
}

let recording = false;

/** Starts session replay once per page load. Safe to call repeatedly. */
export function startRecording(): void {
    const ph = init();
    if (!ph || recording) return;
    recording = true;
    ph.startSessionRecording();
}

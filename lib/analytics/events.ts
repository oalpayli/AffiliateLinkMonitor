/**
 * The single list of analytics event names. Client and server code import names
 * from here so a typo is a type error instead of a silent new event in PostHog.
 *
 * Naming: snake_case, object_action. See ANALYTICS.md for what each one means,
 * where it fires and which properties it carries.
 *
 * Budget rule: PostHog's free plan ingests 1M events/month and drops the rest.
 * Never add an event that fires per keystroke, per scheduled monitor check, or
 * in any loop whose size users control. Fire on state changes instead.
 */
export const AnalyticsEvent = {
    // ── Scanning (anonymous + signed-in, client) ──────────────────────────
    ScanInputFocused: 'scan_input_focused',
    ScanUrlEntered: 'scan_url_entered',
    TryExampleClicked: 'try_example_clicked',
    ScanStarted: 'scan_started',
    ScanCompleted: 'scan_completed',
    ScanFailed: 'scan_failed',
    ScanLimitReached: 'scan_limit_reached',
    ScanResultsUnlockClicked: 'scan_results_unlock_clicked',
    CtaClicked: 'cta_clicked',

    // ── Auth ───────────────────────────────────────────────────────────────
    SignupModalShown: 'signup_modal_shown',
    SignupFormStarted: 'signup_form_started',
    SignupStarted: 'signup_started',
    SignupFailed: 'signup_failed',
    GoogleAuthStarted: 'google_auth_started',
    /** Source of truth for new accounts. Server (OAuth callback) or client (email signup). */
    UserSignedUp: 'user_signed_up',
    UserLoggedIn: 'user_logged_in',
    LoginFailed: 'login_failed',
    UserLoggedOut: 'user_logged_out',
    AuthCallbackFailed: 'auth_callback_failed',
    SupportContacted: 'support_contacted',

    // ── Monitors (server) ──────────────────────────────────────────────────
    MonitorCreated: 'monitor_created',
    MonitorLimitReached: 'monitor_limit_reached',
    MonitorDeleted: 'monitor_deleted',
    /** First scheduled check of a monitor finished: the user saw the product work. */
    MonitorFirstCheckCompleted: 'monitor_first_check_completed',
    /** A scheduled check found more broken/out-of-stock links than the previous one. */
    MonitorIssueDetected: 'monitor_issue_detected',

    // ── Monetization ───────────────────────────────────────────────────────
    UpgradeDialogShown: 'upgrade_dialog_shown',
    UpgradeDialogDismissed: 'upgrade_dialog_dismissed',
    UpgradeDialogCtaClicked: 'upgrade_dialog_cta_clicked',
    UpgradeClicked: 'upgrade_clicked',
    CheckoutPausedShown: 'checkout_paused_shown',
    CheckoutOpened: 'checkout_opened',
    CheckoutFailed: 'checkout_failed',
    /** Server, from the Dodo webhook. */
    SubscriptionActivated: 'subscription_activated',
    SubscriptionUpdated: 'subscription_updated',
    SubscriptionCancelRequested: 'subscription_cancel_requested',
    SubscriptionCancelled: 'subscription_cancelled',
    SubscriptionExpired: 'subscription_expired',
    PaymentSucceeded: 'payment_succeeded',
    PaymentFailed: 'payment_failed',
    RefundSucceeded: 'refund_succeeded',
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

export type AnalyticsProperties = Record<string, string | number | boolean | null | undefined | string[]>;

/** Where a scan was started. Lets one funnel cover every scanner surface. */
export type ScanSource = 'landing' | 'dashboard' | 'link-health-scanner' | (string & {});

export const PRODUCTION_HOST = 'www.affiliatelinkmonitoring.com';

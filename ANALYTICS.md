# Analytics tracking plan

PostHog (US Cloud, project 297092), free plan. Event names live in
[`lib/analytics/events.ts`](lib/analytics/events.ts); import them from there, never type a string.

## How it is wired

| Piece | File | Notes |
|---|---|---|
| Browser init | `lib/analytics/posthog-browser.ts` | The only `posthog.init`. Loaded lazily, never in a page's first bundle. |
| Browser tracking | `lib/analytics/client.ts` | `track()`, `trackOnce()`, `identifyUser()`, `startRecording()`. |
| Identity sync | `components/PostHogProvider.tsx` | `identify(user.id)` when Supabase has a session, `reset()` on sign-out. |
| Server tracking | `lib/analytics/server.ts` | `captureServerEvent()` (awaited) / `captureServerEventAfter()` (after the response). One `fetch` per event; no SDK, so nothing is lost when a Vercel function freezes. |
| Reverse proxy | `next.config.ts` rewrites, `proxy.ts` matcher | Browser sends to `/alm-r/*` on our own domain, so ad blockers don't drop events (they dropped ~28% before). |

**Privacy model** (matches `/privacy`): anonymous visitors are cookieless (sessionStorage, one tab = one
visitor, no person profile). Signed-in users are identified by Supabase user id with `email` as a person
property. Session replay runs only for signed-in users or after a visitor starts a scan, with all inputs
and `.ph-mask` elements masked.

**What is never sent:** passwords, form contents, scanned/monitored URLs, contact-form text.

## Environments and noise

Every browser event carries these super properties:

| Property | Values | Use |
|---|---|---|
| `app_env` | `production` (www only), `preview`, `development` | Filter to `production`. |
| `is_internal` | bool | Your own traffic. Open any page once per browser with `?alm_internal=1` (`=0` clears). |
| `is_suspected_bot` | bool | Headless UAs and the "Firefox 109 / 800px" scraper (~20% of 2026 sessions). |

- `localhost`: the SDK loads but is opted out. Run `posthog.opt_in_capturing()` in the console to test.
- Automation browsers (`navigator.webdriver`, e.g. Playwright): the SDK does not start at all.
- Server events send only when `VERCEL_ENV=production`. `POSTHOG_SERVER_CAPTURE=1` forces on (testing), `=0` is a kill switch.
- `affiliate-link-monitor.vercel.app` page views redirect to www (API routes don't).

## Budget: free plan = 1M events/month, then events are dropped

2026 volume was ~2k events/month. Rules that keep it far from the cap:

- No per-keystroke events (`scan_url_entered` and `scan_input_focused` fire once per page load).
- **No per-check monitor events.** A Pro user can run 60 hourly monitors (~43k checks/month); per-check events
  would hit 1M with ~20 Pro users. Only state changes are sent: first check, and checks that find *more*
  problems than the previous one.
- Exceptions go to Sentry, not PostHog. Surveys, site apps, web experiments, dead-click capture are off.
- Replay is limited to engaged sessions (free: 5k recordings/month).
- `posthog-js` rate-limits itself (10 events/s, burst 100).

Before adding an event, ask: can this fire in a loop the user controls, or on a schedule? If yes, fire on state change.

## Events

`source` = where a scan or signup started: `landing`, `dashboard`, `link-health-scanner`, or a checker slug
(`amazon-broken-link-checker`, `pinterest-link-monitor`, …). Server events are marked **(S)**.

### Acquisition and scanning (anonymous or signed-in)

| Event | Fires when | Properties |
|---|---|---|
| `$pageview` / `$pageleave` | SDK, every route change | built-in; gives bounce rate and time on page |
| `$web_vitals` | SDK | LCP, INP, CLS per page |
| `$autocapture`, `$rageclick` | SDK | clicks, with element text |
| `scan_input_focused` | first focus of a scan box per page load | `source` |
| `scan_url_entered` | first time the box has >5 chars, per page load | `source`, `is_amazon_link` |
| `try_example_clicked` | example link button | `source` |
| `scan_started` | scan submitted (also starts replay) | `source`, `url_length`, `is_example`, `is_amazon_link` |
| `scan_completed` | scan returned | `source`, `total_links`, `broken_links`, `out_of_stock`, `has_broken_links`, `found_no_links`, `scan_duration_ms`, `is_example` |
| `scan_failed` | scan API error or network error | `source`, `status`, `reason` (`invalid_url`, `server_error`, `network_error`), `duration_ms` |
| `scan_limit_reached` | scan API 429 | `source`, `is_authenticated` |
| `scan_results_unlock_clicked` | "unlock full results" in a result preview | `source` |
| `cta_clicked` | tracked CTA links | `cta_location`, `cta_text`, `page_name` |

### Signup and auth

| Event | Fires when | Properties |
|---|---|---|
| `signup_modal_shown` | scan-result signup modal opens | `source` |
| `signup_form_started` | first focus of the email field on /signup | `source` |
| `signup_started` | email signup submitted | `method: email`, `source` |
| `google_auth_started` | Google button clicked (signup or login) | `source` |
| `signup_failed` | Supabase error, already-registered email, or exception | `method`, `source`, `error_code`, `error_status`, `error_message` or `reason` |
| **`user_signed_up`** | **(S)** OAuth callback for an account <10 min old; client after email signup with a real identity | `method` (`google`, `email`), `source` / `next_path`, `requires_confirmation` |
| `user_logged_in` | **(S)** OAuth callback for an older account; client after email login | `method` |
| `login_failed` | email or Google login error | `method`, `error_*` |
| `user_logged_out` | sign-out in this tab | – |
| `auth_callback_failed` | **(S)** OAuth code exchange failed or code missing | `reason`, `error_code` (anonymous) |
| `support_contacted` | **(S)** contact form sent | `has_account` |

### Activation (monitors)

| Event | Fires when | Properties |
|---|---|---|
| **`monitor_created`** | **(S)** POST /api/monitors created ≥1 monitor | `count`, `frequency`, `is_pro`, `is_first_monitor`, `monitors_total`, `is_bulk` |
| `monitor_limit_reached` | **(S)** plan limit hit | `is_pro`, `limit`, `current_count`, `requested` |
| `monitor_deleted` | **(S)** single or bulk delete | `count`, `method` |
| `monitor_first_check_completed` | **(S)** a monitor's first check (Inngest; the monitor has exactly one scan) | `monitor_id`, `frequency`, `links_total`, `broken_links`, `out_of_stock` |
| `monitor_issue_detected` | **(S)** a check found more problems than the previous one | same + `new_issues`, `is_first_check`, `alert_email_sent` |

### Monetization

| Event | Fires when | Properties |
|---|---|---|
| `upgrade_dialog_shown` / `_dismissed` / `_cta_clicked` | limit dialog | `is_authenticated`, `monitor_count`, … |
| `upgrade_clicked` | "Upgrade to Pro" button | `is_pro_currently`, `page_path`, `checkout_paused` |
| `checkout_paused_shown` | while `CHECKOUT_PAUSED` is true | `page_path` |
| `checkout_opened` / `checkout_failed` | checkout tab opened / failed | `reason` (`signed_out`, `api_error`, `popup_blocked`) |
| `subscription_cancel_requested` | **(S)** user cancels in settings | `period_end` |
| **`subscription_activated`** | **(S)** webhook: user becomes active (not on renewals) | `previous_status`, `trigger` |
| **`payment_succeeded`** | **(S)** webhook `payment.succeeded` | **`revenue`** (major units), **`currency`**, `payment_id`, `subscription_id`, `is_first_payment` |
| `payment_failed` | **(S)** webhook | `amount`, `currency`, `subscription_id` |
| `refund_succeeded` | **(S)** webhook | `revenue` (negative), `currency`, `payment_id` |
| `subscription_updated` | **(S)** webhook `updated`, `on_hold`, `failed` | `status`, `cancel_at_period_end`, `dodo_event` |
| `subscription_cancelled` / `subscription_expired` | **(S)** webhook | – |

Webhook events carry a uuid derived from Dodo's `webhook-id`, so a retried webhook is stored once.

## Person properties

| Property | Set by | How |
|---|---|---|
| `email`, `auth_provider` | identify, OAuth callback | `$set` |
| `signed_up_at` | identify, OAuth callback | `$set_once` |
| `plan` | callback (`free`, once), webhook (`pro` / `free`) | `$set_once` / `$set` |
| `subscription_status`, `subscription_cancel_at_period_end` | webhook, cancel API | `$set` |
| `monitors_count`, `first_monitor_at` | monitor API | `$set` / `$set_once` |
| `$initial_referrer`, `$initial_utm_*`, `$initial_current_url` | posthog-js on identify | first-touch attribution |

## Core funnels

1. **Acquisition → signup:** `$pageview` → `scan_started` → `scan_completed` → `user_signed_up`
2. **Activation:** `user_signed_up` → `monitor_created` (`is_first_monitor = true`) → `monitor_first_check_completed`
3. **Revenue:** `upgrade_clicked` → `checkout_opened` → `subscription_activated`
4. **Retention:** weekly return of identified users (`$pageview` by `person`), start event `user_signed_up`

## PostHog project setup (applied 2026-12-23)

Settings live in PostHog, not in this repo. If you change one, update this section.

- **Dashboard:** [SaaS Health](https://us.posthog.com/project/297092/dashboard/2549433) is the project home. It has
  KPIs, signups by method, the visitor and activation funnels, retention, upgrade intent, failures, and event volume.
- **"Filter out internal and test users"** (on by default for new insights) removes:
  `$host` localhost, `app_env` development or preview, `is_internal = true`, `is_suspected_bot = true`, and the
  owner's two accounts by person `email`. Events without these properties (older events, server events) are kept.
- **Revenue analytics:** event `payment_succeeded`, `revenue` in major units (`currencyAwareDecimal: false`),
  currency from `currency`, subscription from `subscription_id` (45-day drop-off). Refunds are not in it.
- **Customer analytics:** signup `user_signed_up`, payment `payment_succeeded`, subscription `subscription_activated`.
- **Replay:** recordings shorter than 3 seconds are not saved.
- **Alerts** (daily, email to the owner; the free plan allows 5):
  1. Signup or Google sign-in failed: any `signup_failed` or `auth_callback_failed` in a day.
  2. Scan failures above 5 per day.
  3. Payment failed: any `payment_failed` in a day.
  4. Event volume above 20k per day, which is the pace that would use 60% of the 1M free quota.
- **Legacy:** dashboards and insights from before this plan are renamed `[Legacy] …`, not deleted.
- **Backfill:** 21 `user_signed_up`, 4 `monitor_created` and 4 `monitor_first_check_completed` events were sent
  with their real timestamps from Supabase. They carry `backfilled: true` and `$lib: backfill`; filter on that
  to exclude them.

## Renamed in December 2026

Events before this branch used other names. Historical data is small and mostly polluted (see the
December 2026 audit), so dashboards start fresh rather than union old names.

| Old | New |
|---|---|
| `platform_scan_started/completed`, `health_scanner_started/completed`, `Scan Started` | `scan_started` / `scan_completed` + `source` |
| `platform_try_example`, `health_scanner_try_example` | `try_example_clicked` + `source` |
| `signup_completed` (client, email only) | `user_signed_up` (server for Google) |
| `signup_page_viewed` | `$pageview` on `/signup` |
| `Monitor Added`, `Monitor Deleted` (client, sent the URL) | `monitor_created`, `monitor_deleted` (server, no URL) |
| `Subscription Started` | `upgrade_clicked` |
| `Checkout Paused Dialog Shown` | `checkout_paused_shown` |
| `Subscription Success` (client polling, never fired) | `subscription_activated` + `payment_succeeded` (webhook) |

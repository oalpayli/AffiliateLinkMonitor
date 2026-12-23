import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr' // Using createServerClient directly since we need cookies
import { cookies } from 'next/headers'
import { safeRedirectPath } from '@/lib/safe-redirect'
import type { User } from '@supabase/supabase-js'
import { AnalyticsEvent } from '@/lib/analytics/events'
import { captureServerEventAfter } from '@/lib/analytics/server'

// An account created this recently is a signup finishing, not a returning login.
// Google signups only ever pass through here, so this is their single source of truth.
const NEW_ACCOUNT_WINDOW_MS = 10 * 60 * 1000

function trackAuthSuccess(user: User, next: string) {
    const method = (user.app_metadata?.provider as string | undefined) ?? 'unknown'
    const isNew = Date.now() - new Date(user.created_at).getTime() < NEW_ACCOUNT_WINDOW_MS

    captureServerEventAfter({
        distinctId: user.id,
        event: isNew ? AnalyticsEvent.UserSignedUp : AnalyticsEvent.UserLoggedIn,
        properties: { method, next_path: next },
        set: { email: user.email ?? null, auth_provider: method },
        // plan only defaults to free; the Dodo webhook overwrites it with $set on upgrade
        setOnce: { signed_up_at: user.created_at, plan: 'free' },
    })
}

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    // Only same-site paths: "next=@evil.com" would otherwise turn
    // `${origin}${next}` into a redirect to evil.com
    const next = safeRedirectPath(searchParams.get('next'))

    if (code) {
        const cookieStore = await cookies()
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
                        } catch {
                            // The `setAll` method was called from a Server Component.
                            // This can be ignored if you have middleware refreshing
                            // user sessions.
                        }
                    },
                },
            }
        )
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            if (data.user) trackAuthSuccess(data.user, next)
            return NextResponse.redirect(`${origin}${next}`)
        }
        // Previously swallowed silently, which hid months of failed Google sign-ins
        console.error('[AUTH_CALLBACK] exchangeCodeForSession failed:', error.code, error.status, error.message)
        captureServerEventAfter({
            event: AnalyticsEvent.AuthCallbackFailed,
            properties: { reason: 'exchange_failed', error_code: error.code ?? null, error_status: error.status ?? null },
        })
    } else {
        console.error('[AUTH_CALLBACK] missing code param:', searchParams.get('error'), searchParams.get('error_description'))
        captureServerEventAfter({
            event: AnalyticsEvent.AuthCallbackFailed,
            properties: { reason: 'missing_code', error_code: searchParams.get('error') },
        })
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}

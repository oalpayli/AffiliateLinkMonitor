import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr' // Using createServerClient directly since we need cookies
import { cookies } from 'next/headers'
import { safeRedirectPath } from '@/lib/safe-redirect'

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
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`)
        }
        // Previously swallowed silently, which hid months of failed Google sign-ins
        console.error('[AUTH_CALLBACK] exchangeCodeForSession failed:', error.code, error.status, error.message)
    } else {
        console.error('[AUTH_CALLBACK] missing code param:', searchParams.get('error'), searchParams.get('error_description'))
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}

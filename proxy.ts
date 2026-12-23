import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

// Pages that require a signed-in user. Everything else is public.
// API routes enforce auth themselves via requireAuth().
const protectedPrefixes = ['/dashboard', '/settings', '/scans']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getClaims refreshes an expired session (writing new cookies) and verifies the
  // JWT locally when the project uses asymmetric signing keys, so most requests
  // skip the extra round trip to Supabase Auth that getUser() always made.
  // Pages and API routes still verify the user with getUser() before reading data.
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = !!data?.claims?.sub

  const pathname = request.nextUrl.pathname
  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtected && !isSignedIn) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    // alm-r is the PostHog reverse proxy (next.config.ts rewrites): it needs no auth,
    // and running Supabase here would add a round trip to every analytics request.
    '/((?!_next|alm-r/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}

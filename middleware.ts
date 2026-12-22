import { updateSession } from '@/lib/supabase/middleware'

import { NextRequest, NextResponse } from 'next/server'

// Pages that require a signed-in user. Everything else is public.
// (The old allow-list contained '/', and `startsWith('/')` matched every path,
// so nothing was actually protected.) API routes enforce auth themselves via requireAuth().
const protectedPrefixes = ['/dashboard', '/settings', '/scans']

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Unified auth check and session update
  const { response, user } = await updateSession(request)

  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtected && !user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}

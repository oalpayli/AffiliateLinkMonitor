import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * The signed-in user, verified with Supabase Auth.
 * Wrapped in React `cache` so pages and server components that call it several
 * times during one render share a single network round trip.
 */
export const getCurrentUser = cache(async () => {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
        return null
    }

    return user
})

export async function requireAuth() {
    const user = await getCurrentUser()
    if (!user) {
        throw new Error('Unauthorized')
    }
    return user
}

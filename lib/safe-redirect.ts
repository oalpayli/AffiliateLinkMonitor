/**
 * Returns `next` only if it is a same-site path such as "/dashboard?tab=1".
 * Anything that could leave the site ("https://evil.com", "//evil.com",
 * "/\\evil.com", "@evil.com" appended to an origin) falls back to `fallback`.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = '/dashboard'): string {
    if (!next || typeof next !== 'string') return fallback;
    if (!next.startsWith('/')) return fallback;
    if (next.startsWith('//') || next.startsWith('/\\')) return fallback;
    if (/[\u0000-\u001f\\]/.test(next)) return fallback;
    return next;
}

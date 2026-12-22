import { MetadataRoute } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import { categories } from '@/lib/blog-categories';

const BASE_URL = 'https://www.affiliatelinkmonitoring.com';

// Built once at build time from the app/ directory, so new pages are never forgotten.
export const dynamic = 'force-static';

// Used when a page doesn't declare its own `dateModified`.
const DEFAULT_LAST_MODIFIED = '2026-12-22';

// Private, auth or utility routes that must not be indexed.
const EXCLUDED = /^\/(dashboard|settings|scans|login|signup|reset-password|update-password|auth|api)(\/|$)/;

const APP_DIR = path.join(process.cwd(), 'app');

/** Walks app/ and returns [route, pageFile] for every static page.tsx. */
function findStaticPages(dir: string, route = ''): Array<[string, string]> {
    const results: Array<[string, string]> = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name.startsWith('_') || entry.name.startsWith('[')) continue; // private / dynamic
            // Route groups like (auth) don't add a URL segment.
            const segment = entry.name.startsWith('(') ? '' : `/${entry.name}`;
            results.push(...findStaticPages(full, route + segment));
        } else if (entry.name === 'page.tsx') {
            results.push([route || '/', full]);
        }
    }
    return results;
}

/** Reads the newest `dateModified: 'YYYY-MM-DD'` declared in the page source, if any. */
function lastModifiedFor(file: string): Date {
    const source = fs.readFileSync(file, 'utf8');
    const dates = [...source.matchAll(/dateModified:\s*['"`](\d{4}-\d{2}-\d{2})/g)].map(m => m[1]).sort();
    return new Date(dates.at(-1) ?? DEFAULT_LAST_MODIFIED);
}

export default function sitemap(): MetadataRoute.Sitemap {
    const pages = findStaticPages(APP_DIR)
        .filter(([route]) => !EXCLUDED.test(route))
        .map(([route, file]) => ({
            url: route === '/' ? BASE_URL : `${BASE_URL}${route}`,
            lastModified: lastModifiedFor(file),
        }));

    const categoryPages = Object.keys(categories).map((slug) => ({
        url: `${BASE_URL}/blog/category/${slug}`,
        lastModified: new Date(DEFAULT_LAST_MODIFIED),
    }));

    return [...pages, ...categoryPages].sort((a, b) => a.url.localeCompare(b.url));
}

import { prisma } from '../db.ts';
import { scrapeAffiliateLinks, checkLinkHealth } from './idx.ts';
import { assertPublicHttpUrl } from '../url-safety.ts';

interface LinkResult {
    href: string;
    status: 'healthy' | 'broken' | 'error';
    statusCode: number;
    stockStatus?: 'in_stock' | 'out_of_stock' | 'unknown';
}

export interface ScanOwner {
    /** Scan belongs to this monitor (owned through monitor.userId). */
    monitorId?: string;
    /** Signed-in user who ran a manual scan. */
    userId?: string;
}

export async function saveScanResult(url: string, affiliateLinks: LinkResult[], owner: ScanOwner = {}) {
    try {
        const scan = await prisma.scan.create({
            data: {
                url,
                monitorId: owner.monitorId,
                userId: owner.userId,
                links: {
                    create: affiliateLinks.map(link => ({
                        href: link.href,
                        status: link.status,
                        statusCode: link.statusCode,
                        stockStatus: link.stockStatus || 'unknown'
                    }))
                }
            },
            include: {
                links: true
            }
        });
        return scan;
    } catch (error) {
        console.error('Error saving scan result:', error);
        throw error;
    }
}

export async function performFullScan(url: string, owner: ScanOwner = {}) {
    // 0. Never fetch private, loopback or metadata addresses on a user's behalf (SSRF)
    await assertPublicHttpUrl(url);

    // 1. Scrape for links
    const result = await scrapeAffiliateLinks(url);

    // 2. Check health of affiliate links
    const processedLinks: Array<{
        href: string,
        status: 'healthy' | 'broken' | 'error',
        statusCode: number,
        stockStatus: 'in_stock' | 'out_of_stock' | 'unknown'
    }> = [];

    // IMPORTANT: If the URL being scanned is itself an affiliate link (e.g., amzn.to/xyz),
    // we should check it even if we found no links on the page
    let linksToCheck = result.affiliateLinks;

    if (linksToCheck.length === 0) {
        // Check if the URL itself is an affiliate link
        const { isAffiliateLink } = await import('./idx.ts');
        if (isAffiliateLink(url)) {
            console.log(`[Scan] URL itself is an affiliate link, adding to check list: ${url}`);
            linksToCheck = [{ href: url, text: 'Direct Link', status: 'unchecked' as const }];
        }
    }

    if (linksToCheck.length > 0) {
        // Process links in parallel batches of 5 for speed
        const BATCH_SIZE = 5;

        for (let i = 0; i < linksToCheck.length; i += BATCH_SIZE) {
            const batch = linksToCheck.slice(i, i + BATCH_SIZE);

            // Process batch in parallel
            const batchResults = await Promise.all(
                batch.map(async (link) => {
                    const health = await checkLinkHealth(link.href);
                    return {
                        href: link.href,
                        status: health.status as 'healthy' | 'broken' | 'error',
                        statusCode: health.statusCode,
                        stockStatus: health.stockStatus
                    };
                })
            );

            processedLinks.push(...batchResults);

            // Small delay between batches to avoid overwhelming the target
            if (i + BATCH_SIZE < linksToCheck.length) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
    }

    // 3. Save to DB
    const scan = await saveScanResult(url, processedLinks, owner);
    return scan;
}

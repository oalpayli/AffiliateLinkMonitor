import axios from 'axios';
import * as cheerio from 'cheerio';

interface ScraperResult {
  url: string;
  totalLinks: number;
  affiliateLinks: Array<{
    href: string;
    text: string;
    status: 'unchecked' | 'healthy' | 'broken';
    statusCode?: number;
  }>;
}

// Common affiliate networks to look for
// Common affiliate networks to look for
const AFFILIATE_DOMAINS = [
  'amzn.to',
  'amazon.com',
  'shareasale.com',
  'cj.com',
  'rakuten.com',
  'impact.com',
  'clickbank.net',
  'avangate.com',
  'refexion.com',
  'partnerstack.com',
  'geni.us',
  'bit.ly',
  // New additions
  'cna.st',
  'howl.me',
  'skimresources.com',
  'viglink.com',
  'rstyle.me',
  'shopstyle.com',
  'list-manage.com'
];

// Common affiliate query parameters
const AFFILIATE_PARAMS = [
  'ref',
  'aff',
  'affiliate',
  'tag', // Amazon
  'partner',
  'via',
  'utm_source=affiliate'
];

// Common affiliate URL path patterns
const AFFILIATE_PATHS = [
  '/go/',
  '/out/',
  '/ref/',
  '/recommend/',
  '/referral/',
  '/aff/'
];

export function isAffiliateLink(href: string): boolean {
  try {
    const url = new URL(href);
    const lowerHref = href.toLowerCase();

    // 1. Check known domains
    if (AFFILIATE_DOMAINS.some(domain => url.hostname.includes(domain))) {
      return true;
    }

    // 2. Check query parameters
    if (AFFILIATE_PARAMS.some(param => url.searchParams.has(param) || lowerHref.includes(param + '='))) {
      return true;
    }

    // 3. Check path patterns
    if (AFFILIATE_PATHS.some(path => url.pathname.includes(path))) {
      return true;
    }

    return false;
  } catch (e) {
    return false;
  }
}

import { scrapeDynamicContent } from './browser.ts';

export async function scrapeAffiliateLinks(url: string): Promise<ScraperResult> {
  // If the input URL is already a direct affiliate link, skip the full page scrape entirely.
  // The core purpose is to monitor these links directly, not scrape their sub-links (which causes bot detection on Amazon).
  if (isAffiliateLink(url)) {
    console.log(`[Scraper] URL is a direct affiliate link, skipping page scrape: ${url}`);
    return {
      url,
      totalLinks: 1,
      affiliateLinks: [{
        href: url,
        text: 'Direct Link',
        status: 'unchecked'
      }]
    };
  }

  // Strategy: Try Fast Scraper (Axios) -> Fallback to Slow Scraper (Puppeteer)
  let links: Array<{ href: string; text: string }> = [];

  try {
    // 1. Fast Path
    console.log(`[Scraper] Attempting fast scrape for: ${url}`);
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AffiliateLinkMonitor/1.0; +http://localhost)'
      },
      timeout: 5000 // Short timeout for fast path
    });

    const $ = cheerio.load(response.data);
    $('a').each((_, element) => {
      const href = $(element).attr('href');
      const text = $(element).text().trim();
      if (href && (href.startsWith('http') || href.startsWith('https'))) {
        links.push({ href, text });
      }
    });

  } catch (error) {
    console.warn(`[Scraper] Fast scrape failed for ${url}, switching to browser...`);
  }

  // 2. Check Quality of Fast Scraper Results
  const affiliateLinksFoundFast = links.filter(l => isAffiliateLink(l.href));

  // If we found nothing useful, or if it failed completely, use the Browser
  if (affiliateLinksFoundFast.length === 0) {
    console.log(`[Scraper] Fast scraper found no affiliate links. Launching Browser for: ${url}`);
    try {
      links = await scrapeDynamicContent(url);
    } catch (browserError) {
      console.error(`[Scraper] Browser scrape also failed:`, browserError);
      // If both fail, we just return empty list (or whatever partial links we had)
    }
  }

  // Filter for affiliate links
  const affiliateLinks = links.filter(link => {
    try {
      return isAffiliateLink(link.href);
    } catch (e) {
      return false;
    }
  }).map(link => ({
    ...link,
    status: 'unchecked' as const
  }));

  return {
    url,
    totalLinks: links.length,
    affiliateLinks
  };
}

// Browser-like User Agent to avoid bot detection (especially Amazon)
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function detectStockStatus(html: string): 'in_stock' | 'out_of_stock' | 'unknown' {
  if (!html) return 'unknown';
  const lowerHtml = html.toLowerCase();

  // 1. Check Schema.org FIRST (most reliable if present and correct)
  if (lowerHtml.includes('schema.org/outofstock')) {
    return 'out_of_stock';
  }
  if (lowerHtml.includes('schema.org/instock')) {
    return 'in_stock';
  }

  // 2. Parse HTML to check VISIBLE text only (avoids matching JSON/Script variables)
  const $ = cheerio.load(html);
  $('script').remove();
  $('style').remove();
  $('noscript').remove();

  // Get visible text, collapse whitespace
  const visibleText = $('body').text().replace(/\s+/g, ' ').toLowerCase();

  // 3. Check for specific keywords in visible text
  const oosKeywords = [
    'currently unavailable',
    'out of stock',
    'sold out',
    'temporarily out of stock',
    'no longer available',
    // Turkish keywords
    'stokta yok',
    'tükendi',
    'temin edilememektedir',
    'satışa kapalı',
    'bu ürün şu an satılamamaktadır'
  ];

  // Specific check for "Currently Unavailable" to avoid geolocation false positives?
  // If we see "cannot be shipped to", we might want to be careful.
  // But for now, just checking visible text solves the JSON match issue.

  if (oosKeywords.some(keyword => visibleText.includes(keyword))) {
    // Special check: If "Currently Unavailable" is found, but it might be due to shipping...
    // For now, let's assume if it says unavailable, it is.
    return 'out_of_stock';
  }

  return 'unknown';
}

const isAmazonUrl = (url: string) => url.includes('amazon.') || url.includes('amzn.');
const isAmazonProductUrl = (url: string) => isAmazonUrl(url) && /\/(dp|gp\/product)\/[A-Z0-9]{10}/i.test(url);

// Amazon "page not found" — the product/link is genuinely gone.
function detectAmazonErrorPage(html: string, url: string): boolean {
  if (!isAmazonUrl(url) || typeof html !== 'string') return false;
  const lowerHtml = html.toLowerCase();
  const notFoundIndicators = [
    'looking for something',
    'web address you entered is not a functioning page',
    'page you requested cannot be found',
    'sorry, we couldn\'t find that page',
  ];
  return notFoundIndicators.some(indicator => lowerHtml.includes(indicator));
}

// Bot wall / captcha / temporary error page — the link may be fine, we just couldn't see it.
function detectBotBlockPage(html: string, url: string): boolean {
  if (typeof html !== 'string') return false;
  const lowerHtml = html.toLowerCase();
  if (isAmazonUrl(url)) {
    const amazonBlockIndicators = [
      'enter the characters you see below',
      'to discuss automated access to amazon data',
      'api-services-support@amazon.com',
      '/errors/validatecaptcha',
      'something went wrong on our end', // 503 "dogs of amazon" page
    ];
    if (amazonBlockIndicators.some(i => lowerHtml.includes(i))) return true;
  }
  return lowerHtml.includes('cf-chl-') || lowerHtml.includes('attention required! | cloudflare');
}

// Status codes that usually mean "we were blocked / rate limited", not "link is dead".
const BLOCKED_STATUS_CODES = [403, 429, 503, 999];
// Network errors that mean the link really does not resolve.
const HARD_NETWORK_ERRORS = ['ENOTFOUND', 'EAI_AGAIN', 'ERR_INVALID_URL', 'ECONNREFUSED'];

type HealthStatus = 'healthy' | 'broken' | 'error';
type StockStatus = 'in_stock' | 'out_of_stock' | 'unknown';
export interface LinkHealthResult {
  /** 'error' = could not verify (blocked, rate-limited, timed out). Never alert on it. */
  status: HealthStatus;
  statusCode: number;
  stockStatus: StockStatus;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function httpGet(url: string) {
  return axios.get(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
    validateStatus: () => true,
    timeout: 8000,
    maxRedirects: 5,
  });
}

/** Classify an HTML page that loaded with a 2xx/3xx status. */
function classifyPage(html: string, url: string, statusCode: number): LinkHealthResult {
  if (detectBotBlockPage(html, url)) return { status: 'error', statusCode, stockStatus: 'unknown' };
  if (detectAmazonErrorPage(html, url)) return { status: 'broken', statusCode, stockStatus: 'unknown' };
  // Amazon often serves bots a generic shell page with no product on it. Without the product title
  // we cannot tell whether the product exists, so don't claim it's healthy.
  if (isAmazonProductUrl(url) && typeof html === 'string' && !html.includes('id="productTitle"')) {
    return { status: 'error', statusCode, stockStatus: 'unknown' };
  }
  return { status: 'healthy', statusCode, stockStatus: detectStockStatus(html) };
}

/** Last resort: load the page in a real browser. Returns null if the browser itself failed. */
async function checkWithBrowser(url: string): Promise<LinkHealthResult | null> {
  try {
    const { fetchPageWithStatus } = await import('./browser.ts');
    const { html, status } = await fetchPageWithStatus(url);
    if (BLOCKED_STATUS_CODES.includes(status)) {
      // Still blocked — unless the page clearly says "not found", we can't tell.
      return detectAmazonErrorPage(html, url)
        ? { status: 'broken', statusCode: status, stockStatus: 'unknown' }
        : { status: 'error', statusCode: status, stockStatus: 'unknown' };
    }
    if (status >= 400) return { status: 'broken', statusCode: status, stockStatus: 'unknown' };
    return classifyPage(html, url, status || 200);
  } catch (browserErr) {
    console.error('[LinkCheck] Browser fallback failed:', browserErr);
    return null;
  }
}

/** GET with one retry on blocked status codes, then a real-browser fallback. */
async function checkWithGet(url: string, headStatus: number): Promise<LinkHealthResult> {
  let lastStatus = headStatus;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await httpGet(url);
      lastStatus = res.status;
      if (res.status >= 200 && res.status < 400) {
        const result = classifyPage(res.data, url, res.status);
        if (result.status !== 'error') return result;
      } else if (!BLOCKED_STATUS_CODES.includes(res.status)) {
        // 404, 410, 500 etc. — a real answer from the server.
        return { status: 'broken', statusCode: res.status, stockStatus: 'unknown' };
      }
    } catch (err) {
      const code = axios.isAxiosError(err) ? err.code : undefined;
      if (code && HARD_NETWORK_ERRORS.includes(code)) {
        return { status: 'broken', statusCode: 0, stockStatus: 'unknown' };
      }
      lastStatus = 0;
    }
    if (attempt === 0) await sleep(1500);
  }

  console.log(`[LinkCheck] ${url} blocked or unreachable (last status ${lastStatus}), trying browser...`);
  const browserResult = await checkWithBrowser(url);
  if (browserResult) return browserResult;

  // We were blocked every way we tried: report "could not verify", not "broken".
  return { status: 'error', statusCode: lastStatus, stockStatus: 'unknown' };
}

export async function checkLinkHealth(url: string): Promise<LinkHealthResult> {
  let headStatus = 0;
  try {
    const response = await axios.head(url, {
      headers: { 'User-Agent': USER_AGENT },
      validateStatus: () => true,
      timeout: 5000,
      maxRedirects: 5
    });
    headStatus = response.status;

    if (response.status >= 200 && response.status < 400) {
      // HEAD is fine — GET the page to detect stock status and soft error pages.
      try {
        const getResponse = await httpGet(url);
        if (getResponse.status >= 200 && getResponse.status < 400) {
          const result = classifyPage(getResponse.data, url, getResponse.status);
          // A bot wall on GET after a good HEAD: the link resolves, we just can't read stock.
          return result.status === 'error'
            ? { status: 'healthy', statusCode: response.status, stockStatus: 'unknown' }
            : result;
        }
      } catch {
        // fall through
      }
      return { status: 'healthy', statusCode: response.status, stockStatus: 'unknown' };
    }

    // 404/410 etc. on HEAD are real answers, but some servers reject HEAD (405) or bots (403/503/999).
    if (![405, ...BLOCKED_STATUS_CODES].includes(response.status) && response.status < 500) {
      return { status: 'broken', statusCode: response.status, stockStatus: 'unknown' };
    }
  } catch (error) {
    const code = axios.isAxiosError(error) ? error.code : undefined;
    if (code && HARD_NETWORK_ERRORS.includes(code)) {
      return { status: 'broken', statusCode: 0, stockStatus: 'unknown' };
    }
    // Timeout / reset on HEAD — some servers drop HEAD requests; try GET.
  }

  return checkWithGet(url, headStatus);
}

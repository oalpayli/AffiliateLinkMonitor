import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export class UnsafeUrlError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'UnsafeUrlError';
    }
}

function ipv4ToInt(ip: string): number {
    return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

function inRange(ip: string, cidr: string): boolean {
    const [base, bits] = cidr.split('/');
    const mask = Number(bits) === 0 ? 0 : (~0 << (32 - Number(bits))) >>> 0;
    return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

const BLOCKED_V4 = [
    '0.0.0.0/8',      // "this" network
    '10.0.0.0/8',     // private
    '100.64.0.0/10',  // carrier-grade NAT
    '127.0.0.0/8',    // loopback
    '169.254.0.0/16', // link-local, cloud metadata
    '172.16.0.0/12',  // private
    '192.0.0.0/24',   // IETF protocol assignments
    '192.168.0.0/16', // private
    '198.18.0.0/15',  // benchmarking
    '224.0.0.0/4',    // multicast
    '240.0.0.0/4',    // reserved, broadcast
];

export function isPrivateAddress(ip: string): boolean {
    const version = isIP(ip);
    if (version === 4) return BLOCKED_V4.some(cidr => inRange(ip, cidr));
    if (version === 6) {
        const v6 = ip.toLowerCase();
        const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
        if (mapped) return isPrivateAddress(mapped[1]);
        return (
            v6 === '::' ||
            v6 === '::1' ||
            v6.startsWith('fc') || v6.startsWith('fd') || // unique local
            /^fe[89ab]/.test(v6) ||                       // link-local
            v6.startsWith('ff')                           // multicast
        );
    }
    return true; // not an IP at all: treat as unsafe
}

/**
 * Rejects URLs the server must not fetch on a user's behalf: non-http(s) schemes,
 * credentials in the URL, and hosts that resolve to private, loopback, link-local
 * or metadata addresses (SSRF). Redirects are not re-checked here.
 */
export async function assertPublicHttpUrl(raw: string): Promise<URL> {
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        throw new UnsafeUrlError('Invalid URL');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new UnsafeUrlError('Only http and https URLs can be scanned');
    }
    if (url.username || url.password) {
        throw new UnsafeUrlError('URLs with credentials are not allowed');
    }

    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) {
        throw new UnsafeUrlError('This address cannot be scanned');
    }

    let addresses: string[];
    if (isIP(host)) {
        addresses = [host];
    } else {
        try {
            addresses = (await lookup(host, { all: true })).map(a => a.address);
        } catch {
            throw new UnsafeUrlError('Could not resolve this address');
        }
    }

    if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
        throw new UnsafeUrlError('This address cannot be scanned');
    }

    return url;
}

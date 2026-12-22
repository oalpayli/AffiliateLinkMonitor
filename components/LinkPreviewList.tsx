'use client';

import { CheckCircle2, XCircle, HelpCircle, Lock, ArrowRight, PackageX } from 'lucide-react';

export interface PreviewLink {
    href: string;
    status: string;
    statusCode?: number;
    stockStatus?: string;
}

/** Number of links shown to anonymous visitors before the signup prompt. */
export const FREE_PREVIEW_COUNT = 3;

/**
 * 'error' means the target blocked or rate-limited our checker (e.g. Amazon 503 bot wall),
 * so the link could not be verified — it is NOT reported as broken.
 */
export function countLinkStatuses(links: PreviewLink[]) {
    const broken = links.filter(l => l.status === 'broken').length;
    const unverified = links.filter(l => l.status === 'error').length;
    const outOfStock = links.filter(l => l.stockStatus === 'out_of_stock').length;
    return { total: links.length, broken, unverified, outOfStock, healthy: links.length - broken - unverified };
}

function StatusIcon({ status, stockStatus }: { status: string; stockStatus?: string }) {
    if (status === 'broken') return <XCircle className="h-5 w-5 text-red-400 flex-shrink-0" aria-label="Broken" />;
    if (status === 'error') return <HelpCircle className="h-5 w-5 text-amber-400 flex-shrink-0" aria-label="Could not verify" />;
    if (stockStatus === 'out_of_stock') return <PackageX className="h-5 w-5 text-yellow-400 flex-shrink-0" aria-label="Out of stock" />;
    return <CheckCircle2 className="h-5 w-5 text-emerald-400 flex-shrink-0" aria-label="Healthy" />;
}

function StatusBadge({ link }: { link: PreviewLink }) {
    if (link.status === 'error') {
        return <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 whitespace-nowrap">Couldn&apos;t verify</span>;
    }
    if (link.stockStatus === 'out_of_stock') {
        return <span className="text-xs px-2 py-0.5 rounded bg-yellow-500/10 text-yellow-300 whitespace-nowrap">Out of stock</span>;
    }
    const broken = link.status === 'broken';
    return (
        <span className={`text-xs font-mono px-2 py-0.5 rounded ${broken ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
            {link.statusCode || (broken ? 'ERR' : 'OK')}
        </span>
    );
}

interface LinkPreviewListProps {
    links: PreviewLink[];
    unlocked: boolean;
    onUnlock: () => void;
}

export default function LinkPreviewList({ links, unlocked, onUnlock }: LinkPreviewListProps) {
    if (links.length === 0) return null;

    // Anonymous visitors see problem links first, so the preview is useful on its own.
    const ordered = unlocked
        ? links
        : [...links].sort((a, b) => rank(a) - rank(b));
    const visible = unlocked ? ordered : ordered.slice(0, FREE_PREVIEW_COUNT);
    const hiddenCount = links.length - visible.length;
    const { unverified } = countLinkStatuses(links);

    return (
        <div className="space-y-2">
            {visible.map((link, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-slate-950/50 rounded-lg border border-slate-800 text-left">
                    <StatusIcon status={link.status} stockStatus={link.stockStatus} />
                    <span className="text-sm text-slate-300 truncate flex-1 min-w-0">{link.href}</span>
                    <StatusBadge link={link} />
                </div>
            ))}

            {hiddenCount > 0 && (
                <button
                    type="button"
                    onClick={onUnlock}
                    className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border border-dashed border-violet-500/40 bg-violet-500/5 text-sm text-violet-300 hover:bg-violet-500/10 transition-colors"
                >
                    <Lock className="h-4 w-4" />
                    +{hiddenCount} more link{hiddenCount !== 1 ? 's' : ''} — sign up free to see all and get alerts
                    <ArrowRight className="h-4 w-4" />
                </button>
            )}

            {unverified > 0 && (
                <p className="text-xs text-slate-400 pt-1">
                    &quot;Couldn&apos;t verify&quot; means the site blocked or rate-limited our checker, not that the link is broken.
                    Monitored links are re-checked automatically.
                </p>
            )}
        </div>
    );
}

function rank(link: PreviewLink) {
    if (link.status === 'broken') return 0;
    if (link.stockStatus === 'out_of_stock') return 1;
    if (link.status === 'error') return 2;
    return 3;
}

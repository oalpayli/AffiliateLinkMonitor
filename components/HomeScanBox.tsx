'use client';

import { useState, useEffect } from 'react';
import { ArrowRight, Zap, AlertCircle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { track, trackOnce, AnalyticsEvent } from '@/lib/analytics/client';
import Link from 'next/link';
import UpgradeDialog from '@/components/UpgradeDialog';
import SignupModal, { getPendingScanResults } from '@/components/SignupModal';
import LinkPreviewList, { countLinkStatuses } from '@/components/LinkPreviewList';

interface ScanResult {
    url: string;
    totalLinks: number;
    affiliateLinks: number;
    brokenLinks: number;
    oosLinks: number;
    links: Array<{
        href: string;
        status: string;
        statusCode?: number;
        stockStatus?: string;
    }>;
}

export default function HomeScanBox() {
    const [scanUrl, setScanUrl] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [error, setError] = useState('');
    const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
    const [upgradeMessage, setUpgradeMessage] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [wasExampleScan, setWasExampleScan] = useState(false);

    // Signup gate state
    const [showSignupModal, setShowSignupModal] = useState(false);
    const [signupCompleted, setSignupCompleted] = useState(false);

    // Restore scan results after OAuth redirect
    useEffect(() => {
        const pending = getPendingScanResults();
        if (pending && pending.source === 'homepage') {
            setScanResult(pending.result as ScanResult);
            setSignupCompleted(true); // User already signed up via OAuth
        }
    }, []);

    // The URL is passed in by the example button: reading scanUrl state right after
    // setScanUrl() would still see the old (empty) value and silently skip the scan.
    const handleScan = async (urlOverride?: string, isExample = false) => {
        const targetUrl = (urlOverride ?? scanUrl).trim();
        if (!targetUrl) return;

        // A local, not state: state read later in this function would be the previous render's
        const startTime = Date.now();
        const isAmazonLink = targetUrl.includes('amazon') || targetUrl.includes('amzn');
        track(AnalyticsEvent.ScanStarted, {
            source: 'landing',
            url_length: targetUrl.length,
            is_amazon_link: isAmazonLink,
            is_example: isExample,
        });

        setIsScanning(true);
        setError('');
        setScanResult(null);

        try {
            const res = await fetch('/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: targetUrl })
            });

            if (!res.ok) {
                if (res.status === 429) {
                    const data = await res.json();
                    track(AnalyticsEvent.ScanLimitReached, {
                        source: 'landing',
                        is_authenticated: !!data.isAuthenticated,
                    });
                    setUpgradeMessage(data.error || 'Scan limit reached. Sign up for more scans!');
                    setIsAuthenticated(data.isAuthenticated || false);
                    setShowUpgradeDialog(true);
                    setIsScanning(false);
                    return;
                }
                track(AnalyticsEvent.ScanFailed, {
                    source: 'landing',
                    status: res.status,
                    reason: res.status === 400 ? 'invalid_url' : 'server_error',
                    duration_ms: Date.now() - startTime,
                });
                setError('Scan failed. Please enter a valid URL.');
                return;
            }

            const data = await res.json();

            const totalLinks = data.links?.length || 0;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const brokenLinks = data.links?.filter((l: any) => l.status === 'broken').length || 0;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const oosLinks = data.links?.filter((l: any) => l.stockStatus === 'out_of_stock').length || 0;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const affiliateLinks = data.links?.filter((l: any) =>
                l.href?.includes('amazon') ||
                l.href?.includes('shareasale') ||
                l.href?.includes('cj.com') ||
                l.href?.includes('affiliate')
            ).length || 0;

            const result = {
                url: data.url,
                totalLinks,
                affiliateLinks,
                brokenLinks,
                oosLinks,
                links: data.links || []
            };

            setScanResult(result);

            track(AnalyticsEvent.ScanCompleted, {
                source: 'landing',
                total_links: totalLinks,
                broken_links: brokenLinks,
                healthy_links: totalLinks - brokenLinks,
                out_of_stock: oosLinks,
                affiliate_links: affiliateLinks,
                scan_duration_ms: Date.now() - startTime,
                has_broken_links: brokenLinks > 0,
                found_no_links: totalLinks === 0,
                is_amazon_link: isAmazonLink,
                is_example: isExample,
            });
        } catch {
            track(AnalyticsEvent.ScanFailed, {
                source: 'landing',
                reason: 'network_error',
                duration_ms: Date.now() - startTime,
            });
            setError('Scan failed. Please enter a valid URL.');
        } finally {
            setIsScanning(false);
        }
    };

    return (
        <>
            {/* Magic Box */}
            <div className="max-w-2xl mx-auto mb-6">
                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-2 backdrop-blur-sm hover:border-violet-500/30 transition-all duration-300 shadow-2xl shadow-violet-500/5">
                    <div className="flex flex-col sm:flex-row gap-2">
                        <input
                            type="url"
                            placeholder="https://amzn.to/xyz OR https://yourblog.com/article"
                            value={scanUrl}
                            onFocus={() => trackOnce('landing:focus', AnalyticsEvent.ScanInputFocused, { source: 'landing' })}
                            onChange={(e) => {
                                setScanUrl(e.target.value);
                                // Once per page load, not per keystroke
                                if (e.target.value.length > 5) {
                                    trackOnce('landing:url', AnalyticsEvent.ScanUrlEntered, {
                                        source: 'landing',
                                        is_amazon_link: e.target.value.includes('amazon') || e.target.value.includes('amzn'),
                                    });
                                }
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                            disabled={isScanning}
                            className="flex-1 px-6 py-4 bg-slate-950/50 border border-slate-800 rounded-xl text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500/50 transition-all disabled:opacity-50"
                        />
                        <button
                            onClick={() => handleScan()}
                            disabled={isScanning || !scanUrl.trim()}
                            className="btn-primary px-8 py-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap min-w-[160px]"
                        >
                            {isScanning ? (
                                <div className="flex flex-col items-center gap-1">
                                    <div className="flex items-center gap-2">
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                        <span>Scanning...</span>
                                    </div>
                                    <span className="text-xs opacity-75 animate-pulse">
                                        Checking links
                                    </span>
                                </div>
                            ) : (
                                <>
                                    Check Link
                                    <ArrowRight className="h-5 w-5" />
                                </>
                            )}
                        </button>
                    </div>

                    {/* Try Example Button */}
                    <div className="mt-3 flex items-center justify-center gap-2">
                        <button
                            onClick={() => {
                                const exampleUrl = 'https://www.amazon.com/dp/B0BSHF7WHW';
                                setScanUrl(exampleUrl);
                                setWasExampleScan(true);
                                track(AnalyticsEvent.TryExampleClicked, { source: 'landing' });
                                if (!isScanning) handleScan(exampleUrl, true);
                            }}
                            disabled={isScanning}
                            className="text-sm text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed py-4"
                        >
                            <Zap className="h-3.5 w-3.5" />
                            Try with example link
                        </button>
                    </div>
                </div>
                {error && (
                    <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-sm flex items-center gap-2">
                        <AlertCircle className="h-4 w-4" />
                        {error}
                    </div>
                )}
            </div>

            {/* Signup Gate — show after scan completes */}
            <SignupModal
                isOpen={showSignupModal}
                onClose={() => setShowSignupModal(false)}
                onSuccess={() => {
                    setShowSignupModal(false);
                    setSignupCompleted(true);
                }}
                scanContext="homepage"
                pendingScanData={{ source: 'homepage', result: scanResult }}
            />

            {/* Scan Result Modal — summary + first links are public; full list unlocks with signup */}
            {scanResult && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => { setScanResult(null); setWasExampleScan(false); }}>
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-8 relative shadow-2xl shadow-violet-500/20" onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => { setScanResult(null); setWasExampleScan(false); }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
                        >
                            <XCircle className="h-6 w-6" />
                        </button>

                        <div className="mb-6">
                            <h3 className="text-2xl font-bold mb-2 flex items-center gap-2">
                                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                                Scan Complete
                            </h3>
                            <p className="text-sm text-slate-400 break-all">{scanResult.url}</p>
                        </div>

                        {/* Summary Stats */}
                        <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                                <div className="text-3xl font-bold text-white mb-1">{scanResult.totalLinks}</div>
                                <div className="text-sm text-slate-400">Total Links</div>
                            </div>
                            <div className="p-4 bg-red-500/10 rounded-xl border border-red-500/20">
                                <div className="text-3xl font-bold text-red-400 mb-1">{scanResult.brokenLinks}</div>
                                <div className="text-sm text-red-200">Broken Links</div>
                            </div>
                            <div className="p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/20">
                                <div className="text-3xl font-bold text-yellow-400 mb-1">{scanResult.oosLinks}</div>
                                <div className="text-sm text-yellow-200">Out of Stock</div>
                            </div>
                        </div>

                        {/* Revenue Loss Warning */}
                        {(scanResult.brokenLinks > 0 || scanResult.oosLinks > 0) && (
                            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                                <p className="text-sm text-red-200 text-center">
                                    ⚠️ <strong className="text-red-100">{scanResult.brokenLinks + scanResult.oosLinks} problematic link{scanResult.brokenLinks + scanResult.oosLinks !== 1 ? 's' : ''}</strong> could be costing you
                                    <strong className="text-red-100"> ~${(scanResult.brokenLinks + scanResult.oosLinks) * 15}/month</strong> in missed commissions.
                                </p>
                            </div>
                        )}

                        {/* Full Results */}
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3 mb-4">
                                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-center">
                                    <div className="text-2xl font-bold text-violet-400">{scanResult.affiliateLinks}</div>
                                    <div className="text-xs text-slate-400">Affiliate Links</div>
                                </div>
                                <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-center">
                                    <div className="text-2xl font-bold text-emerald-400">{countLinkStatuses(scanResult.links).healthy}</div>
                                    <div className="text-xs text-emerald-200">Healthy Links</div>
                                </div>
                            </div>

                            <div className="max-h-64 overflow-y-auto">
                                <LinkPreviewList
                                    links={scanResult.links}
                                    unlocked={signupCompleted}
                                    onUnlock={() => {
                                        track(AnalyticsEvent.ScanResultsUnlockClicked, { source: 'landing' });
                                        setShowSignupModal(true);
                                    }}
                                />
                            </div>

                            {wasExampleScan && (
                                <div className="p-4 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 border border-violet-500/20 rounded-xl text-center">
                                    <p className="text-sm text-white font-medium mb-2">👆 That was just an example.</p>
                                    <p className="text-xs text-slate-400 mb-3">Your real links could be costing you $200+/month right now.</p>
                                    <button
                                        onClick={() => { setScanResult(null); setScanUrl(''); setWasExampleScan(false); }}
                                        className="text-sm text-violet-400 hover:text-violet-300 font-semibold transition-colors"
                                    >
                                        Scan your own site now →
                                    </button>
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row gap-3">
                                <Link
                                    href="/dashboard"
                                    onClick={(e) => {
                                        if (!signupCompleted) {
                                            e.preventDefault();
                                            setShowSignupModal(true);
                                        }
                                        track(AnalyticsEvent.CtaClicked, {
                                            cta_location: signupCompleted ? 'scan_results_unlocked' : 'scan_results_preview',
                                            cta_text: 'Start Monitoring Free',
                                            has_broken_links: scanResult.brokenLinks > 0,
                                            broken_links_count: scanResult.brokenLinks,
                                            page_name: 'homepage'
                                        });
                                    }}
                                    className="flex-1 px-6 py-3 btn-primary rounded-xl font-semibold transition-all text-center flex items-center justify-center gap-2"
                                >
                                    Start Monitoring Free
                                    <ArrowRight className="h-5 w-5" />
                                </Link>
                                <button
                                    onClick={() => { setScanResult(null); setWasExampleScan(false); }}
                                    className="px-6 py-3 bg-slate-800 text-slate-300 rounded-xl font-medium hover:bg-slate-700 transition-all"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <UpgradeDialog
                isOpen={showUpgradeDialog}
                onClose={() => setShowUpgradeDialog(false)}
                isAuthenticated={isAuthenticated}
                message={upgradeMessage}
            />
        </>
    );
}

import Link from "next/link";
import { Suspense } from "react";
import { Activity, Zap, Globe, Mail, Target, BarChart3, AlertCircle, Check, Clock, KeyRound } from "lucide-react";
import type { Metadata } from "next";
import FAQ from '@/components/FAQ';
import HomeScanBox from '@/components/HomeScanBox';
import TrackableLink from '@/components/TrackableLink';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';

const BASE_URL = "https://www.affiliatelinkmonitoring.com";

export const metadata: Metadata = {
    alternates: {
        canonical: BASE_URL,
    },
    openGraph: {
        images: [DEFAULT_OG_IMAGE],
        url: BASE_URL,
    },
};

// WebApplication schema — homepage only
const softwareAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${BASE_URL}/#app`,
    name: "Affiliate Link Monitor",
    applicationCategory: "BusinessApplication",
    browserRequirements: "Requires JavaScript. Any modern browser.",
    operatingSystem: "Any",
    url: BASE_URL,
    image: `${BASE_URL}/logo.png`,
    description:
        "Affiliate link monitoring for blogs, Linktree, Pinterest and YouTube. Checks every link as often as hourly and emails you when one breaks or an Amazon product goes out of stock.",
    featureList:
        "24/7 automated link monitoring, broken link detection, out-of-stock product alerts, email alerts, Amazon link monitoring, Linktree link monitoring, Pinterest link monitoring, YouTube description link monitoring, international Amazon marketplaces, hourly scan frequency, bulk import",
    offers: [
        {
            "@type": "Offer",
            name: "Free Plan",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            priceValidUntil: "2027-01-01",
            url: `${BASE_URL}/dashboard`,
        },
        {
            "@type": "Offer",
            name: "Pro Plan",
            price: "12",
            priceCurrency: "USD",
            priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: "12",
                priceCurrency: "USD",
                unitText: "MONTH",
            },
            availability: "https://schema.org/InStock",
            priceValidUntil: "2027-01-01",
            url: `${BASE_URL}/dashboard`,
        },
    ],
    potentialAction: {
        "@type": "RegisterAction",
        target: `${BASE_URL}/dashboard`,
        name: "Sign up free",
        description: "Create a free account to start monitoring your affiliate links",
    },
};

// WebPage schema — homepage
const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${BASE_URL}/#webpage`,
    url: BASE_URL,
    name: "Affiliate Link Monitor — 24/7 Broken Link & Out-of-Stock Detection",
    description:
        "Never lose commissions to broken links & out-of-stock products again. Monitor your Amazon, Linktree, Pinterest and any affiliate links 24/7. Get instant email alerts. Free plan available.",
    isPartOf: { "@id": `${BASE_URL}/#website` },
    about: { "@id": `${BASE_URL}/#app` },
    publisher: { "@id": `${BASE_URL}/#organization` },
    inLanguage: "en-US",
    dateModified: "2026-12-22",
};

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-[#020617] text-white overflow-hidden font-sans selection:bg-violet-500/30">
            {/* Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
            />

            {/* Dynamic Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-violet-600/20 rounded-[100%] blur-[120px] opacity-50 hidden md:block" />
                <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-indigo-600/10 rounded-full blur-[100px] opacity-30 hidden md:block" />
            </div>

            <div className="relative z-10">

                {/* Hero Section */}
                <section className="flex flex-col justify-center pt-28 pb-20 relative">
                    <div className="container mx-auto px-4 md:px-6 z-20">
                        <div className="max-w-4xl mx-auto text-center relative z-20">
                            
                            {/* Product Hunt Badge */}
                            <div className="flex justify-center mb-8">
                                <a href="https://www.producthunt.com/products/affiliate-link-monitoring?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-affiliate-link-monitoring" target="_blank" rel="noopener noreferrer">
                                    <img 
                                        src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1101161&theme=neutral&t=1773817426324" 
                                        alt="Affiliate Link Monitor - The 24/7 automated broken affiliate link monitor. | Product Hunt" 
                                        width="250" 
                                        height="54" 
                                        className="w-[250px] h-[54px]"
                                        fetchPriority="high"
                                        decoding="async"
                                    />
                                </a>
                            </div>

                            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-[1.1]">
                                Affiliate Link Monitoring <br className="hidden md:block" />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">for Blogs, Linktree, Pinterest &amp; YouTube</span>
                            </h1>

                            <p className="text-xl md:text-2xl text-slate-400 mb-12 max-w-3xl mx-auto">
                                We check every link on your pages as often as every hour, catch 404s and out-of-stock Amazon products, and email you when something breaks. No WordPress plugin or Amazon API key needed.
                            </p>

                            {/* Interactive scan box — client component */}
                            <Suspense fallback={
                                <div className="max-w-2xl mx-auto mb-6">
                                    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-2 h-[88px] flex items-center justify-center">
                                        <span className="text-slate-400 text-sm">Loading scanner...</span>
                                    </div>
                                </div>
                            }>
                                <HomeScanBox />
                            </Suspense>

                            <p className="text-sm text-slate-400 mb-8">
                                No credit card required • 10 monitors free • Setup in 30 seconds
                            </p>

                        </div>
                    </div>
                </section>

                {/* How It Works */}
                <section className="py-20 relative bg-slate-950/50">
                    <div className="container mx-auto px-4 max-w-6xl">
                        <h2 className="text-3xl md:text-4xl font-bold text-center mb-14">How it works</h2>
                        <div className="grid md:grid-cols-3 gap-12">
                            <StepCard
                                number="1"
                                title="Add a page"
                                description="A blog post, Linktree, Pinterest board or YouTube video — one page is one monitor."
                                icon={<Globe className="h-8 w-8 text-violet-400" />}
                            />
                            <StepCard
                                number="2"
                                title="We check every link on it"
                                description="Hourly, daily or weekly, with a real-browser fallback for sites that block simple requests."
                                icon={<Activity className="h-8 w-8 text-indigo-400" />}
                            />
                            <StepCard
                                number="3"
                                title="Get an email when one breaks"
                                description="The alert lists the broken or out-of-stock link and the page it's on."
                                icon={<Zap className="h-8 w-8 text-yellow-400" />}
                            />
                        </div>
                    </div>
                </section>

                {/* Features Grid */}
                <section className="py-20 relative">
                    <div className="container mx-auto px-4 max-w-7xl">
                        <h2 className="text-3xl md:text-4xl font-bold text-center mb-14">Built for creators, not just WordPress sites</h2>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <FeatureCard
                                title="Checks as often as every hour"
                                description="Most link checkers run once a day. Pro monitors can run hourly, so a dead link costs you hours, not days."
                                icon={<Clock className="h-6 w-6 text-violet-400" />}
                            />
                            <FeatureCard
                                title="Works where plugins can't"
                                description="Linktree, Pinterest pins, YouTube descriptions and any website — no plugin to install."
                                icon={<Target className="h-6 w-6 text-emerald-400" />}
                            />
                            <FeatureCard
                                title="No Amazon API key"
                                description="Out-of-stock and dead Amazon products are detected from the product page itself."
                                icon={<KeyRound className="h-6 w-6 text-yellow-400" />}
                            />
                            <FeatureCard
                                title="Finds 404s & out-of-stock"
                                description="Broken links, removed products and sold-out Amazon listings across US, UK, DE and other marketplaces."
                                icon={<AlertCircle className="h-6 w-6 text-red-400" />}
                            />
                            <FeatureCard
                                title="No false alarms from bot walls"
                                description="If a site blocks our checker, the link is marked “couldn't verify” and re-checked — not reported as broken."
                                icon={<Mail className="h-6 w-6 text-blue-400" />}
                            />
                            <FeatureCard
                                title="All pages in one dashboard"
                                description="See every monitored page and its link health at a glance."
                                icon={<BarChart3 className="h-6 w-6 text-violet-400" />}
                            />
                        </div>

                        <div className="mt-14 bg-gradient-to-br from-violet-900/40 to-slate-900 border border-violet-500/20 rounded-3xl p-8 md:p-10 text-center max-w-4xl mx-auto relative overflow-hidden">
                            <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">How much is a broken link costing you?</h3>
                            <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
                                Plug in your traffic and conversion rate to estimate the monthly commission you lose to broken and out-of-stock links.
                            </p>
                            <Link href="/tools/revenue-loss-calculator" className="btn-primary inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold shadow-lg shadow-violet-500/25 transition-all">
                                <Activity className="h-5 w-5" /> Open the Revenue Loss Calculator
                            </Link>
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                <FAQ />

                {/* Platform + Audience strip */}
                <section className="py-16 border-t border-white/5">
                    <div className="container mx-auto px-4 max-w-5xl">
                        <div className="grid md:grid-cols-2 gap-12">
                            <div>
                                <h2 className="text-lg font-semibold text-white mb-6">Monitor by Platform</h2>
                                <div className="flex flex-wrap gap-3">
                                    {[
                                        { label: 'Amazon', href: '/monitor/amazon-affiliate-links' },
                                        { label: 'Pinterest', href: '/monitor/pinterest-affiliate-links' },
                                        { label: 'Linktree', href: '/monitor/linktree-links' },
                                    ].map((p) => (
                                        <Link key={p.href} href={p.href} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-400 hover:text-white hover:border-violet-500/30 transition-all">
                                            {p.label}
                                        </Link>
                                    ))}
                                    <Link href="/monitor" className="px-3 py-1.5 rounded-lg text-sm text-violet-400 hover:text-violet-300 transition-colors">
                                        All platforms →
                                    </Link>
                                </div>
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-white mb-6">Built For</h2>
                                <div className="flex flex-wrap gap-3">
                                    {[
                                        { label: 'Bloggers', href: '/for/bloggers' },
                                        { label: 'Amazon Associates', href: '/for/amazon-associates' },
                                        { label: 'Pinterest Creators', href: '/for/pinterest-creators' },
                                        { label: 'Instagram Creators', href: '/for/instagram-creators' },
                                        { label: 'YouTube Creators', href: '/for/youtube-creators' },
                                        { label: 'TikTok Creators', href: '/for/tiktok-creators' },
                                        { label: 'Niche Sites', href: '/for/niche-sites' },
                                        { label: 'Agencies', href: '/for/affiliate-agencies' },
                                    ].map((a) => (
                                        <Link key={a.href} href={a.href} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-400 hover:text-white hover:border-violet-500/30 transition-all">
                                            {a.label}
                                        </Link>
                                    ))}
                                    <Link href="/for" className="px-3 py-1.5 rounded-lg text-sm text-violet-400 hover:text-violet-300 transition-colors">
                                        All use cases →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pricing */}
                <section className="py-20 relative bg-slate-950/50">
                    <div className="container mx-auto px-4 max-w-5xl">
                        <div className="text-center mb-14">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">Simple, transparent pricing</h2>
                            <p className="text-slate-400 text-lg">Start free. No credit card required. Upgrade when you grow.</p>
                            <p className="text-slate-400 text-sm mt-3 max-w-2xl mx-auto">
                                <strong className="text-slate-300">1 monitor = 1 page</strong> (a blog post, Linktree, Pinterest board or YouTube video). Every link on that page is checked — there is no per-link limit.
                            </p>
                        </div>
                        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                            <PricingCard
                                tier="Free"
                                price="$0"
                                period="forever"
                                features={[
                                    "10 monitors (pages)",
                                    "5 one-time scans per day",
                                    "Daily or Weekly scans",
                                    "Email alerts"
                                ]}
                                cta="Start Free"
                                href="/dashboard"
                            />
                            <PricingCard
                                tier="Pro"
                                price="$12"
                                period="per month"
                                features={[
                                    "60 monitors (pages)",
                                    "Unlimited scans",
                                    "Hourly, Daily, or Weekly scans",
                                    "Email alerts",
                                    "Bulk import"
                                ]}
                                cta="Upgrade"
                                href="/dashboard"
                                highlighted
                            />
                        </div>
                    </div>
                </section>

            </div>
        </div>
    );
}

function StepCard({ number, title, description, icon }: { number: string, title: string, description: string, icon: React.ReactNode }) {
    return (
        <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-900 border border-slate-800 mb-6">
                {icon}
            </div>
            <div className="text-sm font-mono text-violet-400 mb-2">Step {number}</div>
            <h3 className="text-xl font-bold mb-3">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
        </div>
    );
}

function FeatureCard({ title, description, icon }: { title: string, description: string, icon: React.ReactNode }) {
    return (
        <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-violet-500/30 transition-all group">
            <div className="mb-4 p-2 bg-slate-950/50 rounded-lg w-fit border border-slate-800 group-hover:scale-110 transition-transform">
                {icon}
            </div>
            <h3 className="text-lg font-semibold mb-2">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
        </div>
    );
}

function PricingCard({ tier, price, period, features, cta, href, highlighted }: { tier: string, price: string, period: string, features: string[], cta: string, href: string, highlighted?: boolean }) {
    return (
        <div className={`p-8 rounded-2xl border relative ${highlighted ? 'bg-gradient-to-b from-violet-500/10 to-slate-900/50 border-violet-500/50' : 'bg-slate-900/50 border-slate-800'}`}>
            {highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-violet-700 text-white text-sm font-semibold rounded-full">
                    Most Popular
                </div>
            )}
            <div className="text-center mb-8">
                <h3 className="text-2xl font-bold mb-2">{tier}</h3>
                <div className="flex items-baseline justify-center gap-1 mb-1">
                    <span className="text-5xl font-bold">{price}</span>
                    <span className="text-slate-400">/{period.split(' ')[0]}</span>
                </div>
                <p className="text-sm text-slate-400">{period.split(' ')[1] || ''}</p>
            </div>
            <ul className="space-y-3 mb-8">
                {features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm">
                        <Check className="h-5 w-5 text-violet-400 flex-shrink-0" />
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
            <TrackableLink
                href={href}
                ctaLocation={`pricing_${tier.toLowerCase()}`}
                ctaText={cta}
                pageName="homepage"
                className={`block text-center px-6 py-3 rounded-xl font-semibold transition-all ${highlighted ? 'bg-white text-slate-950 hover:bg-slate-200' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
            >
                {cta}
            </TrackableLink>
        </div>
    );
}

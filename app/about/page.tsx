import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Shield, Target, Users, Zap, Mail, Heart } from 'lucide-react';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';

const BASE_URL = 'https://www.affiliatelinkmonitoring.com';

export const metadata: Metadata = {
    title: 'About Affiliate Link Monitor — Our Story',
    description: 'Affiliate Link Monitor helps creators and affiliate marketers catch broken links and out-of-stock Amazon products before they cost commissions.',
    alternates: {
        canonical: `${BASE_URL}/about`,
    },
    openGraph: {
        images: [DEFAULT_OG_IMAGE],
        title: 'About Affiliate Link Monitor — Our Story & Mission',
        description: 'The SaaS tool built by affiliate marketers, for affiliate marketers. Learn how we started and why we built it.',
        url: `${BASE_URL}/about`,
    },
};

const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Affiliate Link Monitor',
    url: `${BASE_URL}/about`,
    description: 'Affiliate Link Monitor is a SaaS tool that helps affiliate marketers protect their revenue by checking affiliate links as often as every hour and sending an email when links break or products go out of stock.',
    mainEntity: {
        '@type': 'Organization',
        '@id': `${BASE_URL}/#organization`,
        name: 'Affiliate Link Monitor',
        url: BASE_URL,
        email: 'info@affiliatelinkmonitoring.com',
        foundingDate: '2026',
        description: 'We help content creators and affiliate marketers protect their revenue by automatically detecting broken links and out-of-stock products.',
        sameAs: [
            'https://www.producthunt.com/products/affiliate-link-monitoring',
        ],
    },
};

const values = [
    {
        icon: <Shield className="h-6 w-6 text-violet-400" />,
        title: 'Protect What You Earn',
        desc: 'Every dollar you earn through affiliate marketing represents real work — content created, audiences built, trust earned. A broken link can destroy that return. We exist to prevent that.',
    },
    {
        icon: <Target className="h-6 w-6 text-emerald-400" />,
        title: 'Honest, Useful Tools',
        desc: 'We build tools we would use ourselves. Our free Amazon Broken Link Checker and Linktree checker deliver immediate value — scan any page and get results in seconds.',
    },
    {
        icon: <Zap className="h-6 w-6 text-yellow-400" />,
        title: 'Speed Matters',
        desc: 'A broken link discovered one hour after it breaks costs far less than one discovered a week later. That is why Pro monitors can check every hour, not once a day.',
    },
    {
        icon: <Users className="h-6 w-6 text-blue-400" />,
        title: 'Built for Creators',
        desc: 'We serve bloggers, YouTubers, Pinterest creators, and Instagram publishers — not enterprise SaaS teams. Our pricing, interface, and support reflect that.',
    },
];

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-[#020617] text-white font-sans">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />

            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-violet-600/10 rounded-[100%] blur-[120px] opacity-40" />
                <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-indigo-600/5 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 container mx-auto px-4 max-w-4xl pt-32 pb-24">
                {/* Hero */}
                <div className="text-center mb-20">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-violet-500/10 border border-violet-500/20 rounded-full text-sm text-violet-300 mb-8">
                        <Heart className="h-4 w-4" />
                        Built by affiliate marketers, for affiliate marketers
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                        We built the tool<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                            we wished existed
                        </span>
                    </h1>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
                        Affiliate Link Monitor was created to solve a problem every affiliate marketer faces: broken links and out-of-stock products silently draining commissions — with no alert, no warning, just missing revenue.
                    </p>
                </div>

                {/* Story */}
                <div className="mb-20">
                    <h2 className="text-3xl font-bold mb-8">Our Story</h2>
                    <div className="prose prose-invert prose-slate max-w-none space-y-5">
                        <p className="text-slate-400 leading-relaxed">
                            Like most affiliate marketing tools, this one started from personal frustration. After noticing commission drops that couldn&apos;t be explained by traffic changes, we investigated — and found a pattern. Multiple Amazon product links pointing to discontinued items. A Linktree link with a wrong URL. A product that had been out of stock for three weeks.
                        </p>
                        <p className="text-slate-400 leading-relaxed">
                            The problem wasn&apos;t unique. In affiliate marketing forums and communities, broken link complaints were everywhere — but the solutions were fragmented: browser plugins that only caught 404s, Amazon-only tools that missed other platforms, or manual checks that nobody had time for.
                        </p>
                        <p className="text-slate-400 leading-relaxed">
                            Affiliate Link Monitor was built to close that gap. A single tool that monitors any affiliate link — Amazon, Linktree, Pinterest, ShareASale, any URL — and sends an email alert when a scan finds a problem. Including out-of-stock items, which standard broken link checkers completely miss.
                        </p>
                        <p className="text-slate-400 leading-relaxed">
                            We&apos;re a small, independent product launched in 2026. As our monitoring data grows we&apos;ll publish what we learn about how affiliate links break, so the whole community benefits.
                        </p>
                    </div>
                </div>

                {/* Values */}
                <div className="mb-20">
                    <h2 className="text-3xl font-bold mb-8">What We Believe</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        {values.map((val, i) => (
                            <div key={i} className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <div className="mb-4 p-2 bg-slate-950/50 rounded-lg w-fit border border-slate-800">
                                    {val.icon}
                                </div>
                                <h3 className="text-lg font-semibold mb-2">{val.title}</h3>
                                <p className="text-sm text-slate-400 leading-relaxed">{val.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Contact */}
                <div className="mb-20 p-8 bg-slate-900/50 border border-slate-800 rounded-2xl">
                    <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                        <Mail className="h-6 w-6 text-violet-400" />
                        Get in Touch
                    </h2>
                    <p className="text-slate-400 mb-4">
                        Have a question, feedback, or partnership inquiry? We read every email.
                    </p>
                    <a
                        href="mailto:info@affiliatelinkmonitoring.com"
                        className="inline-flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors font-semibold"
                    >
                        info@affiliatelinkmonitoring.com <ArrowRight className="h-4 w-4" />
                    </a>
                </div>

                {/* CTA */}
                <div className="p-8 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 border border-violet-500/30 rounded-2xl text-center">
                    <h3 className="text-2xl font-bold mb-4">Protect your affiliate income — free to start</h3>
                    <p className="text-slate-400 mb-6">10 monitors, daily scans, email alerts. No credit card required.</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link href="/dashboard" className="inline-flex items-center justify-center gap-2 btn-primary px-8 py-3 rounded-xl font-semibold">
                            Start Free Monitoring <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link href="/blog" className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 transition-all">
                            Read Our Blog
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

import type { ReactNode } from 'react';

export interface LegalSection {
    title: string;
    body: ReactNode;
}

/** Shared layout for the Privacy Policy and Terms of Service pages. */
export default function LegalPage({ title, icon, lastUpdated, intro, sections }: {
    title: string;
    icon: ReactNode;
    lastUpdated: string;
    intro: ReactNode;
    sections: LegalSection[];
}) {
    return (
        <div className="min-h-screen bg-slate-950 text-slate-300 pb-20">
            <div className="bg-slate-900 border-b border-white/5 pt-28 pb-12">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 mb-4 flex items-center justify-center gap-3">
                        {icon}
                        {title}
                    </h1>
                    <p className="text-slate-400 text-lg">Last updated: {lastUpdated}</p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12 max-w-3xl space-y-10 leading-relaxed">
                <div className="space-y-4">{intro}</div>
                {sections.map((section, i) => (
                    <section key={section.title} className="space-y-3">
                        <h2 className="text-2xl font-semibold text-white">
                            {i + 1}. {section.title}
                        </h2>
                        <div className="space-y-3 [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:space-y-2 [&_a]:text-emerald-400 [&_a:hover]:text-emerald-300 [&_strong]:text-slate-100">
                            {section.body}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}

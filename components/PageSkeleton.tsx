/** Instant placeholder shown by loading.tsx while a signed-in page renders on the server. */
export default function PageSkeleton({ blocks = 3 }: { blocks?: number }) {
    return (
        <main
            className="min-h-screen bg-slate-950 text-slate-50 pb-20"
            aria-busy="true"
            aria-live="polite"
        >
            <span className="sr-only">Loading…</span>
            <div className="container mx-auto py-8 px-4 space-y-6 animate-pulse">
                <div className="h-8 w-48 rounded-lg bg-slate-800/80" />
                {Array.from({ length: blocks }).map((_, i) => (
                    <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
                        <div className="h-5 w-1/3 rounded bg-slate-800" />
                        <div className="h-4 w-full rounded bg-slate-800/70" />
                        <div className="h-4 w-5/6 rounded bg-slate-800/70" />
                    </div>
                ))}
            </div>
        </main>
    );
}

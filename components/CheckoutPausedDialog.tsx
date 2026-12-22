'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Clock } from 'lucide-react';

const SUPPORT_EMAIL = 'info@affiliatelinkmonitoring.com';

interface CheckoutPausedDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

/**
 * Temporary notice shown instead of opening checkout while payments are being
 * set up. See CHECKOUT_PAUSED in SubscriptionButton.tsx.
 */
export default function CheckoutPausedDialog({ isOpen, onClose }: CheckoutPausedDialogProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);
        return () => setMounted(false);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="checkout-paused-title"
                className="bg-slate-900 border border-violet-500/20 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-violet-500/10 rounded-xl">
                            <Clock className="h-6 w-6 text-violet-400" />
                        </div>
                        <h3 id="checkout-paused-title" className="text-xl font-bold text-white">
                            Pro upgrades are temporarily unavailable
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="p-1 hover:bg-slate-800 rounded-lg transition-colors text-slate-500"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <p className="text-slate-300 mb-3 leading-relaxed">
                    We&apos;re still finishing our payment setup, so we can&apos;t take Pro
                    payments just yet. You haven&apos;t been charged, and your account and
                    monitors are not affected. You can keep using the free plan as usual.
                </p>
                <p className="text-slate-400 mb-6 leading-relaxed text-sm">
                    Want to know as soon as Pro opens? Email us at{' '}
                    <a
                        href={`mailto:${SUPPORT_EMAIL}?subject=Notify%20me%20when%20Pro%20opens`}
                        className="text-violet-400 hover:text-violet-300 underline"
                    >
                        {SUPPORT_EMAIL}
                    </a>
                    .
                </p>

                <div className="flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white transition-colors font-medium text-sm"
                    >
                        Got it
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

import { NextResponse, after } from 'next/server';
import { sendSupportEmail } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { AnalyticsEvent } from '@/lib/analytics/events';
import { captureServerEvent } from '@/lib/analytics/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { name, email, subject, message } = body;

        // Simple validation
        if (!name || !email || !subject || !message) {
            console.error('Missing fields:', { name, email, subject, message });
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Send email
        await sendSupportEmail(email, name, subject, message);

        // Only the fact of contact: name, email, subject and message stay out of analytics.
        // Resolved after the response so the auth lookup doesn't slow the form down.
        after(async () => {
            const user = await getCurrentUser();
            await captureServerEvent({
                distinctId: user?.id,
                event: AnalyticsEvent.SupportContacted,
                properties: { has_account: !!user },
            });
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error in contact route:', error);
        return NextResponse.json(
            { error: 'Failed to send message' },
            { status: 500 }
        );
    }
}

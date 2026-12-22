import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { scansOwnedBy } from '@/lib/scan-access';

export async function GET() {
    try {
        const user = await requireAuth();

        // Only the user's own manual scans and scans of their monitors
        const scans = await prisma.scan.findMany({
            where: scansOwnedBy(user.id),
            orderBy: {
                createdAt: 'desc',
            },
            take: 50,
            include: {
                _count: {
                    select: { links: true },
                },
            },
        });

        return NextResponse.json(scans);
    } catch (error) {
        console.error('API Error:', error);

        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { error: 'Failed to fetch scans' },
            { status: 500 }
        );
    }
}

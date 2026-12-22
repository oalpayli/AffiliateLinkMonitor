import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { scansOwnedBy } from '@/lib/scan-access';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth();
        const { id } = await params;

        // Ownership is part of the query: other users' scans look like they don't exist
        const scan = await prisma.scan.findFirst({
            where: { id, ...scansOwnedBy(user.id) },
            include: { links: true },
        });

        if (!scan) {
            return NextResponse.json(
                { error: 'Scan not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(scan);
    } catch (error) {
        console.error('API Error:', error);

        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { error: 'Failed to fetch scan' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth();
        const { id } = await params;

        // Users can delete their own manual scans and scans of their monitors
        const { count } = await prisma.scan.deleteMany({
            where: { id, ...scansOwnedBy(user.id) },
        });

        if (count === 0) {
            return NextResponse.json(
                { error: 'Scan not found or unauthorized' },
                { status: 404 }
            );
        }

        return NextResponse.json({ message: 'Scan deleted' });

    } catch (error) {
        console.error('API Error:', error);

        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { error: 'Failed to delete scan' },
            { status: 500 }
        );
    }
}

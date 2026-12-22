import type { Prisma } from '@prisma/client';

/**
 * Prisma filter for scans a user may see or delete: manual scans they ran
 * themselves, and scans of their own monitors. Anonymous scans (no user, no
 * monitor) belong to nobody and are never listed.
 */
export function scansOwnedBy(userId: string): Prisma.ScanWhereInput {
    return {
        OR: [
            { userId },
            { monitor: { userId } },
        ],
    };
}

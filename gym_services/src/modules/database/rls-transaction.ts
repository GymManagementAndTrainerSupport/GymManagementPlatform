import { Prisma, PrismaClient } from '@prisma/client';

export async function withTenantRls<T>(
  prisma: PrismaClient,
  gymId: string,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.gym_id', ${gymId}, true)`;
    return await operation(tx);
  });
}

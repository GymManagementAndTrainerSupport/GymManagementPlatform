import { sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

/**
 * Runs a database operation within a transaction where the PostgreSQL
 * session variable `app.gym_id` is set locally for Row-Level Security (RLS).
 */
export async function withTenantRls<T>(
  db: NodePgDatabase<Record<string, unknown>>,
  gymId: string,
  operation: (tx: NodePgDatabase<Record<string, unknown>>) => Promise<T>,
): Promise<T> {
  return await db.transaction(async (tx) => {
    // Sets session variable for current transaction only (third argument `true` is LOCAL)
    await tx.execute(sql`SELECT set_config('app.gym_id', ${gymId}, true)`);
    return await operation(tx);
  });
}

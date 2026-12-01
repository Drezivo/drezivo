import type { PoolClient } from 'pg';

import { withTenantTransaction } from '../../db/client.js';

/** Internal composition keeps every reservation effect on the owning transaction. */
export function withReservationTransaction<T>(
  context: { tenantId: string; principalId: string; transaction?: PoolClient },
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return context.transaction
    ? operation(context.transaction)
    : withTenantTransaction(context.tenantId, context.principalId, operation);
}

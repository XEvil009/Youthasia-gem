import 'server-only';

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { Client, type QueryResultRow } from 'pg';
import { createHyperdrivePrivateFunctionCaller } from './internal/hyperdrive-private-function-caller';

function getHyperdriveBinding() {
  // Called per function invocation; never cache Cloudflare bindings globally.
  const context = getCloudflareContext() as {
    env: {
      HYPERDRIVE_PRIVATE?: {
        connectionString: string;
      };
    };
  };

  return context.env.HYPERDRIVE_PRIVATE ?? { connectionString: '' };
}

const callHyperdrivePrivateFunction = createHyperdrivePrivateFunctionCaller(
  getHyperdriveBinding,
  (connectionString) =>
    new Client({
      connectionString,
      application_name: 'ycs-platform-hyperdrive',
      connectionTimeoutMillis: 5_000,
      statement_timeout: 10_000,
      query_timeout: 12_000,
    }),
);

/**
 * Cloudflare Workers / OpenNext adapter.
 * Hyperdrive owns upstream pooling; pg.Client is request-scoped.
 */
export async function callPrivateFunction<Row extends QueryResultRow>(
  functionName: string,
  args: readonly unknown[] = [],
): Promise<Row[]> {
  return callHyperdrivePrivateFunction<Row>(functionName, args);
}

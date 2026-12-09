import type { QueryResultRow } from 'pg';
import {
  createPrivateFunctionCaller,
  type PrivateFunctionClient,
} from './private-function-caller';

export type HyperdriveConnectionBinding = {
  connectionString: string;
};

export type HyperdriveBindingReader = () => HyperdriveConnectionBinding;

export function createHyperdrivePrivateFunctionCaller(
  getBinding: HyperdriveBindingReader,
  createClient: (connectionString: string) => PrivateFunctionClient,
) {
  const callWithClient = createPrivateFunctionCaller(() => {
    const connectionString = getBinding().connectionString;

    if (!connectionString) {
      throw new Error('Cloudflare HYPERDRIVE_PRIVATE binding is not configured.');
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(connectionString);
    } catch {
      throw new Error('Cloudflare Hyperdrive returned an invalid connection URL.');
    }

    if (
      parsedUrl.protocol !== 'postgres:' &&
      parsedUrl.protocol !== 'postgresql:'
    ) {
      throw new Error('Cloudflare Hyperdrive must provide a PostgreSQL connection URL.');
    }

    return createClient(connectionString);
  });

  return async function callHyperdrivePrivateFunction<Row extends QueryResultRow>(
    functionName: string,
    args: readonly unknown[] = [],
  ): Promise<Row[]> {
    return callWithClient<Row>(functionName, args);
  };
}

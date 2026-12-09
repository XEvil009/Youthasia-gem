import type { Client, QueryResultRow } from 'pg';
import {
  runPrivateFunctionTransaction,
  validatePrivateFunctionCall,
} from './private-function-runner';

export type PrivateFunctionClient = Pick<Client, 'connect' | 'end' | 'query'>;

export type PrivateFunctionClientFactory = () => PrivateFunctionClient;

/**
 * Creates a request-scoped private-function caller.
 *
 * A new pg.Client is created for every call. Hyperdrive owns the reusable
 * upstream connection pool; this application never keeps a global socket.
 */
export function createPrivateFunctionCaller(
  createClient: PrivateFunctionClientFactory,
) {
  return async function callPrivateFunction<Row extends QueryResultRow>(
    functionName: string,
    args: readonly unknown[] = [],
  ): Promise<Row[]> {
    // Reject unknown SQL identifiers and excessive arguments before creating
    // a client or resolving any runtime binding.
    validatePrivateFunctionCall(functionName, args);

    const client = createClient();
    let connectionAttempted = false;
    let operationFailed = false;
    let operationError: unknown;

    try {
      connectionAttempted = true;
      await client.connect();

      return await runPrivateFunctionTransaction<Row>(
        client,
        functionName,
        args,
      );
    } catch (error) {
      operationFailed = true;
      operationError = error;
      throw error;
    } finally {
      // Always close the request-scoped client after a connection attempt,
      // including connect, transaction, rollback, and commit failures.
      if (connectionAttempted) {
        try {
          await client.end();
        } catch (closeError) {
          if (operationFailed) {
            throw new AggregateError(
              [operationError, closeError],
              'Database operation failed and the client also failed to close.',
            );
          }

          throw closeError;
        }
      }
    }
  };
}

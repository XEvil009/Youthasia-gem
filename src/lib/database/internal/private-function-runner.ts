import type { Client, QueryResultRow } from 'pg';

const MAX_FUNCTION_ARGUMENTS = 32;

const APPROVED_PRIVATE_FUNCTIONS = new Set([
  'private.get_account_context',
]);

/** Signals that the request-scoped database connection must be closed. */
export class DiscardPrivateDatabaseConnectionError extends Error {
  constructor(cause: unknown) {
    super(
      'Could not establish a clean database transaction. The connection must be discarded.',
      { cause },
    );
    this.name = 'DiscardPrivateDatabaseConnectionError';
  }
}

export function validatePrivateFunctionCall(
  functionName: string,
  args: readonly unknown[],
): void {
  if (!APPROVED_PRIVATE_FUNCTIONS.has(functionName)) {
    throw new Error('Private database function is not approved.');
  }

  if (args.length > MAX_FUNCTION_ARGUMENTS) {
    throw new Error(
      `Private database functions accept at most ${MAX_FUNCTION_ARGUMENTS} arguments.`,
    );
  }
}

export async function runPrivateFunctionTransaction<
  Row extends QueryResultRow,
>(
  client: Pick<Client, 'query'>,
  functionName: string,
  args: readonly unknown[] = [],
): Promise<Row[]> {
  validatePrivateFunctionCall(functionName, args);

  const placeholders = args.map((_, index) => `$${index + 1}`).join(', ');
  const statement = `SELECT * FROM ${functionName}(${placeholders})`;

  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    await client.query('SET LOCAL ROLE ycs_account_context_executor');

    const result = await client.query<Row>(statement, [...args]);

    await client.query('COMMIT');
    transactionStarted = false;

    return result.rows;
  } catch (error) {
    if (!transactionStarted) {
      throw new DiscardPrivateDatabaseConnectionError(error);
    }

    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          'Database operation failed and transaction rollback also failed. Connection must be discarded.',
        );
      }
    }

    throw error;
  }
}

import 'server-only';

import { Client, type QueryResultRow } from 'pg';
import { createPrivateFunctionCaller } from './internal/private-function-caller';

function getNodeConnectionString(): string {
  const connectionString = process.env.YCS_DATABASE_URL;

  if (!connectionString) {
    throw new Error('Missing server-side YCS_DATABASE_URL configuration.');
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(connectionString);
  } catch {
    throw new Error('YCS_DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (
    parsedUrl.protocol !== 'postgres:' &&
    parsedUrl.protocol !== 'postgresql:'
  ) {
    throw new Error('YCS_DATABASE_URL must use the PostgreSQL protocol.');
  }

  const sslMode = parsedUrl.searchParams.get('sslmode');

  if (!sslMode || !['require', 'verify-ca', 'verify-full'].includes(sslMode)) {
    throw new Error(
      'YCS_DATABASE_URL must require TLS using sslmode=require, verify-ca, or verify-full.',
    );
  }

  return connectionString;
}

/**
 * Node.js deployment adapter. Cloudflare Workers must use the Hyperdrive
 * adapter in hyperdrive-private-functions.ts instead.
 */
const callNodePrivateFunction = createPrivateFunctionCaller(
  () =>
    new Client({
      connectionString: getNodeConnectionString(),
      application_name: 'ycs-platform-node',
      connectionTimeoutMillis: 5_000,
      statement_timeout: 10_000,
      query_timeout: 12_000,
    }),
);

export async function callPrivateFunction<Row extends QueryResultRow>(
  functionName: string,
  args: readonly unknown[] = [],
): Promise<Row[]> {
  if (!process.env.YCS_DATABASE_URL) {
    console.warn(
      `[AI Studio] YCS_DATABASE_URL not configured — mocking ${functionName}`,
    );
    return [];
  }

  try {
    return await callNodePrivateFunction<Row>(functionName, args);
  } catch (error) {
    console.warn(
      `[AI Studio] Database call failed for ${functionName} — returning mock empty result:`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

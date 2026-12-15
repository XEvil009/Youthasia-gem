import 'server-only';

import { Client, type QueryResultRow } from 'pg';
import { createPrivateFunctionCaller } from './internal/private-function-caller';

async function resolveHyperdriveConnectionString(): Promise<string | null> {
  try {
    const mod = await import('@opennextjs/cloudflare');
    const context = mod.getCloudflareContext() as {
      env?: { HYPERDRIVE_PRIVATE?: { connectionString?: string } };
    };
    const conn = context?.env?.HYPERDRIVE_PRIVATE?.connectionString?.trim();
    return conn || null;
  } catch {
    return null;
  }
}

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
  const hyperdriveConn = await resolveHyperdriveConnectionString();
  if (hyperdriveConn) {
    const callHyperdrivePrivateFunction = createPrivateFunctionCaller(
      () =>
        new Client({
          connectionString: hyperdriveConn,
          application_name: 'ycs-platform-hyperdrive',
          connectionTimeoutMillis: 5_000,
          statement_timeout: 10_000,
          query_timeout: 12_000,
        }),
    );
    return callHyperdrivePrivateFunction<Row>(functionName, args);
  }

  if (!process.env.YCS_DATABASE_URL) {
    return [];
  }

  try {
    return await callNodePrivateFunction<Row>(functionName, args);
  } catch (error) {
    console.warn(
      `Database call failed for ${functionName}:`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

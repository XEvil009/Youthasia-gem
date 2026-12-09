import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Client } from 'pg';
import { createPrivateFunctionCaller } from './internal/private-function-caller';

const enabled = process.env.YCS_RUN_PG_INTEGRATION === '1';

const database = process.env.YCS_TEST_PG_DATABASE;
const user = process.env.YCS_TEST_PG_USER;
const host = process.env.YCS_TEST_PG_HOST;
const port = Number(process.env.YCS_TEST_PG_PORT ?? '55432');

const expectedHost = resolve(
  homedir(),
  'ycs-platform/.ycs-test/socket',
);

const safeTarget =
  database === 'ycs_m3_b4' &&
  user === 'ycs_app_runtime' &&
  host === expectedHost &&
  port === 55432;

if (enabled && !safeTarget) {
  throw new Error(
    'Integration test blocked: expected local ycs_m3_b4 / ycs_app_runtime using the YCS test Unix socket on port 55432.',
  );
}

const createCaller = () =>
  createPrivateFunctionCaller(
    () =>
      new Client({
        host,
        port,
        database,
        user,
        application_name: 'ycs-local-hyperdrive-adapter-integration-test',
        connectionTimeoutMillis: 5_000,
        statement_timeout: 10_000,
        query_timeout: 12_000,
      }),
  );

describe.skipIf(!enabled)('request-scoped PostgreSQL Client integration', () => {
  it('executes the private function and recovers after a rolled-back failure', async () => {
    const callPrivateFunction = createCaller();

    const identityClient = new Client({
      host,
      port,
      database,
      user,
      application_name: 'ycs-local-runtime-identity-check',
    });
    await identityClient.connect();

    try {
      const identity = await identityClient.query<{
        session_user: string;
        current_user: string;
      }>('SELECT session_user, current_user');

      expect(identity.rows[0].session_user).toBe('ycs_app_runtime');
      expect(identity.rows[0].current_user).toBe('ycs_app_runtime');
    } finally {
      await identityClient.end();
    }

    const userId = '00000000-0000-0000-0000-000000000000';

    const rows = await callPrivateFunction<{
      user_id: string;
      profile: unknown;
      account_types: unknown[];
      memberships: unknown[];
      verification: unknown[];
    }>('private.get_account_context', [userId]);

    expect(rows).toHaveLength(1);
    expect(rows[0].user_id).toBe(userId);
    expect(rows[0].profile).toBeNull();
    expect(rows[0].account_types).toEqual([]);
    expect(rows[0].memberships).toEqual([]);
    expect(rows[0].verification).toEqual([]);

    await expect(
      callPrivateFunction('private.get_account_context', [null]),
    ).rejects.toThrow('User ID is required');

    const recovered = await callPrivateFunction(
      'private.get_account_context',
      [userId],
    );

    expect(recovered).toHaveLength(1);
    expect(recovered[0].user_id).toBe(userId);
  });
});

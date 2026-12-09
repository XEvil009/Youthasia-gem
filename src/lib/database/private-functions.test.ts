import { describe, expect, it, vi } from 'vitest';
import {
  createPrivateFunctionCaller,
  type PrivateFunctionClient,
} from './internal/private-function-caller';

function makeClient() {
  const query = vi.fn(async (sql: string) => {
    if (sql.startsWith('SELECT *')) {
      return { rows: [{ user_id: 'test-user' }] };
    }

    return { rows: [] };
  });
  const connect = vi.fn(async () => undefined);
  const end = vi.fn(async () => undefined);

  return {
    client: { query, connect, end } as unknown as PrivateFunctionClient,
    query,
    connect,
    end,
  };
}

describe('request-scoped private function caller', () => {
  it('executes an approved function in a transaction and closes its client', async () => {
    const fake = makeClient();
    const createClient = vi.fn(() => fake.client);
    const callPrivateFunction = createPrivateFunctionCaller(createClient);

    const result = await callPrivateFunction<{ user_id: string }>(
      'private.get_account_context',
      ['00000000-0000-0000-0000-000000000000'],
    );

    expect(result).toEqual([{ user_id: 'test-user' }]);
    expect(fake.connect).toHaveBeenCalledOnce();
    expect(fake.query.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      'SET LOCAL ROLE ycs_account_context_executor',
      'SELECT * FROM private.get_account_context($1)',
      'COMMIT',
    ]);
    expect(fake.end).toHaveBeenCalledOnce();
  });

  it('rejects unapproved functions before creating a client', async () => {
    const fake = makeClient();
    const createClient = vi.fn(() => fake.client);
    const callPrivateFunction = createPrivateFunctionCaller(createClient);

    await expect(
      callPrivateFunction('private.transition_user_account_status', []),
    ).rejects.toThrow('Private database function is not approved.');

    expect(createClient).not.toHaveBeenCalled();
  });

  it('rejects excessive arguments before creating a client', async () => {
    const fake = makeClient();
    const createClient = vi.fn(() => fake.client);
    const callPrivateFunction = createPrivateFunctionCaller(createClient);

    await expect(
      callPrivateFunction('private.get_account_context', Array(33).fill(null)),
    ).rejects.toThrow('accept at most 32 arguments');

    expect(createClient).not.toHaveBeenCalled();
  });

  it('rolls back when function execution fails and closes the client', async () => {
    const fake = makeClient();
    fake.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT *')) {
        throw new Error('simulated function failure');
      }
      return { rows: [] };
    });

    const callPrivateFunction = createPrivateFunctionCaller(() => fake.client);

    await expect(
      callPrivateFunction('private.get_account_context', ['invalid-user']),
    ).rejects.toThrow('simulated function failure');

    expect(fake.query.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      'SET LOCAL ROLE ycs_account_context_executor',
      'SELECT * FROM private.get_account_context($1)',
      'ROLLBACK',
    ]);
    expect(fake.end).toHaveBeenCalledOnce();
  });

  it('closes the client when BEGIN fails', async () => {
    const fake = makeClient();
    const beginFailure = new Error('connection lost during BEGIN');
    fake.query.mockImplementation(async (sql: string) => {
      if (sql === 'BEGIN') throw beginFailure;
      return { rows: [] };
    });

    const callPrivateFunction = createPrivateFunctionCaller(() => fake.client);

    await expect(
      callPrivateFunction('private.get_account_context', ['valid-user']),
    ).rejects.toMatchObject({
      name: 'DiscardPrivateDatabaseConnectionError',
      cause: beginFailure,
    });

    expect(fake.query.mock.calls.map(([sql]) => sql)).toEqual(['BEGIN']);
    expect(fake.end).toHaveBeenCalledOnce();
  });

  it('closes the client when rollback fails', async () => {
    const fake = makeClient();
    fake.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT *')) throw new Error('function failure');
      if (sql === 'ROLLBACK') throw new Error('rollback failure');
      return { rows: [] };
    });

    const callPrivateFunction = createPrivateFunctionCaller(() => fake.client);

    await expect(
      callPrivateFunction('private.get_account_context', ['invalid-user']),
    ).rejects.toBeInstanceOf(AggregateError);

    expect(fake.end).toHaveBeenCalledOnce();
  });

  it('preserves the operation error if closing also fails', async () => {
    const fake = makeClient();
    const operationFailure = new Error('query failed');
    fake.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT *')) throw operationFailure;
      return { rows: [] };
    });
    fake.end.mockRejectedValue(new Error('client close failed'));

    const callPrivateFunction = createPrivateFunctionCaller(() => fake.client);

    await expect(
      callPrivateFunction('private.get_account_context', ['invalid-user']),
    ).rejects.toMatchObject({
      name: 'AggregateError',
      errors: expect.arrayContaining([operationFailure]),
    });
  });

  it('closes a client whose connection attempt failed', async () => {
    const fake = makeClient();
    const connectFailure = new Error('connection refused');
    fake.connect.mockRejectedValue(connectFailure);

    const callPrivateFunction = createPrivateFunctionCaller(() => fake.client);

    await expect(
      callPrivateFunction('private.get_account_context', ['valid-user']),
    ).rejects.toBe(connectFailure);

    expect(fake.query).not.toHaveBeenCalled();
    expect(fake.end).toHaveBeenCalledOnce();
  });
});

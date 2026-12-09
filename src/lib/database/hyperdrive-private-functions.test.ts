import { describe, expect, it, vi } from 'vitest';
import {
  createHyperdrivePrivateFunctionCaller,
  type HyperdriveConnectionBinding,
} from './internal/hyperdrive-private-function-caller';
import type { PrivateFunctionClient } from './internal/private-function-caller';

function makeClient() {
  const query = vi.fn(async (sql: string) => {
    if (sql.startsWith('SELECT *')) return { rows: [{ user_id: 'hyperdrive-user' }] };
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

describe('Cloudflare Hyperdrive private function adapter', () => {
  it('resolves the binding and creates a fresh client for every invocation', async () => {
    const first = makeClient();
    const second = makeClient();
    const clients = [first, second];
    const getBinding = vi.fn<() => HyperdriveConnectionBinding>(() => ({
      connectionString: 'postgresql://runtime:local@hyperdrive.example.test/ycs',
    }));
    const createClient = vi.fn(() => {
      const next = clients.shift();
      if (!next) throw new Error('Unexpected extra client creation.');
      return next.client;
    });
    const callPrivateFunction = createHyperdrivePrivateFunctionCaller(
      getBinding,
      createClient,
    );

    const firstRows = await callPrivateFunction<{ user_id: string }>(
      'private.get_account_context',
      ['00000000-0000-0000-0000-000000000000'],
    );
    const secondRows = await callPrivateFunction<{ user_id: string }>(
      'private.get_account_context',
      ['00000000-0000-0000-0000-000000000000'],
    );

    expect(firstRows).toEqual([{ user_id: 'hyperdrive-user' }]);
    expect(secondRows).toEqual([{ user_id: 'hyperdrive-user' }]);
    expect(getBinding).toHaveBeenCalledTimes(2);
    expect(createClient).toHaveBeenCalledTimes(2);
    expect(createClient).toHaveBeenCalledWith(
      'postgresql://runtime:local@hyperdrive.example.test/ycs',
    );
    expect(first.end).toHaveBeenCalledOnce();
    expect(second.end).toHaveBeenCalledOnce();
  });

  it('rejects an absent binding before creating a client', async () => {
    const getBinding = vi.fn<() => HyperdriveConnectionBinding>(() => ({
      connectionString: '',
    }));
    const createClient = vi.fn(() => makeClient().client);
    const callPrivateFunction = createHyperdrivePrivateFunctionCaller(
      getBinding,
      createClient,
    );

    await expect(
      callPrivateFunction('private.get_account_context', ['user-id']),
    ).rejects.toThrow('HYPERDRIVE_PRIVATE binding is not configured.');

    expect(createClient).not.toHaveBeenCalled();
  });

  it('rejects non-PostgreSQL binding URLs', async () => {
    const getBinding = vi.fn<() => HyperdriveConnectionBinding>(() => ({
      connectionString: 'https://example.test',
    }));
    const createClient = vi.fn(() => makeClient().client);
    const callPrivateFunction = createHyperdrivePrivateFunctionCaller(
      getBinding,
      createClient,
    );

    await expect(
      callPrivateFunction('private.get_account_context', ['user-id']),
    ).rejects.toThrow('must provide a PostgreSQL connection URL');

    expect(createClient).not.toHaveBeenCalled();
  });
});

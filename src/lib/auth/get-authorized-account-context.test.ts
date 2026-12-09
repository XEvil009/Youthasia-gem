import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';

import { getCurrentUser } from '@/lib/auth/get-current-user';
import { callPrivateFunction } from '@/lib/database/private-functions';
import { getAuthorizedAccountContext } from './get-authorized-account-context';

vi.mock('@/lib/auth/get-current-user', () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock('@/lib/database/private-functions', () => ({
  callPrivateFunction: vi.fn(),
}));

const verifiedUserId = '11111111-1111-4111-8111-111111111111';

const validRow = {
  user_id: verifiedUserId,
  profile: {
    id: verifiedUserId,
    account_status: 'active',
  },
  account_types: [{ code: 'candidate' }],
  memberships: [],
  verification: [{ type: 'email', status: 'verified' }],
};

const mockDatabaseCall = vi.mocked(callPrivateFunction) as unknown as {
  mockResolvedValue: (value: unknown) => void;
  mockRejectedValue: (value: unknown) => void;
  mockClear: () => void;
  mock: { calls: unknown[][] };
};

describe('getAuthorizedAccountContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not query the database when there is no verified user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    await expect(getAuthorizedAccountContext()).resolves.toBeNull();

    expect(callPrivateFunction).not.toHaveBeenCalled();
  });

  it('uses only the verified Supabase user ID for the database lookup', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    mockDatabaseCall.mockResolvedValue([validRow]);

    const result = await getAuthorizedAccountContext();

    expect(callPrivateFunction).toHaveBeenCalledOnce();
    expect(callPrivateFunction).toHaveBeenCalledWith(
      'private.get_account_context',
      [verifiedUserId],
    );

    expect(result).toEqual({
      userId: verifiedUserId,
      profile: {
        id: verifiedUserId,
        accountStatus: 'active',
      },
      accountTypes: ['candidate'],
      memberships: [],
      verification: [
        { type: 'email', status: 'verified' },
      ],
    });
  });

  it('rejects a database row belonging to a different user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    mockDatabaseCall.mockResolvedValue([
      {
        ...validRow,
        user_id: '22222222-2222-4222-8222-222222222222',
      },
    ]);

    await expect(
      getAuthorizedAccountContext(),
    ).rejects.toThrow(
      'Account context identity does not match the verified user.',
    );
  });

  it('rejects a profile belonging to a different user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    mockDatabaseCall.mockResolvedValue([
      {
        ...validRow,
        profile: {
          ...validRow.profile,
          id: '22222222-2222-4222-8222-222222222222',
        },
      },
    ]);

    await expect(
      getAuthorizedAccountContext(),
    ).rejects.toThrow(
      'Account profile identity does not match the verified user.',
    );
  });

  it('rejects an unexpected database row count', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    mockDatabaseCall.mockResolvedValue([]);

    await expect(
      getAuthorizedAccountContext(),
    ).rejects.toThrow(
      'Account context lookup returned an unexpected row count.',
    );
  });

  it('rejects malformed account context data', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    mockDatabaseCall.mockResolvedValue([
      {
        ...validRow,
        account_types: [{ code: 'unknown_role' }],
      },
    ]);

    await expect(
      getAuthorizedAccountContext(),
    ).rejects.toThrow(
      'Invalid account type returned by the database.',
    );
  });

  it('preserves database errors', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: verifiedUserId,
    } as User);

    const databaseError = new Error('database unavailable');
    mockDatabaseCall.mockRejectedValue(databaseError);

    await expect(
      getAuthorizedAccountContext(),
    ).rejects.toBe(databaseError);
  });
});

import type { Session } from '@supabase/supabase-js';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import type { SecondBrainClient } from '../../lib/supabase/client';
import { AuthContext } from '../auth/authContext';
import { CaptureDetailPage } from './CaptureDetailPage';

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function record(id: string, title: string) {
  return {
    attachments: [],
    capture_tags: [],
    content: `${title} body`,
    created_at: '2026-07-24T12:00:00.000Z',
    id,
    is_favorite: false,
    kind: 'note',
    source_url: null,
    status: 'inbox',
    title,
    updated_at: '2026-07-24T12:00:00.000Z',
  };
}

describe('capture detail loading', () => {
  it('ignores a slow response for a capture the user has already left', async () => {
    const pending = new Map<string, Deferred<{ data: unknown; error: null }>>();
    const from = vi.fn(() => {
      let id = '';
      const builder = {
        eq: vi.fn((column: string, value: string) => {
          if (column === 'id') id = value;
          return builder;
        }),
        select: vi.fn(() => builder),
        single: vi.fn(() => {
          const slot = deferred<{ data: unknown; error: null }>();
          pending.set(id, slot);
          return slot.promise;
        }),
      };
      return builder;
    });
    const client = {
      from,
      rpc: vi.fn(),
      storage: { from: vi.fn() },
    } as unknown as SecondBrainClient;
    const session = { access_token: 't', user: { id: 'user-1' } } as unknown as Session;

    render(
      <MemoryRouter initialEntries={['/captures/a']}>
        <AuthContext.Provider value={{ client, error: null, isRestoring: false, session }}>
          <Link to="/captures/b">Go to B</Link>
          <Routes>
            <Route path="/captures/:captureId" element={<CaptureDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await vi.waitFor(() => expect(pending.has('a')).toBe(true));
    fireEvent.click(screen.getByRole('link', { name: 'Go to B' }));
    await vi.waitFor(() => expect(pending.has('b')).toBe(true));

    await act(async () => {
      pending.get('b')!.resolve({ data: record('b', 'Capture B'), error: null });
    });
    expect(await screen.findByRole('heading', { name: 'Capture B' })).toBeVisible();

    // The older request for A finishes last; it must not replace B.
    await act(async () => {
      pending.get('a')!.resolve({ data: record('a', 'Capture A'), error: null });
    });
    expect(screen.getByRole('heading', { name: 'Capture B' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Capture A' })).not.toBeInTheDocument();
  });
});

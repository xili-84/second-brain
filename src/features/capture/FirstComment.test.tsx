import type { Session } from '@supabase/supabase-js';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SecondBrainClient } from '../../lib/supabase/client';
import { AuthContext } from '../auth/authContext';
import { PendingShareContext } from '../share-target/pendingShareContext';
import { CaptureDetailPage } from './CaptureDetailPage';
import { splitTextWithSafeLinks } from './detail/safeLinks';
import { QuickCapturePage } from './QuickCapturePage';

const SESSION = {
  access_token: 'token',
  user: { id: '8cfd9d8f-dde8-4ec3-b7d8-2fcb4241240d' },
} as unknown as Session;

function createCaptureClient(initial: Record<string, unknown>) {
  let stored = { ...initial };
  const insertCall = vi.fn();
  const updateCall = vi.fn();

  const from = vi.fn((table: string) => {
    let operation: 'insert' | 'select' | 'update' = 'select';
    let lastUpdate: Record<string, unknown> = {};
    const builder = {
      eq: vi.fn(() => builder),
      insert: insertCall.mockImplementation((row: Record<string, unknown>) => {
        operation = 'insert';
        stored = { ...stored, ...row };
        return builder;
      }),
      order: vi.fn(() => Promise.resolve({ data: [], error: null })),
      select: vi.fn(() => builder),
      single: vi.fn(() => {
        if (operation === 'insert') {
          return Promise.resolve({ data: { id: stored.id }, error: null });
        }
        if (operation === 'update') {
          stored = { ...stored, ...lastUpdate };
          return Promise.resolve({ data: stored, error: null });
        }
        return Promise.resolve({ data: table === 'captures' ? stored : [], error: null });
      }),
      update: updateCall.mockImplementation((patch: Record<string, unknown>) => {
        operation = 'update';
        lastUpdate = patch;
        return builder;
      }),
    };
    return builder;
  });

  const client = {
    from,
    rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    storage: {
      from: vi.fn().mockReturnValue({
        createSignedUrl: vi
          .fn()
          .mockResolvedValue({ data: { signedUrl: 'https://storage.test/img' }, error: null }),
      }),
    },
  } as unknown as SecondBrainClient;

  return { client, insertCall, updateCall };
}

describe('first comment', () => {
  const writeText = vi.fn();
  const execCommand = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    writeText.mockResolvedValue(undefined);
    execCommand.mockReset();
    execCommand.mockReturnValue(true);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand,
    });
  });

  it('linkifies only http(s) URLs and strips trailing punctuation', () => {
    const segments = splitTextWithSafeLinks(
      'Read more at https://okdaily.net/story-1. Ignore javascript:alert(1) and data:text/html,x',
    );
    const links = segments.filter((segment) => segment.href);
    expect(links).toEqual([
      { href: 'https://okdaily.net/story-1', text: 'https://okdaily.net/story-1' },
    ]);
  });

  it('saves first_comment on new capture and clears it on discard', async () => {
    const { client, insertCall } = createCaptureClient({ id: 'new-1' });
    render(
      <MemoryRouter initialEntries={['/capture']}>
        <AuthContext.Provider value={{ client, error: null, isRestoring: false, session: SESSION }}>
          <PendingShareContext.Provider
            value={{
              clearPendingShare: vi.fn().mockResolvedValue(undefined),
              error: null,
              pendingShare: null,
            }}
          >
            <QuickCapturePage />
          </PendingShareContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    const noteBox = screen.getByRole('textbox', { name: 'Note' });
    const commentBox = screen.getByRole('textbox', { name: /First comment/i });

    fireEvent.change(noteBox, { target: { value: 'Main Facebook post caption' } });
    fireEvent.change(commentBox, {
      target: { value: 'Full article here:\nhttps://okdaily.net/article' },
    });

    // Discard clears both fields
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(commentBox).toHaveValue(''));
    expect(noteBox).toHaveValue('');

    // Fill again and save
    fireEvent.change(noteBox, { target: { value: 'Main Facebook post caption' } });
    fireEvent.change(commentBox, {
      target: { value: 'Full article here:\nhttps://okdaily.net/article' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save to inbox' }));

    expect(await screen.findByText('Capture saved to your inbox.')).toBeVisible();
    expect(insertCall).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Main Facebook post caption',
        first_comment: 'Full article here:\nhttps://okdaily.net/article',
      }),
    );
  });

  it('copies main content and first comment independently on detail view', async () => {
    const { client } = createCaptureClient({
      attachments: [],
      content: 'Main post caption only',
      created_at: '2026-12-27T12:00:00.000Z',
      first_comment: 'Read the full story:\nhttps://okdaily.net/post-42',
      id: 'cap-1',
      kind: 'note',
      source_url: null,
      status: 'inbox',
      title: 'Fan page post',
      updated_at: '2026-12-27T12:00:00.000Z',
    });

    render(
      <MemoryRouter initialEntries={['/captures/cap-1']}>
        <AuthContext.Provider value={{ client, error: null, isRestoring: false, session: SESSION }}>
          <Routes>
            <Route path="/captures/:captureId" element={<CaptureDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    const card = await screen.findByRole('region', { name: 'First comment' });
    expect(within(card).getByRole('link', { name: 'https://okdaily.net/post-42' })).toHaveAttribute(
      'href',
      'https://okdaily.net/post-42',
    );

    // Top Copy button copies ONLY main content
    fireEvent.click(screen.getByRole('button', { name: 'Copy content' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Main post caption only'));

    // First comment Copy button copies ONLY first_comment and shows "Copied"
    writeText.mockClear();
    fireEvent.click(within(card).getByRole('button', { name: 'Copy first comment' }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Read the full story:\nhttps://okdaily.net/post-42'),
    );
    expect(within(card).getByRole('button', { name: 'First comment copied' })).toHaveTextContent(
      'Copied',
    );
  });

  it('hides the First comment card when first_comment is empty or null', async () => {
    const { client } = createCaptureClient({
      attachments: [],
      content: 'Plain note without a first comment',
      created_at: '2026-12-27T12:00:00.000Z',
      first_comment: null,
      id: 'cap-2',
      kind: 'note',
      source_url: null,
      status: 'inbox',
      title: 'Regular note',
      updated_at: '2026-12-27T12:00:00.000Z',
    });

    render(
      <MemoryRouter initialEntries={['/captures/cap-2']}>
        <AuthContext.Provider value={{ client, error: null, isRestoring: false, session: SESSION }}>
          <Routes>
            <Route path="/captures/:captureId" element={<CaptureDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Plain note without a first comment')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'First comment' })).not.toBeInTheDocument();
  });

  it('edits and clears first_comment from CaptureDetailPage', async () => {
    const { client, updateCall } = createCaptureClient({
      attachments: [],
      content: 'Main caption',
      created_at: '2026-12-27T12:00:00.000Z',
      first_comment: 'Original comment https://okdaily.net/old',
      id: 'cap-3',
      kind: 'note',
      source_url: null,
      status: 'inbox',
      title: 'Post',
      updated_at: '2026-12-27T12:00:00.000Z',
    });

    render(
      <MemoryRouter initialEntries={['/captures/cap-3']}>
        <AuthContext.Provider value={{ client, error: null, isRestoring: false, session: SESSION }}>
          <Routes>
            <Route path="/captures/:captureId" element={<CaptureDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await screen.findByRole('region', { name: 'First comment' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    const commentInput = screen.getByRole('textbox', { name: /First comment/i });
    expect(commentInput).toHaveValue('Original comment https://okdaily.net/old');

    // Update first comment and save
    fireEvent.change(commentInput, {
      target: { value: 'Updated comment https://okdaily.net/new' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes saved.')).toBeVisible();
    expect(updateCall).toHaveBeenCalledWith(
      expect.objectContaining({
        first_comment: 'Updated comment https://okdaily.net/new',
      }),
    );
    expect(screen.getByRole('link', { name: 'https://okdaily.net/new' })).toBeVisible();

    // Clear first comment and save -> card disappears
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByRole('textbox', { name: /First comment/i }), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes saved.')).toBeVisible();
    expect(updateCall).toHaveBeenLastCalledWith(expect.objectContaining({ first_comment: null }));
    expect(screen.queryByRole('region', { name: 'First comment' })).not.toBeInTheDocument();
  });
});

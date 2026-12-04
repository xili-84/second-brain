import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { NewCaptureLink } from './NewCaptureLink';
import { NewCaptureProvider } from './NewCaptureProvider';
import { useNewCapture } from './newCaptureContext';

function LocationPath() {
  const { pathname } = useLocation();
  return <div data-testid="path">{pathname}</div>;
}

function Register({ onFresh }: { onFresh: () => void }) {
  const newCapture = useNewCapture();
  if (newCapture) {
    newCapture.registerFreshCapture(onFresh);
  }
  return null;
}

function renderLink(path: string, onFresh = vi.fn()) {
  return {
    onFresh,
    ...render(
      <MemoryRouter initialEntries={[path]}>
        <NewCaptureProvider>
          <Register onFresh={onFresh} />
          <NewCaptureLink>New capture</NewCaptureLink>
          <Routes>
            <Route element={<div>Form</div>} path="/capture" />
            <Route element={<div>Inbox</div>} path="/inbox" />
          </Routes>
          <LocationPath />
        </NewCaptureProvider>
      </MemoryRouter>,
    ),
  };
}

describe('NewCaptureLink', () => {
  it('goes to /capture from another screen', () => {
    const { onFresh } = renderLink('/inbox');

    fireEvent.click(screen.getByRole('link', { name: 'New capture' }));

    expect(screen.getByTestId('path')).toHaveTextContent('/capture');
    expect(onFresh).not.toHaveBeenCalled();
  });

  it('asks the open capture page to start fresh when already on /capture', () => {
    const { onFresh } = renderLink('/capture');

    fireEvent.click(screen.getByRole('link', { name: 'New capture' }));

    expect(onFresh).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('path')).toHaveTextContent('/capture');
  });
});

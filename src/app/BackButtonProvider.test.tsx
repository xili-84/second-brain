import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { Sheet } from '../components/Sheet';
import { useBackHandler } from './backButton';
import { BackButtonProvider } from './BackButtonProvider';

function LocationReadout() {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname + search}</div>;
}

function createBackDriver() {
  let listener: (() => void) | null = null;
  const subscribe = vi.fn((fn: () => void) => {
    listener = fn;
    return () => {
      if (listener === fn) {
        listener = null;
      }
    };
  });
  const pressBack = () => {
    act(() => {
      listener?.();
    });
  };
  return { pressBack, subscribe };
}

describe('Android BackButtonProvider', () => {
  it('exits the app on root /inbox and /login when nothing is open', () => {
    const exitApp = vi.fn();
    const driver = createBackDriver();

    render(
      <MemoryRouter initialEntries={['/inbox']}>
        <BackButtonProvider onExitApp={exitApp} subscribe={driver.subscribe}>
          <LocationReadout />
          <Routes>
            <Route path="/inbox" element={<h1>Inbox</h1>} />
            <Route path="/login" element={<h1>Login</h1>} />
          </Routes>
        </BackButtonProvider>
      </MemoryRouter>,
    );

    driver.pressBack();
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  it('navigates from Reviewed or Archived to Inbox before exiting', () => {
    const exitApp = vi.fn();
    const driver = createBackDriver();

    render(
      <MemoryRouter initialEntries={['/reviewed']}>
        <BackButtonProvider onExitApp={exitApp} subscribe={driver.subscribe}>
          <LocationReadout />
          <Routes>
            <Route path="/inbox" element={<h1>Inbox</h1>} />
            <Route path="/reviewed" element={<h1>Reviewed</h1>} />
            <Route path="/archived" element={<h1>Archived</h1>} />
          </Routes>
        </BackButtonProvider>
      </MemoryRouter>,
    );

    driver.pressBack();
    expect(exitApp).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/inbox');

    // Second back press on root Inbox exits the app.
    driver.pressBack();
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  it('follows in-app history back from detail and /capture, then exits at root Inbox', () => {
    const exitApp = vi.fn();
    const driver = createBackDriver();

    render(
      <MemoryRouter initialEntries={['/inbox']}>
        <BackButtonProvider onExitApp={exitApp} subscribe={driver.subscribe}>
          <LocationReadout />
          <Routes>
            <Route
              path="/inbox"
              element={
                <div>
                  <Link to="/reviewed">Reviewed</Link>
                  <Link to="/capture">New capture</Link>
                </div>
              }
            />
            <Route path="/reviewed" element={<Link to="/captures/123">Open capture</Link>} />
            <Route path="/captures/:id" element={<h1>Detail</h1>} />
            <Route path="/capture" element={<h1>Capture</h1>} />
          </Routes>
        </BackButtonProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Reviewed' }));
    fireEvent.click(screen.getByRole('link', { name: 'Open capture' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/captures/123');

    driver.pressBack();
    expect(screen.getByTestId('location')).toHaveTextContent('/reviewed');
    expect(exitApp).not.toHaveBeenCalled();

    driver.pressBack();
    expect(screen.getByTestId('location')).toHaveTextContent('/inbox');
    expect(exitApp).not.toHaveBeenCalled();

    driver.pressBack();
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  it('enforces priority order: overlay > mode > route > exitApp', () => {
    const exitApp = vi.fn();
    const driver = createBackDriver();
    const events: string[] = [];

    function DemoScreen() {
      const [sheetOpen, setSheetOpen] = useState(true);
      const [selecting, setSelecting] = useState(true);
      const [searching, setSearching] = useState(true);

      useBackHandler(
        'mode',
        () => {
          if (selecting) {
            events.push('exit-select');
            setSelecting(false);
            return true;
          }
          if (searching) {
            events.push('clear-search');
            setSearching(false);
            return true;
          }
          return false;
        },
        selecting || searching,
      );

      return (
        <div>
          <span data-testid="state">
            {`sheet=${sheetOpen} select=${selecting} search=${searching}`}
          </span>
          {sheetOpen && (
            <Sheet
              labelledBy="demo-sheet"
              onClose={() => {
                events.push('close-sheet');
                setSheetOpen(false);
              }}
            >
              <h2 id="demo-sheet">Account</h2>
            </Sheet>
          )}
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={['/inbox']}>
        <BackButtonProvider onExitApp={exitApp} subscribe={driver.subscribe}>
          <Routes>
            <Route path="/inbox" element={<DemoScreen />} />
          </Routes>
        </BackButtonProvider>
      </MemoryRouter>,
    );

    // 1. Closes Sheet first
    driver.pressBack();
    expect(events).toEqual(['close-sheet']);
    expect(exitApp).not.toHaveBeenCalled();

    // 2. Exits multi-select mode
    driver.pressBack();
    expect(events).toEqual(['close-sheet', 'exit-select']);
    expect(exitApp).not.toHaveBeenCalled();

    // 3. Clears active search
    driver.pressBack();
    expect(events).toEqual(['close-sheet', 'exit-select', 'clear-search']);
    expect(exitApp).not.toHaveBeenCalled();

    // 4. Now on root Inbox with nothing open -> exits app
    driver.pressBack();
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  it('does not dismiss a locked Sheet (canDismiss=false) or leak Back to the route behind it', () => {
    const exitApp = vi.fn();
    const driver = createBackDriver();
    const onClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/reviewed']}>
        <BackButtonProvider onExitApp={exitApp} subscribe={driver.subscribe}>
          <LocationReadout />
          <Routes>
            <Route
              path="/reviewed"
              element={
                <Sheet canDismiss={false} labelledBy="busy-sheet" onClose={onClose}>
                  <h2 id="busy-sheet">Deleting…</h2>
                </Sheet>
              }
            />
            <Route path="/inbox" element={<h1>Inbox</h1>} />
          </Routes>
        </BackButtonProvider>
      </MemoryRouter>,
    );

    driver.pressBack();
    expect(onClose).not.toHaveBeenCalled();
    expect(exitApp).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/reviewed');
  });
});

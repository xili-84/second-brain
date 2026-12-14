import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A plain holder rather than vi.fn: a vi.fn that throws or rejects is re-reported by vitest as a failure.
const native = vi.hoisted(() => ({ getInfo: (): Promise<unknown> => Promise.resolve(null) }));

vi.mock('./nativeInsets', () => ({ insetsInfo: () => ({ getInfo: () => native.getInfo() }) }));

import { InsetsDiagnostics } from './InsetsDiagnostics';
import { describeLayout, measureCssInsets } from './insetsDiagnostics';

const phone = {
  cutoutTopPx: 74,
  density: 2.625,
  edgeToEdge: true,
  keyboard: false,
  navigationBarPx: 0,
  sdk: 29,
  statusBarPx: 74,
  webView: '83.0.4103.106',
  windowPaddingBottomPx: 0,
  windowPaddingTopPx: 0,
};

/** jsdom has no CSS engine for var(); stand in for the browser's computed padding. */
function mockComputedPadding(top: string, bottom: string) {
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({
    paddingBottom: bottom,
    paddingTop: top,
  } as CSSStyleDeclaration);
}

afterEach(() => vi.restoreAllMocks());

describe('describeLayout', () => {
  it('names the Android version, edge-to-edge and the insets the page uses', () => {
    const [page, system] = describeLayout(phone, { bottom: 0, top: 28 });

    expect(page).toBe('Android SDK 29 · edge-to-edge yes · top inset 28px · bottom inset 0px');
    expect(system).toContain('status bar 74px, notch 74px');
    expect(system).toContain('window padding 0/0px');
    expect(system).toContain('WebView 83.0.4103.106');
  });

  it('says no when the window is not drawn behind the bars', () => {
    const [page] = describeLayout({ ...phone, edgeToEdge: false }, { bottom: 48, top: 24 });

    expect(page).toContain('edge-to-edge no');
  });
});

describe('measureCssInsets', () => {
  it('reads the padding that --safe-top and --safe-bottom resolve to and cleans up', () => {
    mockComputedPadding('27.4px', '47.6px');

    expect(measureCssInsets()).toEqual({ bottom: 48, top: 27 });
    expect(document.documentElement.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('treats an unset inset as 0', () => {
    mockComputedPadding('', '');

    expect(measureCssInsets()).toEqual({ bottom: 0, top: 0 });
  });
});

describe('InsetsDiagnostics', () => {
  it('shows the readout once Android answers', async () => {
    native.getInfo = () => Promise.resolve(phone);
    mockComputedPadding('0px', '0px');

    render(<InsetsDiagnostics />);

    expect(
      await screen.findByText(
        'Android SDK 29 · edge-to-edge yes · top inset 0px · bottom inset 0px',
      ),
    ).toBeVisible();
  });

  it('shows nothing when the native plugin is unavailable', async () => {
    // An older app build has no InsetsInfo plugin: the bridge call fails ("not implemented").
    native.getInfo = () => Promise.reject(new Error('not implemented'));

    const { container } = render(<InsetsDiagnostics />);
    await act(async () => undefined);

    expect(container).toBeEmptyDOMElement();
  });
});

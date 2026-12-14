import type { NativeInsets } from './nativeInsets';

export type CssInsets = { bottom: number; top: number };

/** The top and bottom safe-area padding the page is really using, measured, in CSS pixels. */
export function measureCssInsets(root: HTMLElement = document.documentElement): CssInsets {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;padding-top:var(--safe-top);padding-bottom:var(--safe-bottom)';
  root.appendChild(probe);
  const style = window.getComputedStyle(probe);
  const insets = {
    bottom: Math.round(Number.parseFloat(style.paddingBottom) || 0),
    top: Math.round(Number.parseFloat(style.paddingTop) || 0),
  };
  probe.remove();
  return insets;
}

function pixels(value: number) {
  return `${Math.round(value)}px`;
}

/** Two short lines a person can screenshot: what the page uses, and what Android reported. */
export function describeLayout(native: NativeInsets, css: CssInsets): [string, string] {
  return [
    `Android SDK ${native.sdk} · edge-to-edge ${native.edgeToEdge ? 'yes' : 'no'} · top inset ${pixels(css.top)} · bottom inset ${pixels(css.bottom)}`,
    `System: status bar ${native.statusBarPx}px, notch ${native.cutoutTopPx}px, nav bar ${native.navigationBarPx}px, window padding ${native.windowPaddingTopPx}/${native.windowPaddingBottomPx}px, WebView ${native.webView}`,
  ];
}

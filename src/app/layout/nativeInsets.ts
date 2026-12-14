import { registerPlugin } from '@capacitor/core';

/** Read-only window numbers from the Android app, in device pixels unless noted. */
export type NativeInsets = {
  cutoutTopPx: number;
  density: number;
  edgeToEdge: boolean;
  keyboard: boolean;
  navigationBarPx: number;
  sdk: number;
  statusBarPx: number;
  webView: string;
  windowPaddingBottomPx: number;
  windowPaddingTopPx: number;
};

type InsetsInfoPlugin = { getInfo(): Promise<NativeInsets> };

let plugin: InsetsInfoPlugin | null = null;

/** Registered on first use, so the web build and tests never touch the native bridge. */
export function insetsInfo() {
  plugin ??= registerPlugin<InsetsInfoPlugin>('InsetsInfo');
  return plugin;
}

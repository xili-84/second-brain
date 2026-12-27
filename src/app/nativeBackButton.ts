import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

type NativeBackButtonPlugin = {
  addListener(eventName: 'backButton', listener: () => void): Promise<PluginListenerHandle>;
  exitApp(): Promise<void>;
};

const BackButton = registerPlugin<NativeBackButtonPlugin>('BackButton');

/** True only inside the installed Android app; web browsers keep their native Back history. */
export function isAndroidBackButtonSupported() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/** Subscribes to Android hardware/gesture Back presses. Returns an unsubscribe callback. */
export function subscribeToAndroidBackButton(listener: () => void): () => void {
  if (!isAndroidBackButtonSupported()) {
    return () => undefined;
  }

  let active = true;
  let handle: PluginListenerHandle | null = null;

  void BackButton.addListener('backButton', () => {
    if (active) {
      listener();
    }
  })
    .then((registered) => {
      if (active) {
        handle = registered;
      } else {
        void registered.remove();
      }
    })
    .catch(() => undefined);

  return () => {
    active = false;
    if (handle) {
      void handle.remove();
      handle = null;
    }
  };
}

/** Exits the Android activity when the user presses Back on the root Inbox screen. */
export function exitAndroidApp() {
  if (!isAndroidBackButtonSupported()) {
    return;
  }
  void BackButton.exitApp().catch(() => undefined);
}

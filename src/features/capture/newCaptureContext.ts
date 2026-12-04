import { createContext, useContext } from 'react';

export type NewCaptureContextValue = {
  /** Asks the open /capture page to show a blank form. No-op when that page is holding unsaved work. */
  openFreshCapture: () => void;
  /** The /capture page registers its reset handler for as long as it is mounted. */
  registerFreshCapture: (handler: (() => void) | null) => void;
};

export const NewCaptureContext = createContext<NewCaptureContextValue | null>(null);

export function useNewCapture() {
  return useContext(NewCaptureContext);
}

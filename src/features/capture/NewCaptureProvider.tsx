import { useMemo, useRef, type ReactNode } from 'react';

import { NewCaptureContext, type NewCaptureContextValue } from './newCaptureContext';

export function NewCaptureProvider({ children }: { children: ReactNode }) {
  const handlerRef = useRef<(() => void) | null>(null);
  const value = useMemo<NewCaptureContextValue>(
    () => ({
      openFreshCapture: () => {
        handlerRef.current?.();
      },
      registerFreshCapture: (handler) => {
        handlerRef.current = handler;
      },
    }),
    [],
  );

  return <NewCaptureContext.Provider value={value}>{children}</NewCaptureContext.Provider>;
}

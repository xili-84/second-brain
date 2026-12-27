import { createContext, useContext, useEffect, useRef } from 'react';

/**
 * Priority order for Android Back presses:
 *   overlay — sheets, confirm dialogs, full-screen image viewer, tag suggestions
 *   mode    — multi-select mode, detail edit mode, active search, mid-save guard
 *   route   — route-specific back fallback (e.g. capture detail parent tab)
 */
export type BackPriority = 'overlay' | 'mode' | 'route';

/** Returns true if the handler consumed the Back press, or false to fall through. */
export type BackHandler = () => boolean;

export type BackButtonContextValue = {
  canGoBack: () => boolean;
  dispatchBack: () => void;
  register: (priority: BackPriority, handler: BackHandler) => () => void;
};

export const BackButtonContext = createContext<BackButtonContextValue | null>(null);

export function useBackButton() {
  return useContext(BackButtonContext);
}

/**
 * Registers an Android Back button handler while `enabled` is true.
 * Safe to call outside BackButtonProvider (a no-op in isolated component tests).
 */
export function useBackHandler(priority: BackPriority, handler: BackHandler, enabled = true) {
  const context = useBackButton();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!context || !enabled) {
      return;
    }
    return context.register(priority, () => handlerRef.current());
  }, [context, enabled, priority]);
}

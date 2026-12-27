import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

import {
  BackButtonContext,
  type BackButtonContextValue,
  type BackHandler,
  type BackPriority,
} from './backButton';
import { exitAndroidApp, subscribeToAndroidBackButton } from './nativeBackButton';

const PRIORITY_WEIGHT: Record<BackPriority, number> = {
  overlay: 30,
  mode: 20,
  route: 10,
};

type Registration = {
  handler: BackHandler;
  id: number;
  priority: BackPriority;
};

const ROOT_PATHS = new Set(['/', '/inbox', '/login']);

type BackButtonProviderProps = {
  children: ReactNode;
  /** Override for tests; defaults to exiting the Android activity. */
  onExitApp?: () => void;
  /** Override for tests; defaults to subscribing to the native Android BackButton plugin. */
  subscribe?: (listener: () => void) => () => void;
};

/**
 * Coordinates Android hardware/gesture Back presses across overlays, in-page modes and routes.
 * On the web, `subscribeToAndroidBackButton` is a no-op so browser history behaves normally.
 */
export function BackButtonProvider({
  children,
  onExitApp = exitAndroidApp,
  subscribe = subscribeToAndroidBackButton,
}: BackButtonProviderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  const registrations = useRef<Registration[]>([]);
  const nextId = useRef(1);
  const historyDepth = useRef(0);
  const lastLocationKey = useRef<string | null>(null);
  const { key: locationKey } = useLocation();

  // Track in-app navigation depth so we know whether navigate(-1) stays inside the app.
  useEffect(() => {
    if (lastLocationKey.current === null) {
      lastLocationKey.current = locationKey;
      return;
    }
    if (lastLocationKey.current === locationKey) {
      return;
    }
    lastLocationKey.current = locationKey;
    if (navigationType === 'PUSH') {
      historyDepth.current += 1;
    } else if (navigationType === 'POP') {
      historyDepth.current = Math.max(0, historyDepth.current - 1);
    }
  }, [locationKey, navigationType]);

  const canGoBack = useCallback(() => {
    if (historyDepth.current > 0) {
      return true;
    }
    const state = window.history.state as { idx?: unknown } | null;
    return typeof state?.idx === 'number' && state.idx > 0;
  }, []);

  const stateRef = useRef({ canGoBack, navigate, onExitApp, pathname });
  stateRef.current = { canGoBack, navigate, onExitApp, pathname };

  const register = useCallback((priority: BackPriority, handler: BackHandler) => {
    const entry: Registration = { handler, id: nextId.current++, priority };
    registrations.current.push(entry);
    return () => {
      registrations.current = registrations.current.filter((item) => item.id !== entry.id);
    };
  }, []);

  const dispatchBack = useCallback(() => {
    // Highest priority first; within the same priority, most recently mounted first (LIFO).
    const ordered = [...registrations.current].sort(
      (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || b.id - a.id,
    );

    for (const entry of ordered) {
      if (entry.handler()) {
        return;
      }
    }

    const {
      canGoBack: hasHistory,
      navigate: go,
      onExitApp: exit,
      pathname: path,
    } = stateRef.current;

    if (ROOT_PATHS.has(path)) {
      exit();
      return;
    }

    if (hasHistory()) {
      go(-1);
      return;
    }

    go('/inbox', { replace: true });
  }, []);

  useEffect(() => subscribe(dispatchBack), [dispatchBack, subscribe]);

  const value = useMemo<BackButtonContextValue>(
    () => ({ canGoBack, dispatchBack, register }),
    [canGoBack, dispatchBack, register],
  );

  return <BackButtonContext.Provider value={value}>{children}</BackButtonContext.Provider>;
}

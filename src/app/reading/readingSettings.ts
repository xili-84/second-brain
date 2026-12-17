import { useCallback, useEffect, useState } from 'react';

/**
 * Reading settings (Account > Reading), stored per device like the appearance choice.
 * public/theme-init.js applies a saved choice before the first paint (same key and values);
 * keep both files in sync.
 */
export type TextSize = 'default' | 'large' | 'small' | 'xlarge';
export type ReadingWidth = 'default' | 'narrow' | 'wide';
export type LineSpacing = 'compact' | 'default' | 'relaxed';
export type ReadingLook = 'classic' | 'default';

export type ReadingSettings = {
  lineSpacing: LineSpacing;
  look: ReadingLook;
  textSize: TextSize;
  width: ReadingWidth;
};

export const READING_STORAGE_KEY = 'second-brain.reading';

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  lineSpacing: 'default',
  look: 'default',
  textSize: 'default',
  width: 'default',
};

const TEXT_SIZES: readonly TextSize[] = ['small', 'default', 'large', 'xlarge'];
const WIDTHS: readonly ReadingWidth[] = ['narrow', 'default', 'wide'];
const LINE_SPACINGS: readonly LineSpacing[] = ['compact', 'default', 'relaxed'];
const LOOKS: readonly ReadingLook[] = ['default', 'classic'];

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function parseReadingSettings(raw: string | null): ReadingSettings {
  if (!raw) {
    return DEFAULT_READING_SETTINGS;
  }
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    return {
      lineSpacing: pick(data.lineSpacing, LINE_SPACINGS, 'default'),
      look: pick(data.look, LOOKS, 'default'),
      textSize: pick(data.textSize, TEXT_SIZES, 'default'),
      width: pick(data.width, WIDTHS, 'default'),
    };
  } catch {
    return DEFAULT_READING_SETTINGS;
  }
}

export function readReadingSettings(): ReadingSettings {
  try {
    return parseReadingSettings(window.localStorage.getItem(READING_STORAGE_KEY));
  } catch {
    return DEFAULT_READING_SETTINGS;
  }
}

export function isDefaultReadingSettings(settings: ReadingSettings) {
  return (
    settings.lineSpacing === 'default' &&
    settings.look === 'default' &&
    settings.textSize === 'default' &&
    settings.width === 'default'
  );
}

/** Sets data attributes on <html>; a default choice removes its attribute so the CSS stays as before. */
export function applyReadingSettings(settings: ReadingSettings) {
  const root = document.documentElement;
  const set = (name: string, value: string) => {
    if (value === 'default') {
      root.removeAttribute(name);
    } else {
      root.setAttribute(name, value);
    }
  };
  set('data-text-size', settings.textSize);
  set('data-reading-width', settings.width);
  set('data-line-spacing', settings.lineSpacing);
  set('data-reading-look', settings.look);
}

export function saveReadingSettings(settings: ReadingSettings) {
  try {
    if (isDefaultReadingSettings(settings)) {
      window.localStorage.removeItem(READING_STORAGE_KEY);
    } else {
      window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Private mode or storage disabled: the choice still applies for this session.
  }
  applyReadingSettings(settings);
}

export function useReadingSettings() {
  const [settings, setSettings] = useState<ReadingSettings>(readReadingSettings);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === READING_STORAGE_KEY || event.key === null) {
        const next = readReadingSettings();
        setSettings(next);
        applyReadingSettings(next);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const update = useCallback((patch: Partial<ReadingSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      saveReadingSettings(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setSettings(DEFAULT_READING_SETTINGS);
    saveReadingSettings(DEFAULT_READING_SETTINGS);
  }, []);

  return { reset, settings, update };
}

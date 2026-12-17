import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import themeInitScript from '../../../public/theme-init.js?raw';
import articleCss from '../../styles/article.css?raw';
import formsCss from '../../styles/forms.css?raw';
import tokensCss from '../../styles/tokens.css?raw';
import { MoreSheet } from '../MoreSheet';
import { ReadingSettings } from './ReadingSettings';
import {
  DEFAULT_READING_SETTINGS,
  READING_STORAGE_KEY,
  applyReadingSettings,
  parseReadingSettings,
  readReadingSettings,
  saveReadingSettings,
} from './readingSettings';

const root = () => document.documentElement;

beforeEach(() => {
  window.localStorage.clear();
  for (const name of [
    'data-text-size',
    'data-reading-width',
    'data-line-spacing',
    'data-reading-look',
  ]) {
    root().removeAttribute(name);
  }
});

describe('reading settings storage', () => {
  it('falls back to the defaults for missing, broken or unknown values', () => {
    expect(parseReadingSettings(null)).toEqual(DEFAULT_READING_SETTINGS);
    expect(parseReadingSettings('{not json')).toEqual(DEFAULT_READING_SETTINGS);
    expect(parseReadingSettings('{"textSize":"huge","width":5}')).toEqual(DEFAULT_READING_SETTINGS);
  });

  it('stores a choice on this device and removes the entry again for the defaults', () => {
    saveReadingSettings({ ...DEFAULT_READING_SETTINGS, textSize: 'large' });
    expect(readReadingSettings().textSize).toBe('large');
    expect(root()).toHaveAttribute('data-text-size', 'large');

    saveReadingSettings(DEFAULT_READING_SETTINGS);
    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBeNull();
    expect(root()).not.toHaveAttribute('data-text-size');
  });

  it('sets one attribute per non-default choice', () => {
    applyReadingSettings({
      lineSpacing: 'relaxed',
      look: 'classic',
      textSize: 'small',
      width: 'wide',
    });
    expect(root()).toHaveAttribute('data-text-size', 'small');
    expect(root()).toHaveAttribute('data-reading-width', 'wide');
    expect(root()).toHaveAttribute('data-line-spacing', 'relaxed');
    expect(root()).toHaveAttribute('data-reading-look', 'classic');
  });
});

describe('theme-init.js applies reading settings before first paint', () => {
  const run = () => new Function(themeInitScript)() as void;

  it('leaves the page untouched when nothing is saved', () => {
    run();
    expect(root()).not.toHaveAttribute('data-text-size');
    expect(root()).not.toHaveAttribute('data-reading-look');
  });

  it('applies saved choices, also when the appearance is System', () => {
    window.localStorage.setItem(
      READING_STORAGE_KEY,
      JSON.stringify({
        lineSpacing: 'compact',
        look: 'classic',
        textSize: 'xlarge',
        width: 'narrow',
      }),
    );
    run();
    expect(root()).toHaveAttribute('data-text-size', 'xlarge');
    expect(root()).toHaveAttribute('data-reading-width', 'narrow');
    expect(root()).toHaveAttribute('data-line-spacing', 'compact');
    expect(root()).toHaveAttribute('data-reading-look', 'classic');
  });

  it('ignores unknown values and broken JSON', () => {
    window.localStorage.setItem(READING_STORAGE_KEY, '{"textSize":"giant"}');
    run();
    expect(root()).not.toHaveAttribute('data-text-size');
    window.localStorage.setItem(READING_STORAGE_KEY, 'nope');
    expect(() => run()).not.toThrow();
  });
});

describe('Reading section', () => {
  it('changes the text size immediately and remembers it', () => {
    render(<ReadingSettings />);
    fireEvent.click(screen.getByRole('radio', { name: 'Large' }));

    expect(root()).toHaveAttribute('data-text-size', 'large');
    expect(readReadingSettings().textSize).toBe('large');
    expect(screen.getByRole('radio', { name: 'Large' })).toBeChecked();
  });

  it('offers Classic, which disables the size, width and spacing choices', () => {
    render(<ReadingSettings />);
    fireEvent.click(screen.getByRole('radio', { name: 'Classic' }));

    expect(root()).toHaveAttribute('data-reading-look', 'classic');
    expect(screen.getByRole('radio', { name: 'Large' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Relaxed' })).toBeDisabled();
    expect(screen.getByText(/Classic keeps the sizes and column width/)).toBeVisible();
  });

  it('resets everything to the defaults', () => {
    render(<ReadingSettings />);
    const reset = screen.getByRole('button', { name: 'Reset to defaults' });
    expect(reset).toBeDisabled();

    fireEvent.click(screen.getByRole('radio', { name: 'Classic' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Wide' }));
    expect(reset).toBeEnabled();
    fireEvent.click(reset);

    expect(root()).not.toHaveAttribute('data-reading-look');
    expect(root()).not.toHaveAttribute('data-reading-width');
    expect(readReadingSettings()).toEqual(DEFAULT_READING_SETTINGS);
    expect(screen.getByRole('radio', { name: 'Large' })).toBeEnabled();
  });

  it('is in the account sheet under Appearance', () => {
    render(
      <MoreSheet email="awa@example.com" onClose={() => undefined} onSignOut={() => undefined} />,
    );
    expect(screen.getByText('Reading')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Extra large' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Narrow' })).toBeInTheDocument();
  });
});

describe('reading column CSS', () => {
  it('lets the composer title, note box and note text fill the column in every reading width', () => {
    const css = [tokensCss, articleCss, formsCss].join('\n');

    // A line-length cap made the title underline, the note box and the note text stop short of
    // the column on desktop, which looked cut off on the right.
    expect(css).not.toContain('reading-max');
    expect(css).not.toMatch(/\d+ch\b/);
  });
});

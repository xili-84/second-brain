import type { ReactNode } from 'react';

import { SegmentedControl, type SegmentedOption } from '../../components/SegmentedControl';
import {
  isDefaultReadingSettings,
  useReadingSettings,
  type LineSpacing,
  type ReadingLook,
  type ReadingWidth,
  type TextSize,
} from './readingSettings';

const lookOptions: readonly SegmentedOption<ReadingLook>[] = [
  { label: 'Default', value: 'default' },
  { label: 'Classic', value: 'classic' },
];
const sizeOptions: readonly SegmentedOption<TextSize>[] = [
  { label: 'Small', value: 'small' },
  { label: 'Default', value: 'default' },
  { label: 'Large', value: 'large' },
  { ariaLabel: 'Extra large', label: 'XL', value: 'xlarge' },
];
const widthOptions: readonly SegmentedOption<ReadingWidth>[] = [
  { label: 'Narrow', value: 'narrow' },
  { label: 'Default', value: 'default' },
  { label: 'Wide', value: 'wide' },
];
const spacingOptions: readonly SegmentedOption<LineSpacing>[] = [
  { label: 'Compact', value: 'compact' },
  { label: 'Default', value: 'default' },
  { label: 'Relaxed', value: 'relaxed' },
];

function Group({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="reading__group">
      {/* Visual label; the fieldset legend carries the same name for assistive technology. */}
      <p aria-hidden="true" className="reading__label">
        {label}
      </p>
      {children}
    </div>
  );
}

/** Reading preferences for the account sheet. Applies immediately and is remembered on this device. */
export function ReadingSettings() {
  const { reset, settings, update } = useReadingSettings();
  const classic = settings.look === 'classic';

  return (
    <div className="reading">
      <p className="sheet__label">Reading</p>

      <Group label="Layout">
        <SegmentedControl
          legend="Layout"
          onChange={(look) => update({ look })}
          options={lookOptions}
          value={settings.look}
        />
      </Group>
      {classic && (
        <p className="sheet__hint">Classic keeps the sizes and column width of version 1.6.6.</p>
      )}

      <Group label="Text size">
        <SegmentedControl
          disabled={classic}
          legend="Text size"
          onChange={(textSize) => update({ textSize })}
          options={sizeOptions}
          value={settings.textSize}
        />
      </Group>

      <div className="reading__desktop-only">
        <Group label="Reading width">
          <SegmentedControl
            disabled={classic}
            legend="Reading width"
            onChange={(width) => update({ width })}
            options={widthOptions}
            value={settings.width}
          />
        </Group>
      </div>

      <Group label="Line spacing">
        <SegmentedControl
          disabled={classic}
          legend="Line spacing"
          onChange={(lineSpacing) => update({ lineSpacing })}
          options={spacingOptions}
          value={settings.lineSpacing}
        />
      </Group>

      <button
        className="btn btn--ghost reading__reset"
        disabled={isDefaultReadingSettings(settings)}
        onClick={reset}
        type="button"
      >
        Reset to defaults
      </button>
    </div>
  );
}

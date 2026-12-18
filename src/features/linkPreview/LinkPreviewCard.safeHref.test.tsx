import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { safeExternalHref } from '../capture/captureDraft';
import { LinkPreviewCard } from './LinkPreviewCard';

const fields = {
  link_description: null,
  link_favicon: null,
  link_image_path: null,
  link_preview_status: null,
  link_site_name: null,
  link_title: null,
};

function cardHrefs(sourceUrl: string, hasPreview: boolean) {
  const { container, unmount } = render(
    <LinkPreviewCard
      fields={fields}
      hasPreview={hasPreview}
      imageUrl={null}
      onImageError={() => {}}
      onRefresh={vi.fn()}
      refreshState="idle"
      sourceUrl={sourceUrl}
    />,
  );
  const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
  unmount();
  return hrefs;
}

describe('link card addresses', () => {
  it('accepts only http(s) addresses', () => {
    expect(safeExternalHref('https://example.com/a')).toBe('https://example.com/a');
    expect(safeExternalHref(' http://example.com ')).toBe('http://example.com');
    expect(safeExternalHref('javascript:alert(1)')).toBeUndefined();
    expect(safeExternalHref('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(safeExternalHref('JavaScript:alert(1)')).toBeUndefined();
    expect(safeExternalHref(null)).toBeUndefined();
  });

  it.each([true, false])('never links to a javascript: address (preview: %s)', (hasPreview) => {
    const hrefs = cardHrefs('javascript:alert(document.cookie)', hasPreview);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).toBeNull();
    }
  });

  it.each([true, false])('keeps a normal https link (preview: %s)', (hasPreview) => {
    expect(cardHrefs('https://example.com/story', hasPreview)).toEqual([
      'https://example.com/story',
    ]);
  });
});

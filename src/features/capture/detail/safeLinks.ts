import { safeExternalHref } from '../captureDraft';

const URL_PATTERN = /https?:\/\/[^\s<>()]+/giu;
const TRAILING_PUNCTUATION = /[.,!?;:]+$/u;

export type TextSegment = { href?: string; text: string };

/** Splits plain text into text runs and safe http(s) links; never linkifies other schemes. */
export function splitTextWithSafeLinks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start) });
    }

    const raw = match[0];
    const trimmed = raw.replace(TRAILING_PUNCTUATION, '');
    const trailing = raw.slice(trimmed.length);
    const href = safeExternalHref(trimmed);

    if (href) {
      segments.push({ href, text: trimmed });
    } else {
      segments.push({ text: trimmed });
    }

    if (trailing) {
      segments.push({ text: trailing });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments;
}

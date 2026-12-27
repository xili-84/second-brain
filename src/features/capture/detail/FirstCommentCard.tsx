import { Check, Copy } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { copyTextToClipboard } from '../clipboard';
import { splitTextWithSafeLinks } from './safeLinks';

type FirstCommentCardProps = {
  firstComment: string;
  onError?: (message: string | null) => void;
};

/**
 * Separated card for the optional first comment (for example, an article link + short text posted
 * as the first comment under a social post), with its own independent Copy button.
 */
export function FirstCommentCard({ firstComment, onError }: FirstCommentCardProps) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    setCopied(false);
  }, [firstComment]);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
      }
    };
  }, []);

  async function handleCopy() {
    onError?.(null);

    try {
      if (!(await copyTextToClipboard(firstComment))) {
        throw new Error('Clipboard access is unavailable.');
      }
      setCopied(true);
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
      }
      resetTimer.current = window.setTimeout(() => {
        setCopied(false);
        resetTimer.current = null;
      }, 2000);
    } catch {
      onError?.('The first comment could not be copied. Select the text and try again.');
    }
  }

  const segments = splitTextWithSafeLinks(firstComment);

  return (
    <section aria-labelledby="first-comment-heading" className="first-comment">
      <div className="first-comment__head">
        <h2 className="first-comment__label" id="first-comment-heading">
          First comment
        </h2>
        <button
          aria-label={copied ? 'First comment copied' : 'Copy first comment'}
          className={
            copied ? 'first-comment__copy first-comment__copy--copied' : 'first-comment__copy'
          }
          onClick={() => void handleCopy()}
          type="button"
        >
          {copied ? (
            <Check aria-hidden="true" className="icon" />
          ) : (
            <Copy aria-hidden="true" className="icon" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="first-comment__text">
        {segments.map((segment, index) =>
          segment.href ? (
            <a
              className="first-comment__link"
              href={segment.href}
              key={index}
              rel="noreferrer"
              target="_blank"
            >
              {segment.text}
            </a>
          ) : (
            <Fragment key={index}>{segment.text}</Fragment>
          ),
        )}
      </div>
    </section>
  );
}

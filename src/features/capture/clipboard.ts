/**
 * Copies plain text to the clipboard, falling back to the legacy execCommand path when an Android
 * WebView exposes navigator.clipboard but rejects writes.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Some Android WebViews expose the Clipboard API but reject writes. Fall through to the
      // synchronous command while the user-initiated copy action is still being handled.
    }
  }

  const copySource = document.createElement('textarea');
  copySource.value = text;
  copySource.readOnly = true;
  copySource.style.position = 'fixed';
  copySource.style.inset = '0 auto auto -9999px';
  copySource.style.opacity = '0';
  document.body.append(copySource);
  copySource.focus({ preventScroll: true });
  copySource.select();

  try {
    return document.execCommand?.('copy') === true;
  } catch {
    return false;
  } finally {
    copySource.remove();
  }
}

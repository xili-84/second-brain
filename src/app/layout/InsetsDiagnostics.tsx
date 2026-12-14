import { useEffect, useState } from 'react';

import { describeLayout, measureCssInsets } from './insetsDiagnostics';
import { insetsInfo, type NativeInsets } from './nativeInsets';

/** A small "Layout" readout under the app version, for diagnosing a status bar or keyboard gap from a screenshot. */
export function InsetsDiagnostics() {
  const [lines, setLines] = useState<[string, string] | null>(null);

  useEffect(() => {
    let active = true;
    let native: NativeInsets | null = null;

    function refresh() {
      if (active && native) {
        setLines(describeLayout(native, measureCssInsets()));
      }
    }

    void (async () => {
      try {
        native = await insetsInfo().getInfo();
        refresh();
      } catch {
        // No native plugin (an older app build): the readout simply stays hidden.
      }
    })();

    // The page's own insets change with the keyboard or a rotation.
    window.addEventListener('resize', refresh);
    return () => {
      active = false;
      window.removeEventListener('resize', refresh);
    };
  }, []);

  if (!lines) {
    return null;
  }

  return (
    <div className="sheet__diagnostics">
      <p className="sheet__hint">{lines[0]}</p>
      <p className="sheet__hint">{lines[1]}</p>
    </div>
  );
}

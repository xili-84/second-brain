package net.okdaily.brain;

import java.util.Locale;

/**
 * The system bar, display cutout and keyboard insets in device pixels, and what to do with them
 * when the window is drawn edge to edge: how far to pad the window at the bottom for the keyboard
 * and which CSS pixel values the web page gets. Plain Java so it is unit tested without Android.
 * It mirrors what Capacitor's SystemBars plugin does for a WebView that receives the real insets
 * (the layout Android 15+ always uses), including its integer CSS pixels and its rule that the
 * bottom inset is 0 while the keyboard is up.
 */
final class SafeArea {
    final int top;
    final int right;
    final int bottom;
    final int left;
    final boolean keyboardVisible;
    final int imeBottom;

    SafeArea(int left, int top, int right, int bottom, boolean keyboardVisible, int imeBottom) {
        this.left = left;
        this.top = top;
        this.right = right;
        this.bottom = bottom;
        this.keyboardVisible = keyboardVisible;
        this.imeBottom = imeBottom;
    }

    /** Padding under the web view: just the keyboard (and the navigation bar with it) when it is up. */
    int windowPaddingBottom() {
        return keyboardVisible ? imeBottom : 0;
    }

    /** The bottom inset the page should respect: the keyboard replaces the navigation bar. */
    int pageBottom() {
        return keyboardVisible ? 0 : bottom;
    }

    static int toCssPx(int pixels, float density) {
        return (int) (pixels / density);
    }

    /** JavaScript that sets the same custom properties Capacitor's SystemBars plugin sets. */
    String script(float density) {
        return String.format(
                Locale.US,
                "try {"
                        + "var s = document.documentElement.style;"
                        + "s.setProperty('--safe-area-inset-top', '%dpx');"
                        + "s.setProperty('--safe-area-inset-right', '%dpx');"
                        + "s.setProperty('--safe-area-inset-bottom', '%dpx');"
                        + "s.setProperty('--safe-area-inset-left', '%dpx');"
                        + "} catch (e) { console.error('Error injecting safe area CSS:', e); }",
                toCssPx(top, density),
                toCssPx(right, density),
                toCssPx(pageBottom(), density),
                toCssPx(left, density));
    }
}

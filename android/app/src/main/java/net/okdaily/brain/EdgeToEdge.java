package net.okdaily.brain;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.WebViewListener;

/**
 * Makes Android 7–14 lay the app out exactly like Android 15+, where the web view is always drawn
 * behind the system bars and gets the real insets in CSS.
 *
 * <p>Capacitor's SystemBars plugin only does that for a WebView 140 or newer. For an older WebView
 * (phones without Google Play services, like Huawei, keep an old one) it pads the whole window by
 * the status bar itself <em>and</em> then tells the page the bars are 0. On Android 9–10 that "0"
 * does not hold for a display cutout, because androidx cannot override the platform cutout before
 * Android 11, so the page was told the notch height as well: the window already started below the
 * status bar and the header padded itself down by the notch height again, leaving an empty strip
 * above every screen header. So below Android 15 this takes the insets listener over from the
 * plugin and always does the edge-to-edge version: no window padding for the bars, the real insets
 * in CSS, and the keyboard as bottom padding. Android 15+ keeps the plugin's own handling.
 */
final class EdgeToEdge {
    private static final int FIRST_ANDROID_WITHOUT_OPT_OUT = Build.VERSION_CODES.VANILLA_ICE_CREAM;

    private static boolean installed = false;
    private static SafeArea last = null;

    private EdgeToEdge() {}

    static boolean needed() {
        return Build.VERSION.SDK_INT < FIRST_ANDROID_WITHOUT_OPT_OUT;
    }

    /** True when the window is drawn behind the system bars: always on Android 15+, here below it. */
    static boolean isActive() {
        return !needed() || installed;
    }

    @SuppressWarnings("deprecation")
    static void install(Window window, Bridge bridge) {
        if (!needed()) {
            return; // Android 15+ is untouched.
        }

        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            // Draw into the notch area like Android 15+ does (what androidx enableEdgeToEdge sets).
            WindowManager.LayoutParams attributes = window.getAttributes();
            attributes.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(attributes);
        }

        View decor = window.getDecorView();
        // Replaces the plugin's listener, which is set while the bridge loads (before this runs).
        ViewCompat.setOnApplyWindowInsetsListener(
                decor,
                (view, insets) -> {
                    Insets bars =
                            insets.getInsets(
                                    WindowInsetsCompat.Type.systemBars()
                                            | WindowInsetsCompat.Type.displayCutout());
                    Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
                    SafeArea area =
                            new SafeArea(
                                    bars.left,
                                    bars.top,
                                    bars.right,
                                    bars.bottom,
                                    insets.isVisible(WindowInsetsCompat.Type.ime()),
                                    ime.bottom);
                    view.setPadding(0, 0, 0, area.windowPaddingBottom());
                    last = area;
                    inject(bridge, area);
                    return new WindowInsetsCompat.Builder(insets)
                            .setInsets(
                                    WindowInsetsCompat.Type.systemBars()
                                            | WindowInsetsCompat.Type.displayCutout(),
                                    Insets.NONE)
                            .build();
                });

        // A page that (re)loads starts without the custom properties; give it the last values.
        bridge.addWebViewListener(
                new WebViewListener() {
                    @Override
                    public void onPageCommitVisible(WebView view, String url) {
                        inject(bridge, last);
                    }

                    @Override
                    public void onPageLoaded(WebView view) {
                        inject(bridge, last);
                    }
                });

        installed = true;
        ViewCompat.requestApplyInsets(decor);
    }

    private static void inject(Bridge bridge, SafeArea area) {
        if (area == null || bridge == null || bridge.getWebView() == null) {
            return;
        }
        float density = bridge.getActivity().getResources().getDisplayMetrics().density;
        String script = area.script(density);
        bridge.executeOnMainThread(
                () -> {
                    if (bridge.getWebView() != null) {
                        bridge.getWebView().evaluateJavascript(script, null);
                    }
                });
    }
}

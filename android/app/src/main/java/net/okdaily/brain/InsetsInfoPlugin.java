package net.okdaily.brain;

import android.os.Build;
import android.view.View;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Read-only numbers for the "Layout" line in the account sheet, so a layout bug can be diagnosed from a screenshot. */
@CapacitorPlugin(name = "InsetsInfo")
public final class InsetsInfoPlugin extends Plugin {
    @PluginMethod
    public void getInfo(PluginCall call) {
        getBridge()
                .executeOnMainThread(
                        () -> {
                            JSObject info = new JSObject();
                            View decor = getActivity().getWindow().getDecorView();
                            WindowInsetsCompat root = ViewCompat.getRootWindowInsets(decor);
                            Insets status = Insets.NONE;
                            Insets cutout = Insets.NONE;
                            Insets nav = Insets.NONE;
                            boolean keyboard = false;
                            if (root != null) {
                                status = root.getInsets(WindowInsetsCompat.Type.statusBars());
                                nav = root.getInsets(WindowInsetsCompat.Type.navigationBars());
                                cutout = root.getInsets(WindowInsetsCompat.Type.displayCutout());
                                keyboard = root.isVisible(WindowInsetsCompat.Type.ime());
                            }
                            info.put("sdk", Build.VERSION.SDK_INT);
                            info.put("edgeToEdge", EdgeToEdge.isActive());
                            info.put("statusBarPx", status.top);
                            info.put("cutoutTopPx", cutout.top);
                            info.put("navigationBarPx", nav.bottom);
                            info.put("keyboard", keyboard);
                            info.put("windowPaddingTopPx", decor.getPaddingTop());
                            info.put("windowPaddingBottomPx", decor.getPaddingBottom());
                            info.put("density", getActivity().getResources().getDisplayMetrics().density);
                            info.put("webView", webViewVersion());
                            call.resolve(info);
                        });
    }

    private String webViewVersion() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return "?";
        }
        try {
            android.content.pm.PackageInfo info = WebView.getCurrentWebViewPackage();
            return info == null || info.versionName == null ? "?" : info.versionName;
        } catch (RuntimeException e) {
            return "?";
        }
    }
}

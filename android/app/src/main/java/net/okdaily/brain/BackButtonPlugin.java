package net.okdaily.brain;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Routes Android's hardware/gesture Back press to the web app instead of exiting immediately.
 *
 * Uses AndroidX OnBackPressedDispatcher so the same callback handles both legacy Back buttons
 * (Android 10 / API 29) and gesture / predictive-back dispatch (Android 13–16 / API 33–36).
 * When the web app is at its root Inbox screen with nothing open, it calls exitApp().
 */
@CapacitorPlugin(name = "BackButton")
public class BackButtonPlugin extends Plugin {

    private static final String EVENT_BACK_BUTTON = "backButton";
    private OnBackPressedCallback backCallback;

    @Override
    public void load() {
        AppCompatActivity activity = getActivity();
        if (activity == null) {
            return;
        }

        backCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (hasListeners(EVENT_BACK_BUTTON)) {
                    notifyListeners(EVENT_BACK_BUTTON, new JSObject());
                } else {
                    // Web app has not attached its listener yet (e.g. during cold launch).
                    finishActivity();
                }
            }
        };

        activity.getOnBackPressedDispatcher().addCallback(activity, backCallback);
    }

    @Override
    protected void handleOnDestroy() {
        if (backCallback != null) {
            backCallback.remove();
            backCallback = null;
        }
        super.handleOnDestroy();
    }

    /** Exits the activity cleanly when the user presses Back on the root screen. */
    @PluginMethod
    public void exitApp(PluginCall call) {
        call.resolve();
        finishActivity();
    }

    private void finishActivity() {
        AppCompatActivity activity = getActivity();
        if (activity == null) {
            return;
        }
        activity.runOnUiThread(() -> {
            if (!activity.isFinishing()) {
                activity.finish();
            }
        });
    }
}

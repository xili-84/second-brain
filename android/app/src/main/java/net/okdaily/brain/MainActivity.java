package net.okdaily.brain;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(BackButtonPlugin.class);
        registerPlugin(FileSaverPlugin.class);
        registerPlugin(ImageSaverPlugin.class);
        registerPlugin(InsetsInfoPlugin.class);
        registerPlugin(ShareReceiverPlugin.class);
        super.onCreate(savedInstanceState);
        // After the bridge (and Capacitor's SystemBars plugin) loaded, so it can take over its
        // insets listener on Android 7–14. A no-op on Android 15+.
        EdgeToEdge.install(getWindow(), getBridge());
    }
}

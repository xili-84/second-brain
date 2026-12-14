package net.okdaily.brain;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SafeAreaTest {
    /** A 2.625x phone (Pixel-like): 24dp status bar, 48dp gesture/navigation area. */
    private static final float DENSITY = 2.625f;

    @Test
    public void givesThePageTheRealBarHeightsAndNothingElseDoes() {
        // 63px status bar (24dp) and 126px navigation bar (48dp), keyboard closed.
        SafeArea area = new SafeArea(0, 63, 0, 126, false, 0);

        assertEquals(0, area.windowPaddingBottom());
        String script = area.script(DENSITY);
        assertTrue(script, script.contains("'--safe-area-inset-top', '24px'"));
        assertTrue(script, script.contains("'--safe-area-inset-bottom', '48px'"));
        assertTrue(script, script.contains("'--safe-area-inset-left', '0px'"));
        assertTrue(script, script.contains("'--safe-area-inset-right', '0px'"));
    }

    /** The bug: the window was padded for the status bar and the page padded for it again. */
    @Test
    public void neverPadsTheWindowAtTheTop() {
        SafeArea area = new SafeArea(0, 74, 0, 0, false, 0);

        assertEquals("the page, not the window, owns the top inset", 0, area.windowPaddingBottom());
        assertTrue(area.script(DENSITY).contains("'--safe-area-inset-top', '28px'"));
    }

    @Test
    public void theKeyboardReplacesTheNavigationBarInsteadOfAddingToIt() {
        // Keyboard 700px tall, reported together with the 126px navigation bar below it.
        SafeArea area = new SafeArea(0, 63, 0, 126, true, 826);

        assertEquals(826, area.windowPaddingBottom());
        assertEquals(0, area.pageBottom());
        assertTrue(area.script(DENSITY).contains("'--safe-area-inset-bottom', '0px'"));
        assertTrue(area.script(DENSITY).contains("'--safe-area-inset-top', '24px'"));
    }

    @Test
    public void landscapeCutoutsReachTheSides() {
        SafeArea area = new SafeArea(126, 0, 63, 0, false, 0);
        String script = area.script(DENSITY);

        assertTrue(script, script.contains("'--safe-area-inset-left', '48px'"));
        assertTrue(script, script.contains("'--safe-area-inset-right', '24px'"));
    }

    @Test
    public void usesWholeCssPixelsLikeTheCapacitorPlugin() {
        assertEquals(24, SafeArea.toCssPx(63, DENSITY));
        assertEquals(24, SafeArea.toCssPx(65, DENSITY));
        assertEquals(0, SafeArea.toCssPx(0, DENSITY));
    }
}

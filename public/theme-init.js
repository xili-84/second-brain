/*
 * Applies the saved appearance (System / Light / Dark) before the first paint, so a forced theme
 * never flashes the other one. Loaded as a classic, render-blocking script from the same origin,
 * which the Content-Security-Policy (script-src 'self') allows; no inline script is needed.
 * Keep the key and colours in sync with src/app/theme.ts.
 */
(function () {
  var theme = null;
  try {
    theme = window.localStorage.getItem('second-brain.theme');
  } catch (error) {
    theme = null;
  }
  var root = document.documentElement;
  applyReading(root);
  if (theme !== 'light' && theme !== 'dark') {
    return;
  }
  root.setAttribute('data-theme', theme);
  var colour = theme === 'dark' ? '#0f0f10' : '#ffffff';
  var metas = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < metas.length; i += 1) {
    metas[i].setAttribute('content', colour);
  }
  var scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) {
    scheme.setAttribute('content', theme);
  }
})();

/*
 * Reading settings (Account > Reading): text size, reading width, line spacing and the Classic
 * look. Same key and values as src/app/reading/readingSettings.ts. A default choice sets no
 * attribute, so the default look is unchanged.
 */
function applyReading(root) {
  var saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem('second-brain.reading') || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') {
    return;
  }
  var choices = [
    ['data-text-size', 'textSize', ['small', 'large', 'xlarge']],
    ['data-reading-width', 'width', ['narrow', 'wide']],
    ['data-line-spacing', 'lineSpacing', ['compact', 'relaxed']],
    ['data-reading-look', 'look', ['classic']],
  ];
  for (var i = 0; i < choices.length; i += 1) {
    var value = saved[choices[i][1]];
    if (choices[i][2].indexOf(value) !== -1) {
      root.setAttribute(choices[i][0], value);
    }
  }
}

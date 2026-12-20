/* Site colours. Loaded in <head> of every page.
   1) Applies the last saved colours from localStorage at once (no flash of the default colours).
   2) Fetches the current colours from Firestore (site/theme, plain REST call, no Firebase SDK needed) and applies + caches them.
   Colours are edited in admin.html -> Colours. Defaults here must match :root in css/style.css. */
(function () {
  var DEFS = [ // [variable, label, group, default colour, hint]
    ['bg', 'Page background', 'Page', '#ffe600', 'The big background behind everything'],
    ['ink', 'Text colour', 'Page', '#000000', 'Main text on the page'],
    ['card', 'Cards, boxes, inputs', 'Page', '#ffffff', 'Cards, admin boxes, input fields, popups'],
    ['line', 'Borders and shadows', 'Page', '#000000', 'Every thick outline and hard shadow'],
    ['hot', 'Header bar', 'Header and logo', '#ff00aa', 'Top bar, ribbons and the Popular tag'],
    ['logo', 'Logo text', 'Header and logo', '#ffffff', 'Site name in the header'],
    ['footer', 'Footer background', 'Footer', '#00e5ff', 'Bottom bar of every page'],
    ['footer-ink', 'Footer text', 'Footer', '#000000', 'Text and links in the footer'],
    ['link', 'Links', 'Links', '#0000ee', 'Normal links and the left menu'],
    ['link-visited', 'Visited links', 'Links', '#551a8b', 'Links already opened'],
    ['focus', 'Keyboard focus ring', 'Links', '#0000ff', 'Outline shown when using the Tab key'],
    ['lime', 'Main button', 'Buttons and labels', '#00ff66', 'Save, Add and other main buttons'],
    ['dark', 'Selected items and label bars', 'Buttons and labels', '#000000', 'Selected tab, current page, title labels'],
    ['on-dark', 'Text on selected items', 'Buttons and labels', '#ffe600', 'Text written on the colour above'],
    ['c1', 'Card colour 1', 'Gallery cards', '#00e5ff', 'Strip under the image, 1st of every 3 cards'],
    ['c2', 'Card colour 2', 'Gallery cards', '#ff9de6', '2nd of every 3 cards, empty image box'],
    ['c3', 'Card colour 3', 'Gallery cards', '#b6ff00', '3rd of every 3 cards'],
    ['danger', 'Delete button', 'Messages', '#ff3b3b', 'Delete and other danger buttons'],
    ['ok', 'Success text', 'Messages', '#004d00', 'Saved messages, DMCA badge'],
    ['bad', 'Error text', 'Messages', '#a00000', 'Error messages']
  ];
  var KEY = 'pa-theme-v1', root = document.documentElement, HEX = /^#[0-9a-f]{6}$/i, known = {};
  DEFS.forEach(function (d) { known[d[0]] = d[3]; });

  function clean(t) { // only known names with a #rrggbb value get through
    var o = {};
    if (t && typeof t === 'object') for (var k in known) if (typeof t[k] === 'string' && HEX.test(t[k])) o[k] = t[k].toLowerCase();
    return o;
  }
  function apply(t) { // set the given colours, clear the rest back to the stylesheet defaults
    t = clean(t);
    for (var k in known) { if (t[k]) root.style.setProperty('--' + k, t[k]); else root.style.removeProperty('--' + k); }
    return t;
  }
  function cache(t) {
    try { if (Object.keys(t).length) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); } catch (e) {}
  }
  // Emergency exit: open any page with ?theme=default to see the default colours (e.g. admin.html?theme=default after saving unreadable colours).
  var safe = /[?&]theme=default(&|$)/.test(location.search);
  try { if (safe) localStorage.removeItem(KEY); else apply(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) {}
  window.PA_THEME = { DEFS: DEFS, apply: apply, cache: cache, clean: clean, safe: safe };

  function fresh() {
    var c = window.FIREBASE_CONFIG;
    if (safe || !c || !c.projectId || !c.apiKey || !window.fetch) return;
    fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(c.projectId) + '/databases/(default)/documents/site/theme?key=' + encodeURIComponent(c.apiKey))
      .then(function (r) { return r.status === 404 ? { fields: {} } : r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        var f = d.fields || {}, t = {};
        for (var k in known) if (f[k] && f[k].stringValue) t[k] = f[k].stringValue;
        cache(apply(t));
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fresh); else fresh();
})();

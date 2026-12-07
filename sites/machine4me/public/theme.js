// Theme: system (default), light or dark. Same mechanism as the 3dprint4.me storefront: a data-theme
// attribute on <html> overrides the system preference, and the choice is kept in localStorage.
// Loaded synchronously from <head> so the saved theme applies before first paint (no inline script:
// the CSP allows script-src 'self' only).
(function () {
  var KEY = "m4-theme";
  var MODES = ["system", "light", "dark"];
  var root = document.documentElement;

  function read() {
    try { var v = localStorage.getItem(KEY); return MODES.indexOf(v) >= 0 ? v : "system"; } catch (e) { return "system"; }
  }
  function apply(mode) {
    if (mode === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", mode);
    var button = document.getElementById("theme-toggle");
    if (button) {
      var label = mode.charAt(0).toUpperCase() + mode.slice(1);
      button.textContent = "Theme: " + label;
      button.setAttribute("aria-label", "Theme: " + mode + ". Activate to change.");
    }
  }

  var mode = read();
  apply(mode);
  document.addEventListener("DOMContentLoaded", function () {
    apply(mode);
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    button.addEventListener("click", function () {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      try { localStorage.setItem(KEY, mode); } catch (e) { /* keep the choice for this visit */ }
      apply(mode);
    });
  });
})();

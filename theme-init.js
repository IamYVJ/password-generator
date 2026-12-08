// Runs in <head> before first paint so a saved theme is applied
// immediately instead of flashing the system theme first.
(function () {
  "use strict";

  try {
    var theme = localStorage.getItem("password-generator-theme");
    if (theme === "light" || theme === "dark") {
      document.documentElement.setAttribute("data-theme", theme);
    }
  } catch (error) {
    // Storage unavailable: fall back to the system theme via CSS.
  }
})();

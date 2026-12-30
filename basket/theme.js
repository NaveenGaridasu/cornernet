// Sets the theme before the first paint so the page never flashes the other one. Light is
// CornerNet's default; a visitor's own choice (the header's Light / Dark button) is kept in
// this browser only.
(function () {
  var theme = "light";
  try { var saved = localStorage.getItem("cornernet.theme"); if (saved === "light" || saved === "dark") theme = saved; } catch (e) { /* private mode: keep the default */ }
  document.documentElement.setAttribute("data-theme", theme);
})();

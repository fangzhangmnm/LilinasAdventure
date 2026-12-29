// Runs before the bundle: if anything breaks, say so on the page (tablets have no console). In both languages: nothing
// has been chosen yet. created 2026-12-25 by Claude Code
(function () {
  function show(text) {
    if (/ResizeObserver loop/.test(text)) return;
    var bar = document.getElementById("fatal");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fatal";
      bar.addEventListener("click", function () { bar.remove(); });
      document.body.appendChild(bar);
    }
    bar.textContent = "出错了 / Error: " + text + "（点一下关掉 / press to close）";
  }
  window.__fatal = show;
  window.addEventListener("error", function (e) { show(e.message || "something did not load"); });
  window.addEventListener("unhandledrejection", function (e) { show(String((e.reason && e.reason.message) || e.reason)); });
})();

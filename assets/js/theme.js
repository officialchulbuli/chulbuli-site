/* ==========================================================================
   CHULBULI — LIGHT / DARK THEME
   Loaded on every page (index/about load it directly; other pages get it
   from products.js). Remembers the choice; otherwise follows the phone.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__chulbuliTheme) return;
  window.__chulbuliTheme = true;

  var KEY = "chulbuli-theme";
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function stored() {
    try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; }
    catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function preferred() { return stored() || (media && media.matches ? "dark" : "light"); }

  function apply(t) {
    root.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#1A120B" : "#F5F0E8");
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      btns[i].setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
  }

  apply(preferred());

  // photo zoom for product pages
  if (!window.__chulbuliZoom) { var z = document.createElement("script"); z.src = "assets/js/zoom.js"; document.head.appendChild(z); }

  var ICON =
    '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z"/></svg>' +
    '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';

  function toggle(e) {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    save(next);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) { apply(next); return; }

    // Ink spreads out from the button, like dye taking on cloth.
    var r = e.currentTarget.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-vt");
    var vt = document.startViewTransition(function () { apply(next); });
    vt.ready.then(function () {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + end + "px at " + x + "px " + y + "px)"] },
        { duration: 700, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
    vt.finished.then(function () { root.classList.remove("theme-vt"); }, function () { root.classList.remove("theme-vt"); });
  }

  function mount() {
    var slot = document.querySelector(".masthead__right");
    if (slot && !slot.querySelector("[data-theme-toggle]")) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "theme-btn";
      b.setAttribute("data-theme-toggle", "");
      b.innerHTML = ICON;
      b.addEventListener("click", toggle);
      slot.insertBefore(b, slot.firstChild);
    }
    apply(root.getAttribute("data-theme") || preferred());
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  if (media) {
    var onChange = function () { if (!stored()) apply(preferred()); };
    if (media.addEventListener) media.addEventListener("change", onChange);
    else if (media.addListener) media.addListener(onChange);
  }
})();

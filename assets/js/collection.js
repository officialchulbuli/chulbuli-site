/* ==========================================================================
   CHULBULI — COLLECTION PAGE
   32 pieces a page, small images loaded only as they scroll into view.
   Filters live in the address bar (e.g. collection.html?category=co-ord&page=2)
   so links from the homepage and footer, and the back button, all work.
   ========================================================================== */
(function () {
  "use strict";
  var PER_PAGE = 32;
  var doc = document;
  var P = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
  var CATS = (typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES)) ? CATEGORIES : [];
  var IMG = "assets/img/";
  var $ = function (s) { return doc.querySelector(s); };

  var grid = $("[data-cl-grid]"), catsEl = $("[data-cl-cats]"), pager = $("[data-cl-pager]");
  var countEl = $("[data-cl-count]"), titleEl = $("[data-cl-title]"), empty = $("[data-cl-empty]");
  var occSel = $("[data-cl-occasion]"), colSel = $("[data-cl-colour]"), sortSel = $("[data-cl-sort]"), stockChk = $("[data-cl-instock]");
  if (!grid) return;

  var OCC = { everyday: "Everyday", work: "Work", festive: "Festive" };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function money(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function src(n, sm) { return IMG + n + (sm ? "-sm" : "") + ".webp"; }

  /* state <-> URL */
  function read() {
    var q = new URLSearchParams(location.search);
    return {
      category: q.get("category") || "",
      occasion: q.get("occasion") || "",
      colour: q.get("colour") || "",
      sort: q.get("sort") || "new",
      instock: q.get("instock") === "1",
      page: Math.max(1, parseInt(q.get("page"), 10) || 1)
    };
  }
  var S = read();
  function write(push) {
    var q = new URLSearchParams();
    if (S.category) q.set("category", S.category);
    if (S.occasion) q.set("occasion", S.occasion);
    if (S.colour) q.set("colour", S.colour);
    if (S.sort !== "new") q.set("sort", S.sort);
    if (S.instock) q.set("instock", "1");
    if (S.page > 1) q.set("page", S.page);
    var url = location.pathname + (q.toString() ? "?" + q : "");
    history[push ? "pushState" : "replaceState"](null, "", url);
  }

  /* filtering */
  function list(ignore) {
    var out = P.filter(function (p) {
      if (ignore !== "category" && S.category && p.category !== S.category) return false;
      if (ignore !== "occasion" && S.occasion && p.occasion !== S.occasion) return false;
      if (ignore !== "colour" && S.colour && p.colour !== S.colour) return false;
      if (S.instock && p.soldOut) return false;
      return true;
    });
    if (ignore) return out;
    if (S.sort === "low") out = out.slice().sort(function (a, b) { return a.price - b.price; });
    else if (S.sort === "high") out = out.slice().sort(function (a, b) { return b.price - a.price; });
    // sold-out pieces sink below available ones, newest order kept otherwise
    return out.filter(function (p) { return !p.soldOut; }).concat(out.filter(function (p) { return p.soldOut; }));
  }

  function controls() {
    var base = list("category");
    var catHtml = '<button class="cl-cat" role="tab" type="button" data-cat="" aria-selected="' + (!S.category) + '">All <span>' + base.length + '</span></button>';
    CATS.forEach(function (c) {
      var n = base.filter(function (p) { return p.category === c.id; }).length;
      if (!n && S.category !== c.id) return;
      catHtml += '<button class="cl-cat" role="tab" type="button" data-cat="' + c.id + '" aria-selected="' + (S.category === c.id) + '">' + esc(c.label) + ' <span>' + n + '</span></button>';
    });
    catsEl.innerHTML = catHtml;
    var sel = catsEl.querySelector('[aria-selected="true"]');
    if (sel && sel.scrollIntoView && catsEl.scrollWidth > catsEl.clientWidth) {
      catsEl.scrollLeft = sel.offsetLeft - 16;
    }

    var o = list("occasion"), oc = {};
    o.forEach(function (p) { oc[p.occasion] = (oc[p.occasion] || 0) + 1; });
    occSel.innerHTML = '<option value="">All</option>' + Object.keys(OCC).filter(function (k) { return oc[k] || S.occasion === k; })
      .map(function (k) { return '<option value="' + k + '"' + (S.occasion === k ? " selected" : "") + '>' + OCC[k] + ' (' + (oc[k] || 0) + ')</option>'; }).join("");

    var c = list("colour"), cc = {};
    c.forEach(function (p) { cc[p.colour] = (cc[p.colour] || 0) + 1; });
    colSel.innerHTML = '<option value="">All</option>' + Object.keys(cc).concat(S.colour && !cc[S.colour] ? [S.colour] : []).sort()
      .map(function (k) { return '<option value="' + k + '"' + (S.colour === k ? " selected" : "") + '>' + cap(k) + ' (' + (cc[k] || 0) + ')</option>'; }).join("");

    sortSel.value = S.sort;
    stockChk.checked = S.instock;
    occSel.parentNode.classList.toggle("is-set", !!S.occasion);
    colSel.parentNode.classList.toggle("is-set", !!S.colour);
  }

  function card(p, i) {
    var a = p.images[0], b = p.images[1];
    var eager = i < 4;
    var sizes = "(min-width:1180px) 24vw, (min-width:720px) 32vw, 50vw";
    return '<li class="cl-item" style="--i:' + (i % 8) + '"><a class="cl-card" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
      '<span class="cl-media">' +
        '<img class="cl-a" src="' + src(a, true) + '" srcset="' + src(a, true) + ' 600w, ' + src(a) + ' 1200w" sizes="' + sizes + '" width="600" height="900" alt="' + esc(p.name) + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">' +
        (b ? '<img class="cl-b" data-src="' + src(b, true) + '" width="600" height="900" alt="" aria-hidden="true" decoding="async">' : '') +
        (p.soldOut ? '<span class="cl-tag">Out of stock</span>' : '') +
      '</span>' +
      '<span class="cl-name">' + esc(p.name) + '</span>' +
      '<span class="cl-price">' + money(p.price) + '</span>' +
      (p.soldOut ? '<span class="cl-note">One size may be left. Ask us on WhatsApp.</span>' : '') +
    '</a></li>';
  }

  function pageLinks(page, pages) {
    if (pages <= 1) return "";
    var nums = [];
    for (var n = 1; n <= pages; n++) {
      if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n);
      else if (nums[nums.length - 1] !== "…") nums.push("…");
    }
    var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
    return '<button class="cl-pg cl-pg--prev" type="button" data-page="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ' aria-label="Previous page">' + arrow + '</button>' +
      nums.map(function (n) {
        return n === "…" ? '<span class="cl-pg-gap">…</span>' :
          '<button class="cl-pg" type="button" data-page="' + n + '"' + (n === page ? ' aria-current="page"' : '') + ' aria-label="Page ' + n + '">' + n + '</button>';
      }).join("") +
      '<button class="cl-pg cl-pg--next" type="button" data-page="' + (page + 1) + '"' + (page === pages ? " disabled" : "") + ' aria-label="Next page">' + arrow + '</button>';
  }

  var hoverReady = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function render(scroll) {
    var items = list();
    var pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
    if (S.page > pages) S.page = pages;
    var start = (S.page - 1) * PER_PAGE, slice = items.slice(start, start + PER_PAGE);

    controls();
    var cat = CATS.filter(function (c) { return c.id === S.category; })[0];
    titleEl.textContent = cat ? cat.label : "Collection";
    doc.title = (cat ? cat.label : "Collection") + " — Chulbuli";
    countEl.textContent = items.length
      ? (pages > 1 ? "Showing " + (start + 1) + "–" + (start + slice.length) + " of " + items.length + " pieces" : items.length + (items.length === 1 ? " piece" : " pieces"))
      : "";
    grid.innerHTML = slice.map(card).join("");
    empty.hidden = items.length > 0;
    pager.innerHTML = pageLinks(S.page, pages);

    // second photo loads only when someone hovers the card (computer only)
    if (hoverReady) grid.querySelectorAll(".cl-card").forEach(function (c) {
      c.addEventListener("pointerenter", function () {
        var b = c.querySelector(".cl-b[data-src]"); if (b) { b.src = b.getAttribute("data-src"); b.removeAttribute("data-src"); }
      }, { once: true });
    });

    if (scroll) {
      var top = $(".cl-bar").getBoundingClientRect().top + window.scrollY - (doc.querySelector(".masthead").offsetHeight || 0);
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: "instant" in doc.documentElement.style ? "instant" : "auto" });
    }
  }

  function set(changes, push) {
    for (var k in changes) S[k] = changes[k];
    if (!("page" in changes)) S.page = 1;
    write(push);
    render(true);
  }

  catsEl.addEventListener("click", function (e) { var b = e.target.closest("[data-cat]"); if (b) set({ category: b.getAttribute("data-cat") }, true); });
  occSel.addEventListener("change", function () { set({ occasion: occSel.value }, true); });
  colSel.addEventListener("change", function () { set({ colour: colSel.value }, true); });
  sortSel.addEventListener("change", function () { set({ sort: sortSel.value }, false); });
  stockChk.addEventListener("change", function () { set({ instock: stockChk.checked }, true); });
  pager.addEventListener("click", function (e) { var b = e.target.closest("[data-page]"); if (b && !b.disabled) set({ page: +b.getAttribute("data-page") }, true); });
  var reset = $("[data-cl-reset]");
  if (reset) reset.addEventListener("click", function () { set({ category: "", occasion: "", colour: "", instock: false }, true); });
  window.addEventListener("popstate", function () { S = read(); render(true); });

  // shadow under the filter bar once it sticks
  var bar = $("[data-cl-bar]");
  if (bar && "IntersectionObserver" in window) {
    var sentinel = doc.createElement("div"); sentinel.style.height = "1px"; bar.parentNode.insertBefore(sentinel, bar);
    new IntersectionObserver(function (es) { bar.classList.toggle("is-stuck", !es[0].isIntersecting); }, { rootMargin: "-90px 0px 0px 0px" }).observe(sentinel);
  }

  render(false);
})();

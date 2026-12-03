/* ==========================================================================
   CHULBULI — HOME (v2)
   Reads PRODUCTS / CATEGORIES from products.js, so new stock shows up here
   on its own. Newest products are the first ones in products.js.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var P = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
  var CATS = (typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES)) ? CATEGORIES : [];
  var BY = {}; P.forEach(function (p) { BY[p.id] = p; });
  var IMG = "assets/img/";
  var SINGULAR = { "anarkali": "Anarkali", "kurta-set": "Kurta set", "kurta": "Kurta", "short-kurti": "Short kurti", "co-ord": "Co-ord set", "dress": "Dress" };

  function src(name, small) { return IMG + name + (small ? "-sm" : "") + ".webp"; }
  function srcset(name) { return src(name, true) + " 600w, " + src(name) + " 900w"; }
  function money(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function link(p) { return "product.html?id=" + encodeURIComponent(p.id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pageTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function onView(el, cb, threshold) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { cb(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); cb(); } }, { threshold: threshold || .2 });
    io.observe(el);
  }

  var vw = window.innerWidth, vh = window.innerHeight;
  var head = $(".masthead");

  $$("[data-count]").forEach(function (el) { el.textContent = P.length; });

  /* ---------------------------------------------------------------- hero */

  var hero = $("[data-hero]");
  var H = null;
  if (hero) {
    H = {
      win: $("[data-window]", hero), frame: $("[data-frame]", hero), copy: $("[data-hero-copy]", hero),
      shade: $("[data-shade]", hero), asides: $$("[data-aside]", hero), caption: $("[data-caption]", hero),
      cue: $("[data-cue]", hero), media: $$(".h-media", hero), slides: $$("[data-slide]", hero),
      dots: $$("[data-goto]", hero), top: 0, height: 0, p: -1
    };
    hero.classList.add(reduce ? "is-static" : "is-armed");
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("is-loaded"); }); });

    var playIn = function (slide, on) {
      var v = $("video", slide); if (!v) return;
      v.muted = true;
      if (on) { try { v.currentTime = 0; } catch (e) {} var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else v.pause();
    };

    var cur = 0, timer = null, DUR = 10000;
    var showSlide = function (n) {
      cur = n;
      H.slides.forEach(function (s, i) { s.classList.toggle("is-active", i === n); playIn(s, i === n); });
      H.dots.forEach(function (d, i) { d.classList.remove("is-active"); d.setAttribute("aria-selected", i === n ? "true" : "false"); });
      var d = H.dots[n]; if (d) { void d.offsetWidth; d.classList.add("is-active"); }
      clearTimeout(timer);
      if (!reduce && H.slides.length > 1) timer = setTimeout(function () { showSlide((cur + 1) % H.slides.length); }, DUR);
    };
    H.dots.forEach(function (d, i) { d.style.setProperty("--dur", DUR + "ms"); d.addEventListener("click", function () { showSlide(i); }); });
    showSlide(0);
  }

  function archAt(e) {
    var narrow = vw < 900;
    var w0 = Math.max(vw, vh / 0.78) * 1.06, h0 = w0 * 1.4;
    var h1 = narrow ? vh * 0.6 : vh * 0.78, w1 = h1 / 1.4;
    if (w1 > vw * 0.8) { w1 = vw * 0.8; h1 = w1 * 1.4; }
    var b1 = vh * (narrow ? 0.93 : 0.95);
    var w = lerp(w0, w1, e), h = lerp(h0, h1, e), b = lerp(vh, b1, e);
    return { w: w, h: h, x: (vw - w) / 2, y: b - h, w1: w1, h1: h1, b1: b1 };
  }

  function renderHero(sy) {
    if (!H || reduce) return;
    var span = Math.max(1, H.height - vh * 1.2);
    var p = clamp((sy - H.top) / span, 0, 1);
    if (Math.abs(p - H.p) < 0.0005) return;
    H.p = p;
    var e = inOut(p);
    var a0 = archAt(0), a1 = archAt(1);
    var gx = lerp(a0.x, a1.x, e), gy = lerp(a0.y, a1.y, e);
    var mw = lerp(a0.w, a1.w, e), mh = lerp(a0.h, a1.h, e);
    var bx = Math.max(0, gx), by = Math.max(0, gy);
    var bw = Math.min(vw, gx + mw) - bx, bh = Math.min(vh, gy + mh) - by;
    var ws = H.win.style;
    ws.left = bx + "px"; ws.top = by + "px"; ws.width = bw + "px"; ws.height = bh + "px";
    ws.setProperty("--mw", mw + "px"); ws.setProperty("--mh", mh + "px");
    ws.setProperty("--mx", (gx - bx) + "px"); ws.setProperty("--my", (gy - by) + "px");

    var o = 14, fs = H.frame.style;
    fs.left = (gx - o) + "px"; fs.top = (gy - o) + "px"; fs.width = (mw + o * 2) + "px"; fs.height = (mh + o) + "px";
    fs.opacity = clamp((p - 0.55) / 0.3, 0, 1) * 0.55;

    var zoom = "1";
    for (var i = 0; i < H.media.length; i++) H.media[i].style.setProperty("--zoom", zoom);

    var c = clamp(p / 0.24, 0, 1);
    H.copy.style.opacity = (1 - c).toFixed(3);
    H.copy.style.transform = "translate3d(0," + (-c * 60).toFixed(1) + "px,0)";
    H.copy.style.visibility = c >= 1 ? "hidden" : "";
    if (H.cue) H.cue.style.opacity = (1 - clamp(p / 0.12, 0, 1)).toFixed(3);
    H.shade.style.opacity = (1 - clamp(p / 0.5, 0, 1) * 0.85).toFixed(3);

    var q = clamp((p - 0.64) / 0.28, 0, 1);
    hero.style.setProperty("--edge", ((vw - a1.w1) / 2) + "px");
    hero.style.setProperty("--amid", (a1.b1 - a1.h1 / 2) + "px");
    for (var k = 0; k < H.asides.length; k++) {
      H.asides[k].style.opacity = q.toFixed(3);
      H.asides[k].style.transform = "translate3d(" + ((1 - q) * 40 * (k === 0 ? -1 : 1)).toFixed(1) + "px,-50%,0)";
    }
    if (H.caption) { H.caption.style.opacity = q.toFixed(3); H.caption.style.transform = "translate3d(0," + ((1 - q) * 18).toFixed(1) + "px,0)"; }
  }

  /* ------------------------------------------------- header: clear / glass */

  var hd = { dark: null, mode: "", lastY: window.scrollY, hidden: false };
  function renderHead(sy) {
    if (!head) return;
    var heroEnd = H ? H.top + H.height - vh : vh;
    var inHero = sy < heroEnd - 4;
    var dark = H ? (reduce ? sy < vh * .7 : H.p < 0.3) : false;
    if (dark !== hd.dark) { hd.dark = dark; head.classList.toggle("is-film", dark); }

    hd.hidden = false;   // header stays put while scrolling

    var mode = inHero ? "clear" : (hd.hidden ? "hidden" : "glass");
    if (mode !== hd.mode) {
      hd.mode = mode;
      head.classList.toggle("is-clear", mode === "clear");
      head.classList.toggle("is-glass", mode === "glass");
      head.classList.toggle("is-hidden", mode === "hidden");
    }
  }

  /* -------------------------------------------------------------- marquee */

  var mqTrack = $("[data-marquee-track]");
  var mqButis = mqTrack ? $$(".mq-buti", mqTrack) : [];
  var mqX = 0, mqHalf = 0;

  /* --------------------------------------------------------- new arrivals */

  var na = $("[data-na]"), rail = $("[data-na-rail]"), bar = $("[data-na-bar]");
  var prevB = $("[data-na-prev]"), nextB = $("[data-na-next]");
  function card(p, i) {
    var a = p.images[0], b = p.images[1];
    return '<a class="pc" href="' + link(p) + '" data-cursor="View" style="--i:' + i + '" draggable="false">' +
      '<span class="pc-media">' +
        '<img class="pc-a" src="' + src(a, true) + '" srcset="' + srcset(a) + '" sizes="(min-width:1100px) 23vw, (min-width:760px) 36vw, 72vw" alt="' + esc(p.name) + '" loading="lazy" decoding="async" draggable="false">' +
        (b ? '<img class="pc-b" src="' + src(b, true) + '" srcset="' + srcset(b) + '" sizes="(min-width:1100px) 23vw, (min-width:760px) 36vw, 72vw" alt="" aria-hidden="true" loading="lazy" decoding="async" draggable="false">' : '') +
        (p.soldOut ? '<span class="ss-tag">Out of stock</span>' : '') +
      '</span>' +
      '<span class="pc-name">' + esc(p.name) + '</span>' +
      '<span class="pc-row"><span class="pc-price">' + money(p.price) + '</span><span>' + (SINGULAR[p.category] || "") + '</span></span>' +
      (p.soldOut ? '<span class="ss-note">One size may be left. Ask us on WhatsApp.</span>' : '') +
    '</a>';
  }
  if (rail) {
    rail.innerHTML = P.slice(0, 12).map(card).join("");
    if (reduce) na.classList.add("is-in"); else onView(na, function () { na.classList.add("is-in"); }, .15);

    var updateBar = function () {
      var max = rail.scrollWidth - rail.clientWidth;
      var vis = rail.clientWidth / rail.scrollWidth;
      if (bar) {
        bar.style.width = (vis * 100).toFixed(2) + "%";
        var t = max > 0 ? rail.scrollLeft / max : 0;
        bar.style.transform = "translate3d(" + (t * (1 / vis - 1) * 100).toFixed(2) + "%,0,0)";
      }
      if (prevB) prevB.disabled = rail.scrollLeft < 4;
      if (nextB) nextB.disabled = rail.scrollLeft > max - 4;
    };
    rail.addEventListener("scroll", updateBar, { passive: true });
    var step = function (dir) {
      var c = rail.querySelector(".pc"); var w = c ? c.getBoundingClientRect().width + 20 : rail.clientWidth * .8;
      rail.scrollBy({ left: dir * w * Math.max(1, Math.floor(rail.clientWidth / w) - 1), behavior: reduce ? "auto" : "smooth" });
    };
    if (prevB) prevB.addEventListener("click", function () { step(-1); });
    if (nextB) nextB.addEventListener("click", function () { step(1); });

    // drag to scroll with a mouse; touch scrolls natively
    var drag = null, moved = false;
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: rail.scrollLeft, id: e.pointerId, vx: 0, lx: e.clientX, lt: performance.now() };
      moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add("is-drag"); }
      if (moved) {
        rail.scrollLeft = drag.left - dx;
        var now = performance.now(); drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
      }
    });
    window.addEventListener("pointerup", function () {
      if (!drag) return;
      var v = drag.vx; drag = null;
      if (!moved) return;
      var fling = function () {
        if (Math.abs(v) < 0.05) { rail.classList.remove("is-drag"); return; }
        rail.scrollLeft -= v * 16; v *= 0.92; requestAnimationFrame(fling);
      };
      if (reduce) rail.classList.remove("is-drag"); else requestAnimationFrame(fling);
    });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    window.addEventListener("resize", updateBar);
    updateBar();
  }

  /* -------------------------------------------------------- category tiles */

  var catGrid = $("[data-cats]");
  if (catGrid) {
    var cats = CATS.map(function (c) {
      var ps = P.filter(function (p) { return p.category === c.id; });
      var picks = ps.filter(function (p) { return !p.soldOut; }).slice(0, 4);
      if (picks.length < 2) picks = ps.slice(0, 4);
      return { c: c, n: ps.length, picks: picks };
    }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });

    catGrid.innerHTML = cats.map(function (x, i) {
      return '<li><a class="ct-tile" href="collection.html?category=' + encodeURIComponent(x.c.id) + '" data-tile>' +
        '<span class="ct-imgs">' + x.picks.map(function (p, j) {
          return '<img' + (j === 0 ? ' class="is-on"' : '') + ' src="' + src(p.images[0], true) + '" srcset="' + srcset(p.images[0]) + '" sizes="(min-width:900px) 32vw, 50vw" alt="' + (j === 0 ? esc(x.c.label) : '') + '" loading="lazy" decoding="async">';
        }).join("") + '</span>' +
        (x.picks.length > 1 ? '<span class="ct-dots" aria-hidden="true">' + x.picks.map(function (_, j) { return '<i' + (j === 0 ? ' class="is-on"' : '') + '></i>'; }).join("") + '</span>' : '') +
        '<span class="ct-cap"><span><span class="ct-name">' + esc(x.c.label) + '</span><span class="ct-count">' + x.n + (x.n === 1 ? ' piece' : ' pieces') + '</span></span>' +
        '<span class="ct-arrow" aria-hidden="true"><svg><use href="#arrow"/></svg></span></span>' +
      '</a></li>';
    }).join("");

    $$("[data-tile]", catGrid).forEach(function (tile, i) {
      var imgs = $$(".ct-imgs img", tile), dots = $$(".ct-dots i", tile);
      if (imgs.length < 2 || reduce) return;
      var k = 0, t = null;
      var go = function () {
        imgs[k].classList.remove("is-on"); if (dots[k]) dots[k].classList.remove("is-on");
        k = (k + 1) % imgs.length;
        imgs[k].classList.add("is-on"); if (dots[k]) dots[k].classList.add("is-on");
      };
      var start = function (ms, delay) { stop(); t = setTimeout(function tick() { go(); t = setTimeout(tick, ms); }, delay || ms); };
      var stop = function () { clearTimeout(t); t = null; };
      if (fine) {
        tile.addEventListener("pointerenter", function () { go(); start(1100); });
        tile.addEventListener("pointerleave", stop);
      } else if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (en) { if (en.isIntersecting) start(2600, 900 + i * 450); else stop(); });
        }, { threshold: .55 }).observe(tile);
      }
    });
  }

  /* --------------------------------------------------------- shop the look */

  var LOOKS = [
    { img: "crew-walk", name: "Courtyard walk", alt: "Five women walking through a haveli courtyard in Chulbuli kurtas, co-ords and an anarkali",
      dots: [["tanmatra-ikat-kurta", 22.9, 50], ["haldi-patchwork-set", 35.1, 45], ["suraj-anarkali", 50.5, 58], ["ask:Pink kurta set with organza dupatta", 65.2, 52], ["neel-paan-booti-set", 78, 50]] },
    { img: "crew-veranda", name: "Veranda", alt: "Five women on a carved haveli veranda in Chulbuli pieces",
      dots: [["suraj-anarkali", 24, 55], ["haldi-patchwork-set", 36, 61], ["neel-bageecha-anarkali", 50, 59], ["ask:Orange kurta set with pink dupatta", 62.6, 59.6], ["kaali-jhalar-set", 80.7, 48]] },
    { img: "crew-swing", name: "On the swing", alt: "Five women around a wooden swing in a haveli courtyard wearing Chulbuli pieces",
      dots: [["geru-paisley-set", 20, 55], ["ask:Pink embroidered co-ord", 33.2, 52], ["kaali-jhalar-set", 44, 62], ["ask:Rust kurta set with dupatta", 62.6, 52], ["van-haritha-anarkali", 75.7, 52]] }
  ];
  var looksEl = $("[data-looks]");
  if (looksEl) {
    var lkFrame = $("[data-look-frame]"), tabs = $("[data-look-tabs]"), strip = $("[data-look-strip]"), pop = $("[data-hs-pop]");
    var WA = (typeof WHATSAPP !== "undefined" ? WHATSAPP : "919256220997");
    var ASK = {};
    var item = function (id) {
      if (BY[id]) return BY[id];
      if (id.indexOf("ask:") !== 0) return null;
      var name = id.slice(4);
      return ASK[id] || (ASK[id] = { id: id, name: name, ask: true,
        href: "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hi Chulbuli, I saw the " + name.toLowerCase() + " in your group photo on the website. Is it available?") });
    };
    var hrefOf = function (p) { return p.ask ? p.href : link(p); };
    var priceOf = function (p) { return p.ask ? "Ask us on WhatsApp" : money(p.price) + (p.soldOut ? " · Out of stock" : ""); };
    var thumbOf = function (p, L, d) {
      return p.ask
        ? '<span class="hs-crop" style="background-image:url(' + src(L.img, true) + ');background-position:' + d[1] + '% ' + Math.max(0, d[2] - 18) + '%"></span>'
        : '<img src="' + src(p.images[0], true) + '" alt="" loading="lazy">';
    };
    LOOKS.forEach(function (L) { L.dots = L.dots.filter(function (d) { return item(d[0]); }); });
    var looks = LOOKS.filter(function (L) { return L.dots.length; });

    looks.forEach(function (L, li) {
      var layer = doc.createElement("div");
      layer.className = "lk-layer"; layer.setAttribute("data-layer", li);
      layer.innerHTML = '<div class="lk-move"><img src="' + src(L.img, true) + '" srcset="' + src(L.img, true) + ' 1000w, ' + src(L.img) + ' 2000w" sizes="100vw" alt="' + esc(L.alt) + '" loading="lazy" decoding="async">' +
        L.dots.map(function (d, i) {
          var p = item(d[0]);
          return '<button class="hs' + (p.ask ? ' hs--ask' : '') + '" type="button" style="--x:' + d[1] + '%;--y:' + d[2] + '%;--i:' + i + '" data-hs="' + esc(p.id) + '" data-look="' + li + '" aria-expanded="false" aria-label="' + esc(p.name) + ', ' + esc(priceOf(p)) + '"><span class="hs-dot"></span></button>';
        }).join("") + '</div>';
      lkFrame.insertBefore(layer, pop);
    });
    tabs.innerHTML = looks.map(function (L, li) {
      return '<button class="lk-tab" role="tab" type="button" aria-selected="' + (li === 0) + '" aria-label="' + esc(L.name) + '" data-look="' + li + '"><img src="' + src(L.img, true) + '" alt="" loading="lazy"></button>';
    }).join("");

    var active = -1, openId = null, closeT = null;
    var setLook = function (li) {
      if (li === active) return;
      active = li; closePop();
      $$(".lk-layer", lkFrame).forEach(function (l, i) { l.classList.toggle("is-on", i === li); });
      $$(".lk-tab", tabs).forEach(function (t, i) { t.setAttribute("aria-selected", i === li ? "true" : "false"); });
      strip.innerHTML = looks[li].dots.map(function (d) {
        var p = item(d[0]);
        return '<li class="lk-item"><a href="' + hrefOf(p) + '"' + (p.ask ? ' target="_blank" rel="noopener"' : '') + ' data-strip="' + esc(p.id) + '">' + thumbOf(p, looks[li], d) + '<span><b>' + esc(p.name) + '</b><span>' + esc(priceOf(p)) + '</span></span></a></li>';
      }).join("");
    };
    var hot = function (id, on) {
      $$('[data-hs="' + esc(id) + '"]', lkFrame).forEach(function (b) { b.classList.toggle("is-hot", on); });
      $$('[data-strip="' + esc(id) + '"]', strip).forEach(function (a) { a.classList.toggle("is-hot", on); });
    };
    var openPop = function (btn) {
      clearTimeout(closeT);
      var id = btn.getAttribute("data-hs"), p = item(id); if (!p) return;
      var L = looks[+btn.getAttribute("data-look")], d = L.dots.filter(function (x) { return x[0] === id; })[0];
      $$(".hs[aria-expanded='true']", lkFrame).forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      btn.setAttribute("aria-expanded", "true");
      openId = id;
      pop.innerHTML = '<a href="' + hrefOf(p) + '"' + (p.ask ? ' target="_blank" rel="noopener"' : '') + ' style="display:contents">' + thumbOf(p, L, d) + '<span><b>' + esc(p.name) + '</b><span>' + esc(priceOf(p)) + '</span><em>' + (p.ask ? 'Ask on WhatsApp' : 'View piece') + '</em></span></a>';
      pop.hidden = false;
      var fr = lkFrame.getBoundingClientRect(), br = btn.getBoundingClientRect();
      var cx = br.left + br.width / 2 - fr.left, cy = br.top + br.height / 2 - fr.top;
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var right = cx + 30 + pw < fr.width;
      var x = right ? cx + 28 : cx - 28 - pw;
      var y = clamp(cy - ph / 2, 8, fr.height - ph - 8);
      pop.style.left = clamp(x, 8, fr.width - pw - 8) + "px"; pop.style.top = y + "px";
      pop.style.setProperty("--po", right ? "left center" : "right center");
      requestAnimationFrame(function () { pop.classList.add("is-on"); });
    };
    function closePop() {
      if (!pop) return;
      pop.classList.remove("is-on"); openId = null;
      $$(".hs[aria-expanded='true']", lkFrame).forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    }
    var closeSoon = function () { clearTimeout(closeT); closeT = setTimeout(closePop, 220); };

    lkFrame.addEventListener("click", function (e) {
      var b = e.target.closest(".hs");
      if (b) { e.preventDefault(); if (openId === b.getAttribute("data-hs")) closePop(); else openPop(b); return; }
      if (!e.target.closest("[data-hs-pop]")) closePop();
    });
    if (fine) {
      lkFrame.addEventListener("pointerover", function (e) { var b = e.target.closest(".hs"); if (b) openPop(b); else if (e.target.closest("[data-hs-pop]")) clearTimeout(closeT); });
      lkFrame.addEventListener("pointerout", function (e) { if (e.target.closest(".hs") || e.target.closest("[data-hs-pop]")) closeSoon(); });
    }
    lkFrame.addEventListener("focusin", function (e) { var b = e.target.closest(".hs"); if (b) openPop(b); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(); });
    doc.addEventListener("click", function (e) { if (!lkFrame.contains(e.target)) closePop(); });
    strip.addEventListener("pointerover", function (e) { var a = e.target.closest("[data-strip]"); if (a) hot(a.getAttribute("data-strip"), true); });
    strip.addEventListener("pointerout", function (e) { var a = e.target.closest("[data-strip]"); if (a) hot(a.getAttribute("data-strip"), false); });
    tabs.addEventListener("click", function (e) { var t = e.target.closest("[data-look]"); if (t) setLook(+t.getAttribute("data-look")); });
    window.addEventListener("resize", closePop);
    setLook(0);
  }

  /* ------------------------------------------------------------- lookbook */

  var lb = $("[data-lookbook]"), lbCols = $("[data-lb-cols]");
  var LB = { top: 0, h: 0, cols: [] };
  if (lbCols) {
    var four = P.filter(function (p) { return p.images.length >= 4; });
    var shots = [];
    four.slice(0, 9).forEach(function (p, i) { shots.push({ p: p, img: p.images[i % 2 ? 3 : 2] }); });
    var groups = ["crew-terrace", "crew-archway", "crew-stairs"];
    var cols = [[], [], []];
    var gi = 0;
    shots.forEach(function (s, i) {
      var c = i % 3;
      if (Math.floor(i / 3) === c && gi < groups.length) {
        cols[c].push('<div class="lb-item lb-item--wide"><img src="' + src(groups[gi], true) + '" alt="Chulbuli pieces worn together in a Jaipur haveli" loading="lazy" decoding="async"></div>');
        gi++;
      }
      cols[c].push('<a class="lb-item" href="' + link(s.p) + '" data-cursor="View"><img src="' + src(s.img, true) + '" alt="' + esc(s.p.name) + '" loading="lazy" decoding="async"><span class="lb-cap">' + esc(s.p.name) + '</span></a>');
    });
    lbCols.innerHTML = cols.map(function (c) { return '<div class="lb-col">' + c.join("") + '</div>'; }).join("");
    LB.cols = $$(".lb-col", lbCols);
  }
  var lbSpeeds = [-1, .6, -1.4];
  function renderLookbook(sy) {
    if (!LB.cols.length || reduce) return;
    var t = clamp((sy + vh - LB.top) / (LB.h + vh), 0, 1) - .5;
    var amp = vw < 760 ? 60 : 130;
    for (var i = 0; i < LB.cols.length; i++) LB.cols[i].style.transform = "translate3d(0," + (t * amp * lbSpeeds[i]).toFixed(1) + "px,0)";
  }

  /* ---------------------------------------------------------------- story */

  var story = $("[data-story]"), ink = $("[data-ink]"), stampsEl = $("[data-stamps]");
  var badge = $("[data-st-badge]"), mini = $("[data-st-mini]"), stVid = story ? $(".st-arch video", story) : null;
  var S = { top: 0, h: 0, words: [], lit: -1, stamps: [], stamped: 0 };
  if (ink) {
    ink.innerHTML = ink.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + esc(w) + '</span>'; }).join(" ");
    S.words = $$(".w", ink);
    if (reduce) S.words.forEach(function (w) { w.classList.add("is-in"); });
  }
  if (stampsEl) {
    // a loose block-print grid, nudged so it looks hand-stamped
    var cols2 = vw < 760 ? 4 : 7, rows2 = vw < 760 ? 7 : 5, html = "", n = 0;
    for (var r = 0; r < rows2; r++) for (var c = 0; c < cols2; c++) {
      var seed = Math.sin((r + 1) * 12.9898 + (c + 1) * 78.233) * 43758.5453; seed = seed - Math.floor(seed);
      var x = (c + .5 + (r % 2 ? .5 : 0)) / cols2 * 100 + (seed - .5) * 6;
      var y = (r + .5) / rows2 * 100 + (seed - .5) * 8;
      if (x > 104) continue;
      var size = (vw < 760 ? 34 : 52) + Math.round(seed * 18);
      var sym = (r + c) % 3 === 1 ? "bandhani" : "buti";
      html += '<svg class="stamp' + ((r + c) % 2 ? ' b' : '') + '" style="--x:' + x.toFixed(1) + '%;--y:' + y.toFixed(1) + '%;--s:' + size + 'px;--r:' + Math.round((seed - .5) * 40) + 'deg"><use href="#' + sym + '"/></svg>';
      n++;
    }
    stampsEl.innerHTML = html;
    S.stamps = $$(".stamp", stampsEl).map(function (el, i) { return { el: el, k: (i * 7) % 17 / 17 }; });
    S.stamps.sort(function (a, b) { return a.k - b.k; });
    if (reduce) S.stamps.forEach(function (s) { s.el.classList.add("is-in"); });
  }
  if (stVid) { stVid.muted = true; onView(story, function () { var pr2 = stVid.play(); if (pr2 && pr2.catch) pr2.catch(function () {}); }, .1); }

  function renderStory(sy) {
    if (!story || reduce) return;
    var t = clamp((sy + vh * .85 - S.top) / (S.h * .7 + vh * .1), 0, 1);
    var n = Math.round(t * S.words.length * 1.1);
    if (n !== S.lit) { S.lit = n; for (var i = 0; i < S.words.length; i++) S.words[i].classList.toggle("is-in", i < n); }
    var want = Math.round(clamp((sy + vh * .9 - S.top) / (S.h * .8), 0, 1) * S.stamps.length);
    while (S.stamped < want) { S.stamps[S.stamped].el.classList.add("is-in"); S.stamped++; }
    var rel = (sy + vh - S.top) / (S.h + vh);
    if (badge) badge.style.setProperty("--spin", (sy * .12).toFixed(1) + "deg");
    if (mini) mini.style.setProperty("--my", ((.5 - rel) * 70).toFixed(1) + "px");
    if (stVid) stVid.style.setProperty("--sz", (1.14 - clamp(rel, 0, 1) * .12).toFixed(4));
  }


  /* ------------------------------------------------------------- instagram */
  /* Three ways to fill this, set in products.js:
     1. INSTAGRAM_FEED: a Behold.so JSON feed URL (updates on its own)
     2. INSTAGRAM_REELS: a list of reel links you paste in
     3. neither: tiles from your own photos that open your Instagram profile */

  var igEl = $("[data-ig]"), igRail = $("[data-ig-rail]");
  var IG_URL = (typeof INSTAGRAM !== "undefined" && INSTAGRAM) || "https://www.instagram.com/chulbuli.official_/";
  var IG_FEED = (typeof INSTAGRAM_FEED !== "undefined" && INSTAGRAM_FEED) || "";
  var IG_REELS = (typeof INSTAGRAM_REELS !== "undefined" && Array.isArray(INSTAGRAM_REELS)) ? INSTAGRAM_REELS : [];
  var PLAY = '<span class="ig-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>';
  var REEL = '<span class="ig-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8.5h18M8.5 3l3 5.5M14 3l3 5.5"/><path d="M10 12v5l4.3-2.5z" fill="#fff" stroke="none"/></svg>Reel</span>';
  var igFallbackCover = function (i) {
    var ps = P.filter(function (p) { return p.images.length >= 2; });
    var p = ps[(i * 5) % ps.length]; return p ? src(p.images[1], true) : "";
  };
  var igTile = function (t, i) {
    return '<button class="ig-tile' + (t.video ? '' : ' is-still') + '" type="button" data-ig-i="' + i + '" aria-label="' + esc(t.label || "Watch on Instagram") + '">' +
      '<img src="' + esc(t.cover) + '" alt="" loading="lazy" decoding="async">' +
      (t.video ? '<video muted loop playsinline preload="none" data-src="' + esc(t.video) + '" data-start="' + (t.start || 0) + '"></video>' : '') +
      (t.reel ? REEL : '') + PLAY +
      (t.caption ? '<span class="ig-cap">' + esc(t.caption) + '</span>' : '') +
    '</button>';
  };
  var igTiles = [];
  var renderIg = function (tiles) {
    igTiles = tiles;
    // free the old videos before replacing them, so they stop downloading
    $$(".ig-tile video", igRail).forEach(function (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} });
    igRail.innerHTML = tiles.map(igTile).join("");
    igSync();
    if (/[?&]igdebug=1/.test(location.search)) igDebug();
  };
  var igDebugTimer = 0;
  var igDebug = function () {
    clearInterval(igDebugTimer);
    var paint = function () {
      $$(".ig-tile", igRail).forEach(function (tile, i) {
        var v = $("video", tile), t = igTiles[i] || {};
        var box = $(".ig-dbg", tile);
        if (!box) { box = doc.createElement("span"); box.className = "ig-dbg"; tile.appendChild(box); }
        box.textContent = "#" + (i + 1) + " " + (t.dbg || "fallback") + (v
          ? " | paused:" + v.paused + " ready:" + v.readyState + " net:" + v.networkState + " err:" + (v.error ? v.error.code + " " + (v.error.message || "") : "none") + " t:" + v.currentTime.toFixed(1) + " live:" + tile.classList.contains("is-live")
          : " | NO <video> element");
      });
    };
    paint(); igDebugTimer = setInterval(paint, 1000);
  };
  var igLive = false;
  var igGo = function (v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
  var igWire = function (v) {
    var tile = v.parentNode;
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", "");
    v.addEventListener("loadedmetadata", function () {
      var st = parseFloat(v.getAttribute("data-start")) || 0;
      if (st && v.duration > st + 1) { try { v.currentTime = st; } catch (e) {} }
    }, { once: true });
    v.addEventListener("playing", function () { tile.classList.add("is-live"); tile.classList.remove("is-still"); });
    v.addEventListener("pause", function () { if (!igLive) tile.classList.remove("is-live"); });
    // Instagram's own video files can be slow or stall; nudge the player until it runs
    v.addEventListener("canplay", function () { if (igLive) igGo(v); });
    v.addEventListener("stalled", function () { if (igLive) setTimeout(function () { if (igLive && v.paused) igGo(v); }, 600); });
    var tries = 0;
    var watch = function () {
      if (!v.isConnected || tile.classList.contains("is-live")) return;
      if (igLive) {
        tries++;
        if (v.error) { v.src = v.getAttribute("data-src"); v.load(); }   // only restart a download that actually failed
        igGo(v);
      }
      if (tries < 8) setTimeout(watch, 2500);
      else tile.classList.add("is-still");   // gave up: show the drifting photo instead of a frozen frame
    };
    setTimeout(watch, 2500);
    v.src = v.getAttribute("data-src");
    v.preload = "auto";
  };
  var igSync = function () {
    $$(".ig-tile video", igRail).forEach(function (v) {
      var tile = v.parentNode;
      if (reduce || !igLive) { v.pause(); tile.classList.remove("is-live"); return; }
      if (!v.getAttribute("src")) igWire(v);
      igGo(v);
    });
    igEl.classList.toggle("is-inview", igLive && !reduce);
  };
  var shortcode = function (url) { var m = String(url).match(/instagram\.com\/(?:[^\/]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/); return m ? { kind: m[1] === "p" ? "p" : "reel", code: m[2] } : null; };

  // modal with Instagram's own player, loaded only when someone taps a reel
  var igModal = null, igScript = false;
  var openReel = function (t) {
    var sc = t.url ? shortcode(t.url) : null;
    if (!sc) { window.open(t.url || IG_URL, "_blank", "noopener"); return; }
    if (!igModal) {
      igModal = doc.createElement("div"); igModal.className = "ig-modal"; igModal.setAttribute("role", "dialog"); igModal.setAttribute("aria-modal", "true"); igModal.setAttribute("aria-label", "Instagram reel");
      igModal.innerHTML = '<button class="ig-modal-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="ig-modal-box"></div>';
      doc.body.appendChild(igModal);
      var shut = function () { igModal.classList.remove("is-on"); doc.documentElement.style.overflow = ""; setTimeout(function () { igModal.style.display = "none"; $(".ig-modal-box", igModal).innerHTML = ""; }, 350); };
      $(".ig-modal-close", igModal).addEventListener("click", shut);
      igModal.addEventListener("click", function (e) { if (e.target === igModal) shut(); });
      doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && igModal.classList.contains("is-on")) shut(); });
    }
    var permalink = "https://www.instagram.com/" + sc.kind + "/" + sc.code + "/";
    $(".ig-modal-box", igModal).innerHTML = '<blockquote class="instagram-media" data-instgrm-permalink="' + permalink + '?utm_source=ig_embed" data-instgrm-version="14"><p class="ig-modal-load">Loading reel… <a href="' + permalink + '" target="_blank" rel="noopener">Open on Instagram</a></p></blockquote>';
    igModal.style.display = "flex"; doc.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { igModal.classList.add("is-on"); });
    if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process();
    else if (!igScript) { igScript = true; var sc2 = doc.createElement("script"); sc2.async = true; sc2.src = "https://www.instagram.com/embed.js"; doc.body.appendChild(sc2); }
  };

  if (igEl && igRail) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { igLive = es[0].isIntersecting; igSync(); }, { threshold: .15 }).observe(igEl);
    } else { igLive = true; }
    igRail.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ig-i]"); if (!b) return;
      openReel(igTiles[+b.getAttribute("data-ig-i")]);
    });
    var fromList = function () {
      if (IG_REELS.length) {
        renderIg(IG_REELS.slice(0, 4).map(function (r, i) {
          r = typeof r === "string" ? { url: r } : r;
          return { url: r.url, cover: r.cover ? IMG + r.cover : igFallbackCover(i), caption: r.caption || "", reel: true, label: r.caption || "Watch reel on Instagram" };
        }));
      } else {
        var fv = ["assets/hero-video-hq-sm.mp4", "assets/hero-film-sm.mp4"];
        renderIg([0, 1, 2, 3].map(function (i) { return { url: IG_URL, cover: igFallbackCover(i), video: fv[i % 2], start: i < 2 ? 0 : 3, reel: false, label: "Open Chulbuli on Instagram" }; }));
      }
    };
    if (IG_FEED) {
      fromList();
      onView(igEl, function () {
        fetch(IG_FEED).then(function (r) { return r.json(); }).then(function (d) {
          var posts = (Array.isArray(d) ? d : d.posts || []).slice(0, 4);
          if (!posts.length) return;
          renderIg(posts.map(function (p) {
            var size = p.sizes && (p.sizes.medium || p.sizes.large || p.sizes.small);
            var isVid = p.mediaType === "VIDEO";
            return {
              url: p.permalink, reel: isVid,
              cover: (size && size.mediaUrl) || p.thumbnailUrl || p.mediaUrl,
              video: isVid ? p.mediaUrl : "",
              dbg: p.mediaType + " / reel:" + p.isReel + " / video url: " + (p.mediaUrl ? String(p.mediaUrl).replace(/^https?:\/\/([^\/]+).*$/, "$1") : "NONE"),
              caption: (p.prunedCaption || p.caption || "").split("\n")[0].slice(0, 90),
              label: isVid ? "Watch reel on Instagram" : "View post on Instagram"
            };
          }));
        }).catch(function () {});
      }, .05);
    } else fromList();
  }

  /* ----------------------------------------------------------------- chat */

  var chat = $("[data-chat]"), chatBody = $("[data-chat-body]");
  if (chat && chatBody) {
    var picks = P.filter(function (p) { return !p.soldOut; }).slice(0, 2);
    var sizes = ["L", "M"];
    var total = picks.reduce(function (s, p) { return s + p.price; }, 0);
    var msg = "Hi Chulbuli, I'd like to order:\n" + picks.map(function (p, i) { return p.name + ", size " + sizes[i]; }).join("\n") + "\nTotal " + money(total);
    var reply = "Both are in stock. Sending UPI details now, and it ships tomorrow.";
    var run = function () {
      if (reduce) { chatBody.innerHTML = '<div class="bub bub--me">' + esc(msg) + '</div><div class="bub bub--them">' + esc(reply) + '</div>'; return; }
      var me = doc.createElement("div"); me.className = "bub bub--me"; chatBody.appendChild(me);
      var i = 0;
      var tick = function () {
        i += 2; me.innerHTML = esc(msg.slice(0, i)) + '<span class="caret"></span>';
        if (i < msg.length) setTimeout(tick, 22);
        else {
          me.textContent = msg;
          setTimeout(function () {
            var typing = doc.createElement("div"); typing.className = "bub bub--them bub--typing"; typing.innerHTML = "<i></i><i></i><i></i>";
            chatBody.appendChild(typing);
            setTimeout(function () { typing.className = "bub bub--them"; typing.textContent = reply; }, 1400);
          }, 500);
        }
      };
      setTimeout(tick, 300);
    };
    onView(chat, run, .45);
  }

  /* ------------------------------------------------------------ magnetic */

  if (fine && !reduce) {
    $$(".mag").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.transition = "background .45s, color .45s, transform .2s";
        el.style.transform = "translate3d(" + ((e.clientX - r.left - r.width / 2) * .25).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .35).toFixed(1) + "px,0)";
      });
      el.addEventListener("pointerleave", function () { el.style.transition = ""; el.style.transform = ""; });
    });
  }

  /* ------------------------------------------------------- measure + loop */

  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    if (H) { H.top = pageTop(hero); H.height = hero.offsetHeight; H.p = -1; }
    if (lb) { LB.top = pageTop(lb); LB.h = lb.offsetHeight; }
    if (story) { S.top = pageTop(story); S.h = story.offsetHeight; S.lit = -1; }
    if (mqTrack) mqHalf = mqTrack.scrollWidth / 2;
  }

  var lastY = window.scrollY, vel = 0, lastT = 0;
  function frame(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    var sy = window.scrollY;
    vel = lerp(vel, sy - lastY, .2); lastY = sy;
    renderHero(sy);
    renderHead(sy);
    renderLookbook(sy);
    renderStory(sy);
    if (mqTrack && mqHalf && !reduce) {
      mqX -= (.04 + Math.min(Math.abs(vel), 80) * .012) * dt;
      if (mqX <= -mqHalf) mqX += mqHalf;
      mqTrack.style.transform = "translate3d(" + mqX.toFixed(1) + "px,0,0)";
      var spin = (mqX * .6).toFixed(1) + "deg";
      for (var i = 0; i < mqButis.length; i++) mqButis[i].style.setProperty("--spin", spin);
    }
    requestAnimationFrame(frame);
  }

  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); }).observe($("main") || doc.body);
  requestAnimationFrame(frame);
})();

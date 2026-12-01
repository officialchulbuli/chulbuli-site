/* ==========================================================================
   CHULBULI — HOME
   Motion and content for index.html. Reads PRODUCTS / CATEGORIES from
   products.js, so new stock shows up here automatically.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var P = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
  var CATS = (typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES)) ? CATEGORIES : [];
  var IMG = "assets/img/";

  function src(name, small) { return IMG + name + (small ? "-sm" : "") + ".webp"; }
  function money(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function link(p) { return "product.html?id=" + encodeURIComponent(p.id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pageTop(el) { return el.getBoundingClientRect().top + window.scrollY; }

  var vw = window.innerWidth, vh = window.innerHeight;
  var head = doc.querySelector(".masthead");

  doc.querySelectorAll("[data-count]").forEach(function (el) { el.textContent = P.length; });

  /* ---------------------------------------------------------------- hero */

  var hero = doc.querySelector("[data-hero]");
  var H = null;
  if (hero) {
    H = {
      win: hero.querySelector("[data-window]"),
      frame: hero.querySelector("[data-frame]"),
      copy: hero.querySelector("[data-hero-copy]"),
      shade: hero.querySelector("[data-shade]"),
      asides: hero.querySelectorAll("[data-aside]"),
      caption: hero.querySelector("[data-caption]"),
      cue: hero.querySelector("[data-cue]"),
      media: hero.querySelectorAll(".h-media"),
      slides: Array.prototype.slice.call(hero.querySelectorAll("[data-slide]")),
      dots: Array.prototype.slice.call(hero.querySelectorAll("[data-goto]")),
      top: 0, height: 0, p: -1
    };

    if (reduce) hero.classList.add("is-static");
    else hero.classList.add("is-armed");

    // load-in sequence
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add("is-loaded"); });
    });

    var video = hero.querySelector("video");
    if (video) {
      video.muted = true;
      var tryPlay = video.play();
      if (tryPlay && tryPlay.catch) tryPlay.catch(function () {});
    }

    // film / photo carousel
    var cur = 0, timer = null, DUR = 7000;
    var showSlide = function (n) {
      cur = n;
      H.slides.forEach(function (s, i) { s.classList.toggle("is-active", i === n); });
      H.dots.forEach(function (d, i) {
        d.classList.remove("is-active");
        d.setAttribute("aria-selected", i === n ? "true" : "false");
      });
      var d = H.dots[n];
      if (d) { void d.offsetWidth; d.classList.add("is-active"); }
      clearTimeout(timer);
      if (!reduce && H.slides.length > 1) timer = setTimeout(function () { showSlide((cur + 1) % H.slides.length); }, DUR);
    };
    H.dots.forEach(function (d, i) {
      d.style.setProperty("--dur", DUR + "ms");
      d.addEventListener("click", function () { showSlide(i); });
    });
    showSlide(0);
  }

  function archAt(e) {
    var narrow = vw < 900;
    var w0 = Math.max(vw, vh / 0.78) * 1.06, h0 = w0 * 1.4;
    var h1 = narrow ? vh * 0.6 : vh * 0.8, w1 = h1 / 1.4;
    if (w1 > vw * 0.8) { w1 = vw * 0.8; h1 = w1 * 1.4; }
    var b1 = vh * (narrow ? 0.93 : 0.95);
    var w = lerp(w0, w1, e), h = lerp(h0, h1, e), b = lerp(vh, b1, e);
    return { w: w, h: h, x: (vw - w) / 2, y: b - h, w1: w1, h1: h1, b1: b1 };
  }

  function renderHero(sy) {
    if (!H || reduce) return;
    var span = Math.max(1, H.height - vh * 1.25);
    var p = clamp((sy - H.top) / span, 0, 1);
    if (Math.abs(p - H.p) < 0.0005) return;
    H.p = p;
    var e = inOut(p);
    var a0 = archAt(0), a1 = archAt(1);

    // The arch, in page coordinates: oversized at the start (reads as
    // full-bleed), its final size at the end.
    var gx = lerp(a0.x, a1.x, e), gy = lerp(a0.y, a1.y, e);
    var mw = lerp(a0.w, a1.w, e), mh = lerp(a0.h, a1.h, e);
    // The film's box is the part of that arch that's on screen, so the
    // figure is re-fitted (object-fit: cover) as the arch closes in.
    var bx = Math.max(0, gx), by = Math.max(0, gy);
    var bw = Math.min(vw, gx + mw) - bx, bh = Math.min(vh, gy + mh) - by;
    var mx = gx - bx, my = gy - by;

    var ws = H.win.style;
    ws.left = bx + "px"; ws.top = by + "px"; ws.width = bw + "px"; ws.height = bh + "px";
    ws.setProperty("--mw", mw + "px");
    ws.setProperty("--mh", mh + "px");
    ws.setProperty("--mx", mx + "px");
    ws.setProperty("--my", my + "px");

    var a = { x: bx + mx, y: by + my, w: mw, h: mh, w1: a1.w, h1: a1.h, b1: a1.b1 };
    var o = 14;
    var fs = H.frame.style;
    fs.left = (a.x - o) + "px"; fs.top = (a.y - o) + "px";
    fs.width = (a.w + o * 2) + "px"; fs.height = (a.h + o) + "px";
    fs.opacity = clamp((p - 0.55) / 0.3, 0, 1) * 0.6;

    var zoom = 1.08 - 0.08 * e;
    for (var i = 0; i < H.media.length; i++) H.media[i].style.setProperty("--zoom", zoom.toFixed(4));

    var c = clamp(p / 0.26, 0, 1);
    H.copy.style.opacity = (1 - c).toFixed(3);
    H.copy.style.transform = "translate3d(0," + (-c * 70).toFixed(1) + "px,0)";
    H.copy.style.visibility = c >= 1 ? "hidden" : "";
    if (H.cue) H.cue.style.opacity = (1 - clamp(p / 0.12, 0, 1)).toFixed(3);
    H.shade.style.opacity = (1 - clamp(p / 0.5, 0, 1) * 0.85).toFixed(3);

    var q = clamp((p - 0.64) / 0.28, 0, 1);
    hero.style.setProperty("--edge", ((vw - a.w1) / 2) + "px");
    hero.style.setProperty("--amid", (a.b1 - a.h1 / 2) + "px");
    for (var k = 0; k < H.asides.length; k++) {
      var dir = k === 0 ? -1 : 1;
      H.asides[k].style.opacity = q.toFixed(3);
      H.asides[k].style.transform = "translate3d(" + ((1 - q) * 40 * dir).toFixed(1) + "px,-50%,0)";
    }
    if (H.caption) {
      H.caption.style.opacity = q.toFixed(3);
      H.caption.style.transform = "translate3d(0," + ((1 - q) * 20).toFixed(1) + "px,0)";
    }
  }

  var overDark = null;
  function renderHead(sy) {
    if (!head || !H) return;
    var dark = reduce ? sy < vh * 0.8 : (H.p < 0.3 && sy < H.top + H.height);
    if (dark !== overDark) {
      overDark = dark;
      if (dark) head.setAttribute("data-over", "dark");
      else head.removeAttribute("data-over");
    }
  }

  /* -------------------------------------------------------------- marquee */

  var mqTrack = doc.querySelector("[data-marquee-track]");
  var mqButis = mqTrack ? mqTrack.querySelectorAll(".mq-buti") : [];
  var mqX = 0, mqHalf = 0;

  /* ----------------------------------------------------------------- rack */

  var rack = doc.querySelector("[data-rack]");
  var R = null;
  if (rack) {
    var track = rack.querySelector("[data-rack-track]");
    var items = P.slice(0, 12);
    var hanger = '<svg class="rk-hanger" viewBox="0 0 66 40" aria-hidden="true"><path d="M33 15 V11.5 a4.6 4.6 0 1 0 -4.6 -4.6"/><path d="M33 15 L5 34.5 Q3 37 6 37 H60 Q63 37 61 34.5 Z"/></svg>';
    track.innerHTML = items.map(function (p) {
      var a = src(p.images[0], true);
      var b = p.images[1] ? src(p.images[1], true) : null;
      return '<li class="rk-item"><a class="rk-card" href="' + link(p) + '" data-cursor="View">' +
        '<span class="rk-swing">' + hanger +
          '<span class="rk-media">' +
            '<img src="' + a + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
            (b ? '<img src="' + b + '" alt="" aria-hidden="true" loading="lazy" decoding="async">' : '') +
            (p.soldOut ? '<span class="ss-tag">Out of stock</span>' : '') +
          '</span>' +
          '<span class="rk-meta"><span class="rk-name">' + esc(p.name) + '</span>' +
          '<span class="rk-price">' + money(p.price) + '</span>' +
          (p.soldOut ? '<span class="ss-note">One size may be left. Ask us on WhatsApp.</span>' : '') +
          '</span>' +
        '</span></a></li>';
    }).join("") +
    '<li class="rk-item rk-item--end"><a class="rk-end" href="collection.html">' +
      '<svg viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true"><use href="#arch-line"/></svg>' +
      '<span>See all<br>' + P.length + ' pieces</span></a></li>';

    R = {
      el: rack, vp: rack.querySelector("[data-rack-viewport]"), track: track,
      swings: Array.prototype.slice.call(track.querySelectorAll(".rk-swing")),
      cards: Array.prototype.slice.call(track.querySelectorAll(".rk-card")),
      pinned: false, top: 0, shift: 0, x: 0, lastX: 0, lastLeft: 0,
      th: [], om: [], hover: [], seed: []
    };
    R.swings.forEach(function (s, i) {
      R.th[i] = 0; R.om[i] = 0; R.hover[i] = false; R.seed[i] = 0.75 + ((i * 37) % 10) / 20;
    });
    R.cards.forEach(function (c, i) {
      c.addEventListener("pointerenter", function () { R.hover[i] = true; });
      c.addEventListener("pointerleave", function () { R.hover[i] = false; });
      c.addEventListener("focus", function () {
        if (!R.pinned) return;
        var li = c.parentElement;
        var want = clamp(li.offsetLeft - vw * 0.3, 0, R.shift);
        window.scrollTo({ top: R.top + want, behavior: "instant" });
      });
    });
  }

  function measureRack() {
    if (!R) return;
    R.pinned = fine && !reduce && vw >= 900;
    R.el.classList.toggle("is-pinned", R.pinned);
    R.track.style.transform = "";
    if (R.pinned) {
      R.shift = Math.max(0, R.track.scrollWidth - vw);
      R.el.style.height = (vh + R.shift) + "px";
    } else {
      R.shift = 0;
      R.el.style.height = "";
    }
    R.top = pageTop(R.el);
  }

  function renderRack(sy) {
    if (!R) return;
    var dx;
    if (R.pinned) {
      var p = clamp((sy - R.top) / Math.max(1, R.shift), 0, 1);
      R.x = -p * R.shift;
      R.track.style.transform = "translate3d(" + R.x.toFixed(1) + "px,0,0)";
      dx = R.x - R.lastX; R.lastX = R.x;
    } else {
      var left = R.vp.scrollLeft;
      dx = -(left - R.lastLeft); R.lastLeft = left;
    }
    if (reduce) return;
    dx = clamp(dx, -60, 60);
    for (var i = 0; i < R.swings.length; i++) {
      var th = R.th[i], om = R.om[i];
      if (R.hover[i]) { om *= 0.6; th *= 0.82; }
      else {
        om += dx * 0.05 * R.seed[i];
        om += -th * 0.055;
        om *= 0.9;
        th += om;
      }
      th = clamp(th, -11, 11);
      if (Math.abs(th) < 0.004 && Math.abs(om) < 0.004) { th = 0; om = 0; }
      if (th !== R.th[i] || th !== 0) R.swings[i].style.transform = th === 0 ? "" : "rotate(" + th.toFixed(3) + "deg)";
      R.th[i] = th; R.om[i] = om;
    }
  }

  /* ------------------------------------------------------------ categories */

  var catList = doc.querySelector("[data-cats]");
  var float = doc.querySelector("[data-cat-float]");
  var F = { x: 0, y: 0, tx: 0, ty: 0, r: 0, on: false };
  if (catList) {
    var rows = [], floats = [];
    CATS.forEach(function (c) {
      var ps = P.filter(function (p) { return p.category === c.id; });
      if (!ps.length) return;
      var pick = ps.filter(function (p) { return !p.soldOut; })[0] || ps[0];
      rows.push('<li><a class="cat-row" href="collection.html?category=' + encodeURIComponent(c.id) + '">' +
        '<span class="cat-name">' + esc(c.label) + '</span>' +
        '<span class="cat-end"><span class="cat-count">' + ps.length + (ps.length === 1 ? ' piece' : ' pieces') + '</span>' +
        '<img class="cat-thumb" src="' + src(pick.images[0], true) + '" alt="" loading="lazy"></span>' +
        '</a></li>');
      floats.push('<img src="' + src(pick.images[0], true) + '" alt="" loading="lazy">');
    });
    catList.innerHTML = rows.join("");
    if (float) float.innerHTML = floats.join("");

    if (float && fine && !reduce) {
      var fImgs = float.querySelectorAll("img");
      catList.querySelectorAll(".cat-row").forEach(function (row, i) {
        row.addEventListener("pointerenter", function () {
          fImgs.forEach(function (im, j) { im.classList.toggle("is-on", j === i); });
        });
      });
      catList.addEventListener("pointerenter", function (e) {
        F.on = true; F.x = F.tx = e.clientX; F.y = F.ty = e.clientY; float.classList.add("is-on");
      });
      catList.addEventListener("pointerleave", function () { F.on = false; float.classList.remove("is-on"); });
      catList.addEventListener("pointermove", function (e) { F.tx = e.clientX; F.ty = e.clientY; });
    }
  }

  function renderFloat() {
    if (!float || !F.on) return;
    var nx = lerp(F.x, F.tx, 0.16), ny = lerp(F.y, F.ty, 0.16);
    F.r = lerp(F.r, clamp((nx - F.x) * 0.9, -12, 12), 0.2);
    F.x = nx; F.y = ny;
    var w = float.offsetWidth, h = float.offsetHeight;
    float.style.transform = "translate3d(" + (F.x - w / 2 + 40).toFixed(1) + "px," + (F.y - h / 2).toFixed(1) + "px,0) rotate(" + F.r.toFixed(2) + "deg)";
  }

  /* ----------------------------------------------------------------- crew */

  var crew = doc.querySelector("[data-crew]");
  var crewImg = doc.querySelector("[data-crew-img]");
  var C = { top: 0, h: 0 };
  function renderCrew(sy) {
    if (!crewImg || reduce || vw < 760) return;
    var t = clamp((sy + vh - C.top) / (C.h + vh), 0, 1);
    crewImg.style.setProperty("--cz", (1.1 - 0.1 * t).toFixed(4));
  }

  /* ------------------------------------------------------------- lookbook */

  var look = doc.querySelector("[data-look]");
  var lookCols = doc.querySelector("[data-look-cols]");
  var L = { top: 0, h: 0, cols: [] };
  if (lookCols) {
    var pool = P.slice(12).concat(P.slice(0, 12)).slice(0, 8);
    var cols = [[], [], [], []];
    pool.forEach(function (p, i) {
      var name = p.images[i % 2 === 1 && p.images[1] ? 1 : 0];
      cols[i % 4].push('<a class="look-item" href="' + link(p) + '" data-cursor="View">' +
        '<img src="' + src(name, true) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
        (p.soldOut ? '<span class="ss-tag">Out of stock</span>' : '') +
        '<span class="look-cap">' + esc(p.name) + '</span></a>');
    });
    lookCols.innerHTML = cols.map(function (c) { return '<div class="look-col">' + c.join("") + '</div>'; }).join("");
    L.cols = Array.prototype.slice.call(lookCols.querySelectorAll(".look-col"));
  }
  var lookSpeeds = [-1, 0.55, -1.5, 0.3];
  function renderLook(sy) {
    if (!L.cols.length || reduce) return;
    var t = clamp((sy + vh - L.top) / (L.h + vh), 0, 1) - 0.5;
    var amp = vw < 760 ? 70 : 150;
    for (var i = 0; i < L.cols.length; i++) {
      L.cols[i].style.transform = "translate3d(0," + (t * amp * lookSpeeds[i]).toFixed(1) + "px,0)";
    }
  }

  /* ---------------------------------------------------------------- story */

  var ink = doc.querySelector("[data-ink]");
  var storyButi = doc.querySelector("[data-story-buti]");
  var S = { top: 0, h: 0, words: [], lit: -1 };
  if (ink) {
    ink.innerHTML = ink.textContent.trim().split(/\s+/).map(function (w) {
      return '<span class="w">' + esc(w) + '</span>';
    }).join(" ");
    S.words = Array.prototype.slice.call(ink.querySelectorAll(".w"));
    if (reduce) S.words.forEach(function (w) { w.classList.add("is-in"); });
  }
  function renderStory(sy) {
    if (!S.words.length || reduce) return;
    var t = clamp((sy + vh * 0.82 - S.top) / (S.h + vh * 0.2), 0, 1);
    var n = Math.round(t * S.words.length * 1.15);
    if (n === S.lit) return;
    S.lit = n;
    for (var i = 0; i < S.words.length; i++) S.words[i].classList.toggle("is-in", i < n);
  }

  /* ----------------------------------------------------------------- chat */

  var chat = doc.querySelector("[data-chat]");
  var chatBody = doc.querySelector("[data-chat-body]");
  if (chat && chatBody) {
    var picks = P.filter(function (p) { return !p.soldOut; }).slice(0, 2);
    var sizes = ["L", "M"];
    var total = picks.reduce(function (s, p) { return s + p.price; }, 0);
    var msg = "Hi Chulbuli, I'd like to order:\n" +
      picks.map(function (p, i) { return p.name + ", size " + sizes[i]; }).join("\n") +
      "\nTotal " + money(total);
    var reply = "Both are in stock. Sending UPI details now, and it ships tomorrow.";

    var run = function () {
      if (reduce) {
        chatBody.innerHTML = '<div class="bub bub--me">' + esc(msg) + '</div><div class="bub bub--them">' + esc(reply) + '</div>';
        return;
      }
      var me = doc.createElement("div");
      me.className = "bub bub--me";
      chatBody.appendChild(me);
      var i = 0;
      var step = function () {
        i += 2;
        me.innerHTML = esc(msg.slice(0, i)) + '<span class="caret"></span>';
        if (i < msg.length) setTimeout(step, 22);
        else {
          me.textContent = msg;
          setTimeout(function () {
            var typing = doc.createElement("div");
            typing.className = "bub bub--them bub--typing";
            typing.innerHTML = "<i></i><i></i><i></i>";
            chatBody.appendChild(typing);
            setTimeout(function () {
              typing.className = "bub bub--them";
              typing.textContent = reply;
            }, 1400);
          }, 500);
        }
      };
      setTimeout(step, 300);
    };

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); run(); }
      }, { threshold: 0.45 });
      io.observe(chat);
    } else run();
  }

  /* ------------------------------------------------------------ magnetic */

  if (fine && !reduce) {
    doc.querySelectorAll(".mag").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.28;
        var y = (e.clientY - r.top - r.height / 2) * 0.4;
        el.style.transition = "background .45s, color .45s, transform .2s";
        el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "";
        el.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------- measure + loop */

  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    if (H) { H.top = pageTop(hero); H.height = hero.offsetHeight; H.p = -1; }
    measureRack();
    if (crew) { C.top = pageTop(crew); C.h = crew.offsetHeight; }
    if (look) { L.top = pageTop(look); L.h = look.offsetHeight; }
    if (ink) { S.top = pageTop(ink); S.h = ink.offsetHeight; S.lit = -1; }
    if (mqTrack) mqHalf = mqTrack.scrollWidth / 2;
  }

  var lastY = window.scrollY, vel = 0, lastT = 0;
  function frame(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    var sy = window.scrollY;
    vel = lerp(vel, sy - lastY, 0.2); lastY = sy;

    renderHero(sy);
    renderHead(sy);
    renderRack(sy);
    renderFloat();
    renderCrew(sy);
    renderLook(sy);
    renderStory(sy);

    if (mqTrack && mqHalf && !reduce) {
      mqX -= (0.045 + Math.min(Math.abs(vel), 80) * 0.012) * dt;
      if (mqX <= -mqHalf) mqX += mqHalf;
      mqTrack.style.transform = "translate3d(" + mqX.toFixed(1) + "px,0,0)";
      var spin = (mqX * 0.6).toFixed(1) + "deg";
      for (var i = 0; i < mqButis.length; i++) mqButis[i].style.setProperty("--spin", spin);
    }
    if (storyButi && !reduce) storyButi.style.setProperty("--spin", (sy * 0.08).toFixed(1) + "deg");

    requestAnimationFrame(frame);
  }

  measure();
  window.addEventListener("resize", function () { measure(); });
  window.addEventListener("load", measure);
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function () { measure(); });
    ro.observe(doc.querySelector("main") || doc.body);
  }
  requestAnimationFrame(frame);
})();

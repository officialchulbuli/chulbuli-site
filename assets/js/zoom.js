/* ==========================================================================
   CHULBULI — PHOTO ZOOM on the product page
   Tap or click any product photo to open it full screen.
   Computer: click to zoom in where you clicked, move the mouse to look around.
   Phone: pinch or double-tap to zoom, drag to look around, swipe for the next
   photo, swipe down to close. Loaded on every page by theme.js.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__chulbuliZoom) return;
  window.__chulbuliZoom = true;

  var SEL = ".pdp__gallery img";
  var css =
    SEL + "{cursor:zoom-in}" +
    ".zm{position:fixed;inset:0;z-index:400;background:rgba(18,11,5,.96);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .35s cubic-bezier(.4,0,.2,1);touch-action:none;-webkit-user-select:none;user-select:none}" +
    ".zm.is-on{opacity:1}" +
    ".zm-stage{position:absolute;inset:0;overflow:hidden}" +
    ".zm-img{position:absolute;left:50%;top:50%;max-width:100vw;max-height:100svh;max-height:100vh;object-fit:contain;transform-origin:0 0;will-change:transform;-webkit-user-drag:none;cursor:zoom-in}" +
    ".zm.is-zoomed .zm-img{cursor:zoom-out}" +
    ".zm-btn{position:absolute;z-index:2;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:rgba(245,240,232,.12);color:#F5F0E8;border:0;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background .3s}" +
    ".zm-btn:hover{background:rgba(245,240,232,.24)}" +
    ".zm-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}" +
    ".zm-close{top:max(16px,env(safe-area-inset-top));right:16px}" +
    ".zm-prev{left:16px;top:50%;margin-top:-24px}.zm-next{right:16px;top:50%;margin-top:-24px}" +
    ".zm-count{position:absolute;z-index:2;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);color:rgba(245,240,232,.8);font:500 .86rem/1 'Hanken Grotesk',system-ui,sans-serif;letter-spacing:.04em}" +
    ".zm-hint{position:absolute;z-index:2;left:50%;top:max(28px,env(safe-area-inset-top));transform:translateX(-50%);color:rgba(245,240,232,.7);font:400 .82rem/1 'Hanken Grotesk',system-ui,sans-serif;transition:opacity .5s;pointer-events:none;white-space:nowrap}" +
    ".zm.is-zoomed .zm-hint{opacity:0}" +
    "@media (hover:none),(pointer:coarse){.zm-prev,.zm-next{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.zm{transition:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var I = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'
  };
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var MAX = 4;

  var box, stage, img, count, list = [], idx = 0, lastFocus = null;
  var s = 1, tx = 0, ty = 0, bw = 0, bh = 0;           // scale, pan, base size
  var pointers = {}, pinch = null, pan = null, swipe = null, lastTap = 0;

  function full(src) { return src.replace(/-sm\.webp(\?.*)?$/, ".webp"); }

  function build() {
    box = document.createElement("div");
    box.className = "zm"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Photo viewer");
    box.innerHTML = '<div class="zm-stage"><img class="zm-img" alt=""></div>' +
      '<p class="zm-hint">' + (fine ? "Click to zoom" : "Pinch or double-tap to zoom") + '</p>' +
      '<button class="zm-btn zm-close" type="button" aria-label="Close">' + I.x + '</button>' +
      '<button class="zm-btn zm-prev" type="button" aria-label="Previous photo">' + I.l + '</button>' +
      '<button class="zm-btn zm-next" type="button" aria-label="Next photo">' + I.r + '</button>' +
      '<p class="zm-count" aria-live="polite"></p>';
    document.body.appendChild(box);
    stage = box.querySelector(".zm-stage"); img = box.querySelector(".zm-img"); count = box.querySelector(".zm-count");
    box.querySelector(".zm-close").addEventListener("click", close);
    box.querySelector(".zm-prev").addEventListener("click", function () { go(-1); });
    box.querySelector(".zm-next").addEventListener("click", function () { go(1); });
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", wheel, { passive: false });
    img.addEventListener("load", fit);
    window.addEventListener("resize", function () { if (box.classList.contains("is-on")) fit(); });
  }

  function apply(anim) {
    img.style.transition = anim ? "transform .35s cubic-bezier(.22,1,.36,1)" : "none";
    img.style.transform = "translate3d(" + tx + "px," + ty + "px,0) scale(" + s + ")";
    box.classList.toggle("is-zoomed", s > 1.01);
  }
  function fit() {
    var vw = innerWidth, vh = innerHeight;
    var nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
    var k = Math.min(vw / nw, vh / nh);
    bw = nw * k; bh = nh * k;
    img.style.width = bw + "px"; img.style.height = bh + "px";
    img.style.left = "0"; img.style.top = "0";
    s = 1; tx = (vw - bw) / 2; ty = (vh - bh) / 2; apply(false);
  }
  function clampPan() {
    var vw = innerWidth, vh = innerHeight, w = bw * s, h = bh * s;
    tx = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, tx));
    ty = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, ty));
  }
  function zoomAt(ns, cx, cy, anim) {
    ns = Math.max(1, Math.min(MAX, ns));
    tx = cx - (cx - tx) * (ns / s); ty = cy - (cy - ty) * (ns / s); s = ns;
    clampPan(); apply(anim);
  }

  function show(i) {
    idx = (i + list.length) % list.length;
    img.src = full(list[idx].currentSrc || list[idx].src);
    img.alt = list[idx].alt || "";
    count.textContent = list.length > 1 ? (idx + 1) + " / " + list.length : "";
    box.querySelector(".zm-prev").style.display = box.querySelector(".zm-next").style.display = list.length > 1 ? "" : "none";
    if (img.complete) fit();
  }
  function go(d) { if (list.length > 1) show(idx + d); }

  function open(target) {
    if (!box) build();
    var gal = target.closest(".pdp__gallery");
    list = Array.prototype.slice.call(gal.querySelectorAll("img"));
    lastFocus = document.activeElement;
    document.documentElement.style.overflow = "hidden";
    box.style.display = "flex";
    show(list.indexOf(target));
    requestAnimationFrame(function () { box.classList.add("is-on"); });
    box.querySelector(".zm-close").focus({ preventScroll: true });
  }
  function close() {
    box.classList.remove("is-on");
    document.documentElement.style.overflow = "";
    setTimeout(function () { box.style.display = "none"; }, 350);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function down(e) {
    if (e.target.closest(".zm-btn")) return;
    stage.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      pan = swipe = null;
    } else if (ids.length === 1) {
      pan = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, moved: false, t: Date.now() };
      swipe = s <= 1.01 ? { x: e.clientX, y: e.clientY } : null;
    }
  }
  function move(e) {
    if (!pointers[e.pointerId]) {
      if (fine && s > 1.01 && e.pointerType === "mouse") follow(e);
      return;
    }
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (pinch && ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(pinch.s * d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2, false);
      return;
    }
    if (!pan) return;
    var dx = e.clientX - pan.x, dy = e.clientY - pan.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) pan.moved = true;
    if (s > 1.01) {
      if (e.pointerType === "mouse") { follow(e); return; }
      tx = pan.tx + dx; ty = pan.ty + dy; clampPan(); apply(false);
    } else if (swipe && e.pointerType !== "mouse") {
      img.style.transition = "none";
      var goingDown = Math.max(0, dy) > Math.abs(dx);
      img.style.transform = "translate3d(" + (tx + (goingDown ? 0 : dx)) + "px," + (ty + (goingDown ? dy : 0)) + "px,0) scale(1)";
      box.style.opacity = goingDown ? String(Math.max(.4, 1 - dy / 500)) : "";
    }
  }
  function follow(e) {
    // mouse look-around while zoomed: the photo follows the pointer
    var vw = innerWidth, vh = innerHeight, w = bw * s, h = bh * s;
    tx = w > vw ? -(e.clientX / vw) * (w - vw) : (vw - w) / 2;
    ty = h > vh ? -(e.clientY / vh) * (h - vh) : (vh - h) / 2;
    apply(false);
  }
  function up(e) {
    var p = pointers[e.pointerId]; delete pointers[e.pointerId];
    if (pinch) { if (Object.keys(pointers).length < 2) { pinch = null; if (s < 1.05) { fit(); } } return; }
    if (!pan || !p) return;
    var dx = e.clientX - pan.x, dy = e.clientY - pan.y, moved = pan.moved;
    var wasSwipe = swipe; pan = swipe = null;
    box.style.opacity = "";
    if (wasSwipe && moved && e.pointerType !== "mouse") {
      if (dy > 110 && dy > Math.abs(dx)) { close(); return; }
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
      apply(true); return;
    }
    if (moved) return;
    var now = Date.now();
    if (e.pointerType === "mouse") {
      if (s > 1.01) { s = 1; fit(); }
      else { zoomAt(2.6, e.clientX, e.clientY, true); }
      return;
    }
    if (now - lastTap < 300) {            // double tap
      lastTap = 0;
      if (s > 1.01) { fit(); apply(true); } else zoomAt(2.6, e.clientX, e.clientY, true);
    } else {
      lastTap = now;
    }
  }
  function wheel(e) {
    e.preventDefault();
    zoomAt(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY, false);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(SEL);
    if (!t) return;
    e.preventDefault();
    open(t);
  });
  document.addEventListener("keydown", function (e) {
    if (!box || !box.classList.contains("is-on")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
  });
})();

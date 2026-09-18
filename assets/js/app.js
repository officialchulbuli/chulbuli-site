/* ==========================================================================
   CHULBULI — behaviour (v2)
   Edit products.js to change the catalogue. This file is the machinery.
   ========================================================================== */

const rupees = (n) => "₹" + n.toLocaleString("en-IN");
const img = (n, sm) => `assets/img/${n}${sm ? "-sm" : ""}.webp`;
const byId = (id) => PRODUCTS.find((p) => p.id === id);
const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------------------- seamless nav */
/* Browsers with the View Transitions API cross-fade natively (the CSS
   handles it). Everywhere else we fade the body out before navigating so
   there is never a white flash between pages. */

function initNav() {
  const supportsVT = "startViewTransition" in document;
  if (supportsVT || RM) return;
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    const url = a.getAttribute("href");
    if (!url || a.target === "_blank" || url.startsWith("http") || url.startsWith("#") || url.startsWith("mailto") || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    document.body.setAttribute("data-leaving", "true");
    setTimeout(() => (location.href = url), 240);
  });
  window.addEventListener("pageshow", () => document.body.removeAttribute("data-leaving"));
}

/* ------------------------------------------------------------- header */

function initHeader() {
  const head = document.querySelector(".masthead");
  const hero = document.querySelector(".hero");
  if (head) {
    if (!hero) head.setAttribute("data-stuck", "true");
    if (hero) head.setAttribute("data-over", "dark");
    const onScroll = () => {
      if (!hero) return;
      const past = window.scrollY > hero.offsetHeight - 90;
      head.setAttribute("data-stuck", String(past));
      if (hero) head.setAttribute("data-over", past ? "light" : "dark");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const toggle = document.querySelector(".menu-toggle");
  toggle?.addEventListener("click", () => {
    const open = document.body.getAttribute("data-menu") === "open";
    document.body.setAttribute("data-menu", open ? "closed" : "open");
    toggle.setAttribute("aria-expanded", String(!open));
  });

  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a, .menu a").forEach((a) => {
    if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  });
}

/* ------------------------------------------------------------ reveals */

let io;
function initReveals() {
  const items = document.querySelectorAll("[data-reveal]:not([data-shown]), .mask:not([data-shown])");
  if (RM || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.setAttribute("data-shown", "true"));
    return;
  }
  io = io || new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute("data-shown", "true"); io.unobserve(e.target); }
    }),
    { rootMargin: "0px 0px -60px 0px", threshold: 0 }
  );
  items.forEach((el) => io.observe(el));
}

/* ----------------------------------------------------------- parallax */

function initParallax() {
  const media = document.querySelector(".hero__media");
  if (!media || RM || window.matchMedia("(pointer: coarse)").matches) return;
  let raf;
  const run = () => {
    media.style.setProperty("--py", `-${Math.min(window.scrollY, innerHeight) * 0.2}px`);
    raf = null;
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
}

/* ------------------------------------------------------------- cursor */

function initCursor() {
  if (RM || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const dot = Object.assign(document.createElement("div"), { className: "cursor", textContent: "View" });
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; });
  (function loop() {
    cx += (tx - cx) * .17; cy += (ty - cy) * .17;
    dot.style.setProperty("--x", cx + "px");
    dot.style.setProperty("--y", cy + "px");
    requestAnimationFrame(loop);
  })();
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest("[data-cursor]");
    dot.setAttribute("data-on", String(!!t));
    if (t) dot.textContent = t.getAttribute("data-cursor") || "View";
  });
}

/* ---------------------------------------------------------------- bag */

const Bag = {
  key: "chulbuli-bag",
  read() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch { return []; } },
  write(v) { try { localStorage.setItem(this.key, JSON.stringify(v)); } catch {} renderBag(); },
  add(id, size) {
    const items = this.read();
    if (items.some((i) => i.id === id && i.size === size)) return toast("Already in your bag");
    items.push({ id, size });
    this.write(items);
    toast("Added to bag");
    openDrawer();
  },
  remove(i) { const v = this.read(); v.splice(i, 1); this.write(v); },
  total() { return this.read().reduce((s, i) => s + (byId(i.id)?.price || 0), 0); },
};

function waLink() {
  let t = "Hi Chulbuli, I would like to order:\n\n";
  Bag.read().forEach((i, n) => {
    const p = byId(i.id);
    if (p) t += `${n + 1}. ${p.name} — size ${i.size} — ${rupees(p.price)}\n`;
  });
  t += `\nTotal: ${rupees(Bag.total())}\n\nPlease confirm availability and share payment details.`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
}

function renderBag() {
  const items = Bag.read();
  document.querySelectorAll(".bag-btn__count").forEach((el) => {
    el.textContent = items.length;
    el.setAttribute("data-has", String(items.length > 0));
  });
  const list = document.querySelector("#bagDrawer .drawer__list");
  const foot = document.querySelector("#bagDrawer .drawer__foot");
  if (!list) return;

  if (!items.length) {
    list.innerHTML = `<p class="empty">Nothing here yet. Add a few pieces and we will turn them into one WhatsApp message.</p>`;
    foot.innerHTML = `<a class="btn" style="width:100%" href="collection.html">Browse the collection</a>`;
    return;
  }

  list.innerHTML = items.map((i, n) => {
    const p = byId(i.id);
    return p ? `<div class="bag-item">
      <img src="${img(p.images[0], true)}" alt="" loading="lazy">
      <div>
        <div class="bag-item__name">${p.name}</div>
        <div class="bag-item__meta">Size ${i.size} · ${rupees(p.price)}</div>
      </div>
      <button class="bag-item__remove" data-remove="${n}" aria-label="Remove ${p.name}">Remove</button>
    </div>` : "";
  }).join("");

  foot.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:.92rem">
      <span style="color:var(--ink-soft)">${items.length} piece${items.length > 1 ? "s" : ""}</span>
      <span>${rupees(Bag.total())}</span>
    </div>
    <a class="btn" style="width:100%" href="${waLink()}" target="_blank" rel="noopener">Send order on WhatsApp</a>
    <p style="font-size:.72rem;color:var(--ink-soft);margin:11px 0 0;text-align:center">
      We confirm availability, then share UPI details. Prepaid only.
    </p>`;

  list.querySelectorAll("[data-remove]").forEach((b) =>
    b.addEventListener("click", () => Bag.remove(+b.dataset.remove))
  );
}

const openPanel = (el) => {
  if (!el) return;
  document.querySelectorAll(".drawer[data-open]").forEach((d) => d.removeAttribute("data-open"));
  el.setAttribute("data-open", "true");
  document.querySelector(".scrim")?.setAttribute("data-open", "true");
};
const closePanels = () => {
  document.querySelectorAll(".drawer[data-open]").forEach((d) => d.removeAttribute("data-open"));
  document.querySelector(".scrim")?.removeAttribute("data-open");
};
const openDrawer = () => openPanel(document.querySelector("#bagDrawer"));
const closeDrawer = closePanels;

let tt;
function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = Object.assign(document.createElement("div"), { className: "toast" });
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.setAttribute("data-open", "true");
  clearTimeout(tt);
  tt = setTimeout(() => t.removeAttribute("data-open"), 2300);
}

function initDrawer() {
  document.querySelectorAll("[data-open-bag]").forEach((b) => b.addEventListener("click", openDrawer));
  document.querySelectorAll("[data-close-panel]").forEach((b) => b.addEventListener("click", closePanels));
  document.querySelector(".scrim")?.addEventListener("click", closePanels);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closePanels(); document.body.setAttribute("data-menu", "closed"); }
  });
  renderBag();
}

/* --------------------------------------------------------------- cards */

const HOVER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function cardHTML(p) {
  const b = p.images[1] || p.images[0];
  return `<a class="card" href="product.html?id=${p.id}" data-cursor="View">
    <div class="card__media">
      <img src="${img(p.images[0], true)}" alt="${p.name}" loading="lazy" width="560" height="700">
      ${HOVER ? `<img src="${img(b, true)}" alt="" aria-hidden="true" loading="lazy" width="560" height="700">` : ""}
      ${p.soldOut ? `<span class="card__tag">Ask availability</span>` : ""}
    </div>
    <div class="card__body">
      <div class="card__name">${p.name}</div>
      <div class="card__price">${rupees(p.price)}</div>
    </div>
  </a>`;
}

function paintGrid(el, list) {
  el.innerHTML = list.map(cardHTML).join("");
  el.querySelectorAll(".card").forEach((c, n) => {
    c.setAttribute("data-reveal", "");
    c.style.setProperty("--delay", Math.min(n, 6) * 60 + "ms");
  });
  initReveals();
}

/* ---------------------------------------------------------- collection */

function initCollection() {
  const grid = document.querySelector("[data-grid]");
  if (!grid) return;
  const s = { category: "all", occasion: "all", colour: "all", size: "all" };
  const q = new URLSearchParams(location.search).get("category");
  if (q) s.category = q;

  const paint = () => {
    const list = PRODUCTS.filter((p) =>
      (s.category === "all" || p.category === s.category) &&
      (s.occasion === "all" || p.occasion === s.occasion) &&
      (s.colour === "all" || p.colour === s.colour) &&
      (s.size === "all" || p.sizes.includes(s.size))
    );
    const c = document.querySelector("[data-count]");
    if (c) c.textContent = `${list.length} piece${list.length === 1 ? "" : "s"}`;

    const activeCount = Object.values(s).filter((v) => v !== "all").length;
    const dot = document.querySelector("[data-active-count]");
    if (dot) { dot.textContent = activeCount; dot.setAttribute("data-has", String(activeCount > 0)); }
    const showBtn = document.querySelector("[data-show-results]");
    if (showBtn) showBtn.textContent = list.length ? `Show ${list.length} piece${list.length === 1 ? "" : "s"}` : "Show results";

    if (!list.length) {
      grid.innerHTML = `<p class="empty" style="grid-column:1/-1">Nothing matches that yet. Clear a filter, or message us and we will look through the rack for you.</p>`;
      return;
    }
    paintGrid(grid, list);
  };

  document.querySelectorAll("[data-filter]").forEach((btn) => {
    const [k, v] = btn.dataset.filter.split(":");
    if (s[k] === v) btn.setAttribute("aria-pressed", "true");
    btn.addEventListener("click", () => {
      s[k] = s[k] === v ? "all" : v;
      document.querySelectorAll(`[data-filter^="${k}:"]`).forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.filter === `${k}:${s[k]}`))
      );
      paint();
    });
  });

  document.querySelector("[data-open-filters]")?.addEventListener("click", () =>
    openPanel(document.querySelector("#filterDrawer"))
  );
  document.querySelector("[data-clear-filters]")?.addEventListener("click", () => {
    Object.keys(s).forEach((k) => (s[k] = "all"));
    document.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    paint();
  });

  paint();
}

/* ------------------------------------------------------------- product */

function initProduct() {
  const root = document.querySelector("[data-product]");
  if (!root) return;
  const p = byId(new URLSearchParams(location.search).get("id")) || PRODUCTS[0];
  document.title = `${p.name} — Chulbuli`;
  let size = null;

  root.innerHTML = `
    <div>
      <div class="pdp__gallery bleed" data-gallery>
        ${p.images.map((n, i) =>
          `<img src="${img(n, i > 0)}" alt="${p.name}${i ? " detail" : ""}" loading="${i ? "lazy" : "eager"}" width="1200" height="1500">`
        ).join("")}
      </div>
      <div class="dots" aria-hidden="true">${p.images.map((_, i) => `<i${i ? "" : ' data-on="true"'}></i>`).join("")}</div>
    </div>

    <div class="pdp__info">
      <p class="eyebrow">${CATEGORIES.find((c) => c.id === p.category)?.label || ""}</p>
      <h1 class="d3" style="margin-top:10px">${p.name}</h1>
      <p class="pdp__price">${rupees(p.price)}</p>
      <p class="lede" style="margin-top:18px">${p.note}</p>

      ${p.soldOut ? `<div class="notice">Out of stock right now. Message us and we will tell you the moment it is back, or show you something close.</div>` : ""}

      <dl class="spec">
        <dt>Colour</dt><dd style="text-transform:capitalize">${p.colour}</dd>
        <dt>Care</dt><dd>Hand wash cold, separately, first wash. Dry in shade.</dd>
      </dl>

      <div style="margin-top:28px">
        <p class="eyebrow">Choose a size</p>
        <div class="size-row" role="group" aria-label="Size">
          ${p.sizes.map((x) => `<button class="size-chip" data-size="${x}" aria-pressed="false">${x}</button>`).join("")}
        </div>
      </div>

      <div style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap" data-desktop-actions>
        <button class="btn" data-add disabled>Add to bag</button>
        <a class="btn btn--quiet" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Chulbuli, I have a question about the ${p.name}.`)}" target="_blank" rel="noopener">Ask about this</a>
      </div>

      <div style="margin-top:40px">
        <details class="acc" open>
          <summary>Size chart, in inches</summary>
          <div>
            <table class="table">
              <thead><tr><th>Size</th><th>Bust</th><th>Waist</th><th>Length</th></tr></thead>
              <tbody>${SIZE_CHART.map((r) => `<tr><td>${r.size}</td><td>${r.bust}"</td><td>${r.waist}"</td><td>${r.length}"</td></tr>`).join("")}</tbody>
            </table>
            <p style="font-size:.8rem;color:var(--ink-soft);margin-top:14px">
              Garment measurements, not body measurements. Measure a kurta you already own and match it here.
              Between two sizes, take the larger one.
            </p>
          </div>
        </details>
        <details class="acc">
          <summary>How ordering works</summary>
          <div style="font-size:.92rem;color:var(--ink-soft)">
            Add what you like to the bag, then send it to us on WhatsApp in one message. We confirm stock,
            share UPI details, and ship through Shiprocket once payment is in. Prepaid only, no cash on delivery.
          </div>
        </details>
        <details class="acc">
          <summary>Returns and exchanges</summary>
          <div style="font-size:.92rem;color:var(--ink-soft)">
            We do not take returns or exchanges. Every piece is photographed as it is and measured before it ships.
            Please check the size chart, and message us before ordering if anything is unclear.
          </div>
        </details>
      </div>
    </div>`;

  /* swipe gallery dots */
  const gal = root.querySelector("[data-gallery]");
  const dots = root.querySelectorAll(".dots i");
  gal.addEventListener("scroll", () => {
    const i = Math.round(gal.scrollLeft / gal.clientWidth);
    dots.forEach((d, n) => d.toggleAttribute("data-on", n === i));
  }, { passive: true });

  /* sticky buy bar on mobile */
  const bar = document.querySelector(".buybar");
  if (bar) {
    bar.querySelector("[data-bar-price]").textContent = rupees(p.price);
    const actions = root.querySelector("[data-desktop-actions]");
    let past = false;
    const sync = () => bar.setAttribute("data-on", String(past && window.scrollY > 320));
    new IntersectionObserver(([e]) => { past = !e.isIntersecting; sync(); },
      { rootMargin: "-120px 0px 0px 0px" }).observe(actions);
    addEventListener("scroll", sync, { passive: true });
  }

  const add = root.querySelector("[data-add]");
  const barAdd = bar?.querySelector("[data-bar-add]");
  root.querySelectorAll("[data-size]").forEach((b) =>
    b.addEventListener("click", () => {
      size = b.dataset.size;
      root.querySelectorAll("[data-size]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      add.disabled = false;
      if (barAdd) barAdd.disabled = false;
    })
  );
  const doAdd = () => size ? Bag.add(p.id, size) : (root.querySelector("[data-size]").scrollIntoView({ block: "center" }), toast("Pick a size first"));
  add.addEventListener("click", doAdd);
  barAdd?.addEventListener("click", doAdd);

  const rel = document.querySelector("[data-related]");
  if (rel) paintGrid(rel, PRODUCTS.filter((x) => x.id !== p.id).slice(0, 4));
  initReveals();
}

/* ---------------------------------------------------------------- home */

function initHome() {
  const f = document.querySelector("[data-featured]");
  if (f) paintGrid(f, PRODUCTS.slice(0, 4));
  const r = document.querySelector("[data-rail]");
  if (r) r.innerHTML = PRODUCTS.slice(4).concat(PRODUCTS.slice(0, 2)).map(cardHTML).join("");
}

/* ---------------------------------------------------------------- boot */

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initHeader();
  initHome();
  initCollection();
  initProduct();
  initDrawer();
  initReveals();
  initParallax();
  initCursor();
});

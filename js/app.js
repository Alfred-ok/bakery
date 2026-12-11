/* ==========================================================
   Hearth & Hen — shared storefront code
   Catalogue, cart store (localStorage), header/footer,
   cart drawer, product modal, toasts.
   ========================================================== */

const STORE = {
  name: "Hearth & Hen",
  tagline: "Artisan Bread",
  phone: "+1 555 018 2733",
  email: "hello@hearthandhen.example",
  currency: "USD",
  taxRate: 0.05,
  freeDeliveryOver: 40,
};

const CATEGORIES = {
  daily: "Daily items",
  pastry: "Pastry",
  specialty: "Specialty",
};

const PRODUCTS = [
  {
    id: "country-sourdough", name: "Country Sourdough", price: 5.0, weight: "800g", category: "daily",
    badge: null, favourite: true, img: "images/country-sourdough.jpg",
    ingredients: "organic unbleached wheat flour, whole wheat flour, filtered water, sourdough starter, sea salt",
    desc: "Our everyday loaf. A 36-hour cold ferment gives an open, glossy crumb, a gentle tang and a deep, crackling crust from the wood-fired hearth.",
    tags: ["Vegan", "Dairy-free", "Long ferment"],
  },
  {
    id: "seeded-multigrain", name: "Seeded Multigrain", price: 6.0, weight: "750g", category: "specialty",
    badge: "New", favourite: true, img: "images/seeded-multigrain.jpg",
    ingredients: "organic whole grain flour, filtered water, rolled oats, flax, sunflower & sesame seeds, millet, yeast, salt",
    desc: "A hearty oval loaf rolled in oats and seeds. Nutty, moist and perfect toasted with butter and honey.",
    tags: ["Vegan", "High fibre"],
  },
  {
    id: "four-seed-whole-wheat", name: "Four Seed Whole Wheat", price: 5.0, weight: "420g", category: "specialty",
    badge: "Hit", favourite: true, img: "images/four-seed-whole-wheat.jpg",
    ingredients: "stone-ground whole wheat, filtered water, pumpkin, sunflower, flax & poppy seeds, sourdough starter, salt",
    desc: "Stone-ground whole wheat packed with four kinds of seeds. Dense, wholesome and full of flavour.",
    tags: ["Vegan", "Whole grain"],
  },
  {
    id: "sesame-bagel", name: "Bagel Sesame", price: 3.0, weight: "2 × 100g", category: "daily",
    badge: null, favourite: true, img: "images/sesame-bagel.jpg",
    ingredients: "organic wheat flour, filtered water, malt, sesame seeds, yeast, salt",
    desc: "Kettle-boiled, then baked on the hearth for a shiny, chewy crust. Generously coated in toasted sesame. Sold in pairs.",
    tags: ["Vegan", "Pair"],
  },
  {
    id: "multigrain-bagel", name: "Bagel Multigrain", price: 3.0, weight: "2 × 100g", category: "daily",
    badge: null, favourite: true, img: "images/multigrain-bagel.jpg",
    ingredients: "organic wheat & rye flour, filtered water, malt, sunflower, flax, poppy & sesame seeds, yeast, salt",
    desc: "Our classic chewy bagel with a crunchy multigrain crust of sunflower, flax, poppy and sesame. Sold in pairs.",
    tags: ["Vegan", "Pair"],
  },
  {
    id: "strawberry-puff", name: "Strawberry Puff Pastry", price: 6.0, weight: "130g", category: "pastry",
    badge: null, favourite: true, img: "images/strawberry-puff.jpg",
    ingredients: "butter puff pastry, vanilla pastry cream, fresh strawberries, mint, icing sugar",
    desc: "Flaky all-butter pastry filled with vanilla bean cream and topped with fresh strawberries. Best enjoyed the same day.",
    tags: ["Vegetarian", "Seasonal"],
  },
  {
    id: "french-baguette", name: "French Baguette", price: 4.0, weight: "280g", category: "daily",
    badge: null, favourite: true, img: "images/french-baguette.jpg",
    ingredients: "French-style wheat flour, filtered water, poolish, sea salt, a pinch of yeast",
    desc: "Thin, crackly crust and a light, creamy crumb. Baked several times a day so it is always fresh.",
    tags: ["Vegan", "Baked twice daily"],
  },
  {
    id: "pecan-cinnamon-swirl", name: "Pecan Cinnamon Swirl", price: 4.5, weight: "120g", category: "pastry",
    badge: "New", favourite: true, img: "images/pecan-cinnamon-swirl.jpg",
    ingredients: "laminated butter dough, brown sugar, Ceylon cinnamon, toasted pecans, vanilla glaze",
    desc: "Buttery laminated dough rolled with cinnamon sugar, finished with toasted pecans and a drizzle of vanilla glaze.",
    tags: ["Vegetarian", "Contains nuts"],
  },
  {
    id: "pain-au-chocolat", name: "Pain au Chocolat", price: 3.75, weight: "90g", category: "pastry",
    badge: "Hit", favourite: false, img: "images/pain-au-chocolat.jpg",
    ingredients: "laminated butter dough, 70% dark chocolate batons, egg wash, icing sugar",
    desc: "Three days in the making: crisp, honeycombed layers wrapped around two batons of dark chocolate.",
    tags: ["Vegetarian"],
  },
  {
    id: "cranberry-walnut", name: "Cranberry Walnut Loaf", price: 8.0, weight: "700g", category: "specialty",
    badge: "New", favourite: false, img: "images/cranberry-walnut.jpg",
    ingredients: "organic wheat & rye flour, filtered water, dried cranberries, toasted walnuts, sourdough starter, salt",
    desc: "A festive sourdough studded with tart cranberries and toasted walnuts. Wonderful with cheese.",
    tags: ["Vegan", "Contains nuts"],
  },
];

const PROMOS = {
  BREAD10: { type: "percent", value: 10, label: "10% off your order" },
  FIRSTLOAF: { type: "fixed", value: 5, min: 20, label: "$5 off orders over $20" },
  FREESHIP: { type: "ship", label: "Free delivery" },
};

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(2);
const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICON = {
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
  oven: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M11 6.5h.01"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m3 11 9-7 9 7v9H3z"/><path d="M10 20v-6h4v6"/></svg>',
};

/* ---------- Cart store ---------- */
const Cart = {
  KEY: "hh_cart_v1",
  items() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY)) || [];
      return raw.filter((i) => getProduct(i.id) && i.qty > 0);
    } catch {
      return [];
    }
  },
  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("cart:change"));
  },
  add(id, qty = 1) {
    const items = this.items();
    const found = items.find((i) => i.id === id);
    if (found) found.qty = Math.min(found.qty + qty, 99);
    else items.push({ id, qty });
    this.save(items);
  },
  set(id, qty) {
    let items = this.items();
    if (qty <= 0) items = items.filter((i) => i.id !== id);
    else items.forEach((i) => i.id === id && (i.qty = Math.min(qty, 99)));
    this.save(items);
  },
  remove(id) { this.set(id, 0); },
  clear() { this.save([]); },
  qtyOf(id) { return this.items().find((i) => i.id === id)?.qty || 0; },
  count() { return this.items().reduce((s, i) => s + i.qty, 0); },
  subtotal() { return this.items().reduce((s, i) => s + getProduct(i.id).price * i.qty, 0); },
  lines() { return this.items().map((i) => ({ ...getProduct(i.id), qty: i.qty, line: getProduct(i.id).price * i.qty })); },
};

/* ---------- Orders store ---------- */
const Orders = {
  KEY: "hh_orders_v1",
  all() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; }
  },
  get(id) { return this.all().find((o) => o.id === id); },
  save(order) {
    const all = this.all().filter((o) => o.id !== order.id);
    all.unshift(order);
    localStorage.setItem(this.KEY, JSON.stringify(all.slice(0, 20)));
  },
};

/* ---------- Layout: header & footer ---------- */
function renderHeader() {
  const el = $("#site-header");
  if (!el) return;
  const page = document.body.dataset.page;
  el.className = "site-header";
  el.innerHTML = `
    <div class="demo-ribbon">Demo store: no real payments are taken. Use test card <b>4242 4242 4242 4242</b>.</div>
    <div class="wrap nav">
      <a href="index.html" class="brand" aria-label="${STORE.name} home">
        <img src="images/logo.png" alt="" width="52" height="48">
        <span class="brand-name">${STORE.name}<small>${STORE.tagline}</small></span>
      </a>
      <span class="nav-phone">${STORE.phone}</span>
      <nav class="nav-links" id="nav-links" aria-label="Main">
        <a href="shop.html" class="${page === "shop" ? "active" : ""}">Shop</a>
        <a href="index.html#about">About us</a>
        <a href="index.html#delivery">Delivery</a>
        <a href="index.html#locations">Locations</a>
        <a href="index.html#contact">Contact</a>
        <a href="order.html" class="${page === "order" ? "active" : ""}">Track order</a>
      </nav>
      <div class="nav-right">
        <button class="cart-btn" id="cart-open" aria-label="Open cart">
          ${ICON.cart}<span class="cart-count" id="cart-count">0</span>
        </button>
        <button class="menu-toggle" id="menu-toggle" aria-label="Menu" aria-expanded="false">${ICON.menu}</button>
      </div>
    </div>`;

  const links = $("#nav-links");
  const toggle = $("#menu-toggle");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", (e) => e.target.closest("a") && links.classList.remove("open"));
  $("#cart-open").addEventListener("click", openCart);

  const onScroll = () => el.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function renderFooter() {
  const el = $("#site-footer");
  if (!el) return;
  el.className = "site-footer";
  el.innerHTML = `
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <a href="index.html" class="brand"><img src="images/logo.png" alt="" width="52" height="48"><span class="brand-name">${STORE.name}<small>${STORE.tagline}</small></span></a>
          <p style="margin-top:16px;max-width:300px">Bread baked the slow way: organic flour, wild yeast, and a wood-fired brick oven. Delivered warm across the city.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <ul>
            <li><a href="shop.html?cat=daily">Daily bread</a></li>
            <li><a href="shop.html?cat=pastry">Pastry</a></li>
            <li><a href="shop.html?cat=specialty">Specialty</a></li>
            <li><a href="shop.html">All products</a></li>
          </ul>
        </div>
        <div>
          <h4>Help</h4>
          <ul>
            <li><a href="index.html#delivery">Delivery &amp; pickup</a></li>
            <li><a href="order.html">Track an order</a></li>
            <li><a href="index.html#contact">Contact us</a></li>
          </ul>
        </div>
        <div>
          <h4>Visit</h4>
          <ul>
            <li>14 Mill Lane, Old Town</li>
            <li>Tue–Sun · 7am – 6pm</li>
            <li>${STORE.phone}</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} ${STORE.name}. Demo storefront: a fictional bakery.</span>
        <div class="pay-icons" aria-label="Accepted payments"><span>VISA</span><span>MASTERCARD</span><span>AMEX</span><span>WALLET</span><span>CASH</span></div>
      </div>
    </div>`;
}

/* ---------- Product card ---------- */
function productCard(p, i = 0) {
  const inCart = Cart.qtyOf(p.id);
  return `
    <article class="card" data-id="${p.id}" style="animation-delay:${i * 50}ms">
      ${p.badge ? `<span class="badge">${p.badge}!</span>` : ""}
      <button class="card-img" data-action="view" aria-label="View ${esc(p.name)}">
        <img src="${p.img}" alt="${esc(p.name)}" loading="lazy" width="400" height="400">
      </button>
      <button class="card-info-btn" data-action="info" aria-label="Ingredients">i</button>
      <div class="card-ingredients"><b>Ingredients:</b> ${esc(p.ingredients)}</div>
      <div class="card-meta"><span>${money(p.price)}</span><span>${p.weight}</span></div>
      <div class="card-foot">
        <h3 class="card-name" data-action="view">${esc(p.name)}</h3>
        <button class="add-btn ${inCart ? "added" : ""}" data-action="add" aria-label="Add ${esc(p.name)} to cart">
          ${inCart ? ICON.check : "Add"}
        </button>
      </div>
    </article>`;
}

/* Delegated card events for any container of product cards */
function bindCards(container) {
  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const card = btn.closest(".card");
    const id = card.dataset.id;
    const action = btn.dataset.action;
    if (action === "add") {
      Cart.add(id);
      const p = getProduct(id);
      toast(`${p.name} added to cart`, "View cart", openCart);
    } else if (action === "view") {
      openProduct(id);
    } else if (action === "info") {
      card.classList.toggle("show-info");
    }
  });
  container.addEventListener("mouseover", (e) => {
    const info = e.target.closest(".card-info-btn");
    if (info) info.closest(".card").classList.add("show-info");
  });
  container.addEventListener("mouseout", (e) => {
    const card = e.target.closest(".card");
    if (card && !card.contains(e.relatedTarget)) card.classList.remove("show-info");
  });
}

function refreshCardButtons() {
  $$(".card[data-id]").forEach((card) => {
    const btn = $(".add-btn", card);
    const inCart = Cart.qtyOf(card.dataset.id) > 0;
    btn.classList.toggle("added", inCart);
    btn.innerHTML = inCart ? ICON.check : "Add";
  });
}

/* ---------- Cart drawer ---------- */
function ensureShell() {
  if ($("#overlay")) return;
  document.body.insertAdjacentHTML(
    "beforeend",
    `
    <div class="overlay" id="overlay"></div>
    <aside class="drawer" id="cart-drawer" aria-label="Shopping cart" aria-hidden="true">
      <div class="drawer-head"><h3>Your basket</h3><button class="icon-btn" id="cart-close" aria-label="Close cart">${ICON.close}</button></div>
      <div class="drawer-body" id="cart-body"></div>
      <div class="drawer-foot" id="cart-foot"></div>
    </aside>
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="modal-box"><button class="icon-btn modal-close" id="modal-close" aria-label="Close">${ICON.close}</button><div id="modal-content"></div></div>
    </div>
    <div class="toasts" id="toasts" aria-live="polite"></div>`
  );
  $("#overlay").addEventListener("click", closeAll);
  $("#cart-close").addEventListener("click", closeAll);
  $("#modal-close").addEventListener("click", closeAll);
  $("#modal").addEventListener("click", (e) => e.target.id === "modal" && closeAll());
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeAll());

  $("#cart-body").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]");
    if (!b) return;
    const id = b.closest("[data-id]").dataset.id;
    const q = b.dataset.q;
    if (q === "rm") Cart.remove(id);
    else Cart.set(id, Cart.qtyOf(id) + Number(q));
  });
}

function renderCart() {
  const body = $("#cart-body");
  const foot = $("#cart-foot");
  if (!body) return;
  const lines = Cart.lines();
  if (!lines.length) {
    body.innerHTML = `<div class="cart-empty">${ICON.bag}<p>Your basket is empty.</p><a href="shop.html" class="btn">Browse the bakery</a></div>`;
    foot.innerHTML = "";
    return;
  }
  body.innerHTML = lines.map(lineItemHTML).join("");
  const sub = Cart.subtotal();
  const left = Math.max(0, STORE.freeDeliveryOver - sub);
  foot.innerHTML = `
    <div class="ship-progress">${
      left > 0
        ? `Add <b>${money(left)}</b> more for free delivery in Zones 1–2.`
        : `You've unlocked <b>free delivery</b> in Zones 1–2.`
    }<div class="bar"><i style="width:${Math.min(100, (sub / STORE.freeDeliveryOver) * 100)}%"></i></div></div>
    <div class="totals-row big"><span>Subtotal</span><span>${money(sub)}</span></div>
    <p class="form-note" style="margin:0">Delivery and tax are calculated at checkout.</p>
    <a href="checkout.html" class="btn btn-block">Checkout</a>
    <button class="btn btn-ghost btn-block" id="keep-shopping">Continue shopping</button>`;
  $("#keep-shopping").addEventListener("click", closeAll);
}

function lineItemHTML(l) {
  return `
    <div class="line-item" data-id="${l.id}">
      <img src="${l.img}" alt="">
      <div>
        <h4>${esc(l.name)}</h4>
        <div class="unit">${money(l.price)} · ${l.weight}</div>
        <div class="qty">
          <button data-q="-1" aria-label="Decrease">−</button><span>${l.qty}</span><button data-q="1" aria-label="Increase">+</button>
        </div>
      </div>
      <div class="right"><span>${money(l.line)}</span><button class="remove" data-q="rm">Remove</button></div>
    </div>`;
}

function updateCount() {
  const el = $("#cart-count");
  if (!el) return;
  const n = Cart.count();
  if (el.textContent !== String(n)) {
    el.textContent = n;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }
  el.style.visibility = n ? "visible" : "hidden";
}

function openCart() {
  closeAll();
  renderCart();
  $("#overlay").classList.add("open");
  $("#cart-drawer").classList.add("open");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function closeAll() {
  $("#overlay")?.classList.remove("open");
  $("#cart-drawer")?.classList.remove("open");
  $("#cart-drawer")?.setAttribute("aria-hidden", "true");
  $("#modal")?.classList.remove("open");
  $("#modal")?.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

function openModal(html) {
  closeAll();
  $("#modal-content").innerHTML = html;
  $("#modal").classList.add("open");
  $("#modal").setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

/* ---------- Product detail modal ---------- */
function openProduct(id) {
  const p = getProduct(id);
  if (!p) return;
  openModal(`
    <div class="pd">
      <div class="pd-img"><img src="${p.img}" alt="${esc(p.name)}"></div>
      <div class="pd-body">
        <span class="eyebrow">${CATEGORIES[p.category]}${p.badge ? " · " + p.badge : ""}</span>
        <h2>${esc(p.name)}</h2>
        <div class="pd-price">${money(p.price)}<small>${p.weight}</small></div>
        <p>${esc(p.desc)}</p>
        <div class="pd-ing"><b>Ingredients:</b> ${esc(p.ingredients)}</div>
        <div class="tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        <div class="pd-actions">
          <div class="qty"><button id="pd-minus" aria-label="Decrease">−</button><input id="pd-qty" value="1" inputmode="numeric" aria-label="Quantity"><button id="pd-plus" aria-label="Increase">+</button></div>
          <button class="btn" id="pd-add" style="flex:1">Add to cart · <span id="pd-total">${money(p.price)}</span></button>
        </div>
      </div>
    </div>`);
  const qtyEl = $("#pd-qty");
  const sync = () => {
    let q = parseInt(qtyEl.value, 10);
    if (!Number.isFinite(q) || q < 1) q = 1;
    if (q > 99) q = 99;
    qtyEl.value = q;
    $("#pd-total").textContent = money(q * p.price);
    return q;
  };
  $("#pd-minus").onclick = () => { qtyEl.value = Math.max(1, +qtyEl.value - 1); sync(); };
  $("#pd-plus").onclick = () => { qtyEl.value = +qtyEl.value + 1; sync(); };
  qtyEl.oninput = sync;
  $("#pd-add").onclick = () => {
    const q = sync();
    Cart.add(p.id, q);
    openCart();
  };
}

/* ---------- Toasts ---------- */
function toast(msg, actionLabel, action) {
  const wrap = $("#toasts");
  if (!wrap) return;
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span>${esc(msg)}</span>`;
  if (actionLabel) {
    const b = document.createElement("button");
    b.textContent = actionLabel;
    b.onclick = () => { t.remove(); action(); };
    t.appendChild(b);
  }
  wrap.appendChild(t);
  while (wrap.children.length > 3) wrap.firstChild.remove();
  setTimeout(() => t.remove(), 3200);
}

/* ---------- Form validation helper ---------- */
function setFieldError(input, msg) {
  const field = input.closest(".field");
  if (!field) return;
  let err = $(".err", field);
  if (!err) {
    err = document.createElement("span");
    err.className = "err";
    field.appendChild(err);
  }
  err.textContent = msg || "";
  field.classList.toggle("invalid", !!msg);
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  ensureShell();
  updateCount();
  document.addEventListener("cart:change", () => {
    updateCount();
    renderCart();
    refreshCardButtons();
  });
  // keep tabs in sync
  window.addEventListener("storage", (e) => e.key === Cart.KEY && document.dispatchEvent(new CustomEvent("cart:change")));
});

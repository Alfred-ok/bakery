/* Order confirmation, simulated live tracking, and order lookup/history */
document.addEventListener("DOMContentLoaded", () => {
  const root = $("#order-root");
  const id = new URLSearchParams(location.search).get("id");
  const order = id && Orders.get(id);

  const fmtHour = (h) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;
  const fmtDate = (iso) => new Date(iso + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  if (!order) return renderLookup(id);

  // Demo: stages advance on an accelerated clock (seconds since the order was placed)
  const STAGES = order.fulfilment.method === "pickup"
    ? [
        { at: 0, title: "Order received", text: "We've got your order and sent a receipt.", icon: ICON.receipt },
        { at: 15, title: "In the oven", text: "Your bakes are being shaped and baked.", icon: ICON.oven },
        { at: 45, title: "Ready for pickup", text: `Waiting for you at ${order.fulfilment.location}.`, icon: ICON.bag },
        { at: 90, title: "Collected", text: "Enjoy, and thanks for shopping local!", icon: ICON.check },
      ]
    : [
        { at: 0, title: "Order received", text: "We've got your order and sent a receipt.", icon: ICON.receipt },
        { at: 15, title: "In the oven", text: "Your bakes are being shaped and baked.", icon: ICON.oven },
        { at: 40, title: "Packed & checked", text: "Cooled, bagged and quality-checked.", icon: ICON.bag },
        { at: 65, title: "Out for delivery", text: "Your rider is on the way.", icon: ICON.truck },
        { at: 110, title: "Delivered", text: "Enjoy, and thanks for shopping local!", icon: ICON.home },
      ];

  function etaText() {
    const f = order.fulfilment;
    if (f.method === "express") return { label: "Estimated arrival", value: "by " + fmtTime(order.placedAt + 90 * 60000) };
    const [a, b] = f.slot.split("-").map(Number);
    return { label: f.method === "pickup" ? "Pickup window" : "Delivery window", value: `${fmtDate(f.date)}, ${fmtHour(a)}–${fmtHour(b)}` };
  }

  const eta = etaText();
  const t = order.totals;
  const f = order.fulfilment;
  const addr = f.address;

  root.innerHTML = `
    <div class="confirm-hero">
      <div class="tick">${ICON.check}</div>
      <h1>Thank you, ${esc(order.customer.first)}!</h1>
      <p>Your order <span class="order-id">${esc(order.id)}</span> is confirmed. A receipt is on its way to ${esc(order.customer.email)} <em>(demo: no email is actually sent)</em>.</p>
    </div>

    <div class="confirm-grid">
      <div>
        <div class="panel">
          <h2>Track your order</h2>
          <p class="sub">Demo: tracking runs on a sped-up clock so you can watch it progress.</p>
          <div class="eta"><div><span>${eta.label}</span><br><b>${esc(eta.value)}</b></div><div style="text-align:right"><span>Placed</span><br>${fmtTime(order.placedAt)}</div></div>
          <ol class="track" id="track"></ol>
        </div>

        <div class="panel">
          <h2 style="margin-bottom:16px">${f.method === "pickup" ? "Pickup details" : "Delivery details"}</h2>
          <dl class="kv">
            <dt>Method</dt><dd>${esc(f.when)}</dd>
            ${f.method === "pickup"
              ? `<dt>Location</dt><dd>${esc(f.location)}</dd>`
              : `<dt>Address</dt><dd>${esc(addr.line1)}${addr.line2 ? ", " + esc(addr.line2) : ""}<br>${esc(addr.city)} ${esc(addr.zip)}</dd>
                 <dt>Zone</dt><dd>${esc(addr.zone)}</dd>
                 ${addr.notes ? `<dt>Instructions</dt><dd>${esc(addr.notes)}</dd>` : ""}`}
            <dt>Contact</dt><dd>${esc(order.customer.first)} ${esc(order.customer.last)}<br>${esc(order.customer.phone)}</dd>
            <dt>Payment</dt><dd>${esc(order.payment.label)}<br><span style="color:${order.payment.status === "Paid" ? "var(--ok)" : "var(--gold)"}">${esc(order.payment.status)}</span></dd>
          </dl>
        </div>
      </div>

      <aside class="panel summary">
        <h2 style="font-size:20px;margin-bottom:6px">Receipt</h2>
        ${order.lines.map((l) => `
          <div class="line-item"><div class="thumb"><img src="${l.img}" alt=""><em>${l.qty}</em></div>
          <div><h4>${esc(l.name)}</h4><div class="unit">${money(l.price)} · ${esc(l.weight)}</div></div><span>${money(l.price * l.qty)}</span></div>`).join("")}
        <div class="totals">
          <div class="totals-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
          ${t.discount ? `<div class="totals-row discount"><span>Discount (${esc(order.promo)})</span><span>−${money(t.discount)}</span></div>` : ""}
          <div class="totals-row"><span>${f.method === "pickup" ? "Pickup" : "Delivery"}</span><span>${t.delivery ? money(t.delivery) : "Free"}</span></div>
          <div class="totals-row"><span>Tax</span><span>${money(t.tax)}</span></div>
          <div class="totals-row big" style="border-top:1px solid var(--line);padding-top:12px;margin-top:4px"><span>Total</span><span>${money(t.total)}</span></div>
        </div>
        <div class="no-print" style="display:grid;gap:10px;margin-top:20px">
          <button class="btn" id="reorder">Order again</button>
          <button class="btn btn-ghost" onclick="window.print()">Print receipt</button>
          <a class="btn btn-ghost" href="shop.html">Back to the shop</a>
        </div>
      </aside>
    </div>`;

  $("#reorder").onclick = () => {
    order.lines.forEach((l) => getProduct(l.id) && Cart.add(l.id, l.qty));
    openCart();
  };

  function renderTrack() {
    const elapsed = (Date.now() - order.placedAt) / 1000;
    let current = 0;
    STAGES.forEach((s, i) => elapsed >= s.at && (current = i));
    const finished = current === STAGES.length - 1;
    $("#track").innerHTML = STAGES.map((s, i) => {
      const cls = i < current || (finished && i === current) ? "done" : i === current ? "current" : "";
      const time = i <= current ? fmtTime(order.placedAt + s.at * 1000) : "";
      return `<li class="${cls}"><span class="dot">${i <= current ? s.icon : ""}</span><strong>${s.title}</strong><small>${i <= current ? s.text + (time ? " · " + time : "") : "Pending"}</small></li>`;
    }).join("");
    if (!finished) setTimeout(renderTrack, 1000);
  }
  renderTrack();

  /* ---------- No / unknown id: lookup + history ---------- */
  function renderLookup(missingId) {
    const orders = Orders.all();
    root.innerHTML = `
      <section class="page-hero">
        <h1>Track your order</h1>
        <p>Enter your order number, e.g. HH-ABC123.</p>
      </section>
      <form class="panel" id="lookup" style="max-width:520px;margin:0 auto 30px" novalidate>
        <div class="field"><label for="oid">Order number</label><input id="oid" value="${esc(missingId || "")}" placeholder="HH-XXXXXX"></div>
        ${missingId ? `<p class="form-note" style="color:var(--danger)">We couldn't find order “${esc(missingId)}” on this device.</p>` : ""}
        <button class="btn btn-block" style="margin-top:16px">Track order</button>
      </form>
      ${orders.length ? `
        <div class="panel" style="max-width:720px;margin:0 auto">
          <h2 style="margin-bottom:10px">Your recent orders</h2>
          ${orders.map((o) => `
            <a class="review-block" href="order.html?id=${encodeURIComponent(o.id)}" style="align-items:center">
              <div><h4>${esc(o.id)} · ${new Date(o.placedAt).toLocaleDateString()}</h4>
              <p>${o.lines.reduce((s, l) => s + l.qty, 0)} items · ${esc(o.fulfilment.when)}</p></div>
              <span style="color:var(--gold)">${money(o.totals.total)} →</span>
            </a>`).join("")}
        </div>` : `<p class="center" style="color:var(--muted)">No orders on this device yet. <a class="link" href="shop.html">Start shopping</a></p>`}`;
    $("#lookup").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = $("#oid").value.trim().toUpperCase();
      if (v) location.href = "order.html?id=" + encodeURIComponent(v);
    });
  }
});

/* Checkout: delivery → payment → review → place order (all simulated) */
document.addEventListener("DOMContentLoaded", () => {
  if (!Cart.count()) {
    $("#checkout").classList.add("hidden");
    $("#empty-state").classList.remove("hidden");
    return;
  }

  const ZONES = {
    z1: { name: "Zone 1 · Old Town", fee: 3.99, freeOver: STORE.freeDeliveryOver, firstHour: 7 },
    z2: { name: "Zone 2 · Riverside & Northgate", fee: 5.99, freeOver: STORE.freeDeliveryOver, firstHour: 8 },
    z3: { name: "Zone 3 · Outer suburbs", fee: 8.99, freeOver: null, firstHour: 9 },
  };
  const EXPRESS_FEE = 6;
  const DELIVERY_SLOTS = [[7, 9], [9, 11], [11, 13], [16, 18]];
  const PICKUP_SLOTS = [[7, 9], [9, 11], [11, 13], [13, 15]];
  const LEAD_HOURS = 3; // bake-to-order lead time for same-day windows

  const state = {
    step: 1,
    method: "delivery",
    date: null,   // ISO yyyy-mm-dd
    slot: null,   // "7-9"
    pay: "card",
    promo: null,
  };

  $(".secure").innerHTML = `${ICON.lock} Simulated secure checkout`;

  /* ---------- Pricing ---------- */
  function totals() {
    const subtotal = Cart.subtotal();
    let delivery = 0;
    const zone = ZONES[$("#f-zone").value];
    if (state.method !== "pickup") {
      const base = zone ? zone.fee : ZONES.z1.fee;
      const free = zone && zone.freeOver && subtotal >= zone.freeOver;
      delivery = free ? 0 : base;
      if (state.method === "express") delivery += EXPRESS_FEE;
    }
    let discount = 0;
    const promo = state.promo && PROMOS[state.promo];
    if (promo) {
      if (promo.type === "percent") discount = subtotal * (promo.value / 100);
      if (promo.type === "fixed" && subtotal >= (promo.min || 0)) discount = promo.value;
      if (promo.type === "ship") delivery = 0;
    }
    discount = Math.min(discount, subtotal);
    const tax = (subtotal - discount) * STORE.taxRate;
    const total = subtotal - discount + delivery + tax;
    return { subtotal, delivery, discount, tax, total, zoneKnown: !!zone };
  }

  function renderSummary() {
    const t = totals();
    $("#sum-lines").innerHTML = Cart.lines()
      .map(
        (l) => `<div class="line-item"><div class="thumb"><img src="${l.img}" alt=""><em>${l.qty}</em></div>
          <div><h4>${esc(l.name)}</h4><div class="unit">${money(l.price)} · ${l.weight}</div></div><span>${money(l.line)}</span></div>`
      )
      .join("") + `<p style="margin:10px 0 0"><button class="link" type="button" id="edit-cart" style="font-size:12px">Edit basket</button></p>`;
    $("#edit-cart").onclick = openCart;

    const deliveryLabel =
      state.method === "pickup" ? "Pickup" : state.method === "express" ? "Express delivery" : "Delivery";
    const deliveryValue =
      state.method === "pickup" || t.delivery === 0
        ? "Free"
        : money(t.delivery) + (!t.zoneKnown ? "*" : "");
    $("#sum-totals").innerHTML = `
      <div class="totals-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      ${t.discount ? `<div class="totals-row discount"><span>Discount (${state.promo})</span><span>−${money(t.discount)}</span></div>` : ""}
      <div class="totals-row"><span>${deliveryLabel}</span><span>${deliveryValue}</span></div>
      <div class="totals-row"><span>Tax (${STORE.taxRate * 100}%)</span><span>${money(t.tax)}</span></div>
      <div class="totals-row big" style="border-top:1px solid var(--line);padding-top:12px;margin-top:4px"><span>Total</span><span>${money(t.total)}</span></div>
      ${!t.zoneKnown && state.method !== "pickup" ? `<p class="form-note" style="margin:0">*Estimated, select your zone to confirm.</p>` : ""}`;
    $$(".js-total").forEach((el) => (el.textContent = money(t.total)));
  }

  let placing = false;
  document.addEventListener("cart:change", () => {
    if (placing) return;
    if (!Cart.count()) return location.reload();
    renderSummary();
  });

  /* ---------- Promo ---------- */
  function applyPromo() {
    const code = $("#promo").value.trim().toUpperCase();
    const msg = $("#promo-msg");
    if (!code) return;
    const p = PROMOS[code];
    if (!p) {
      msg.className = "promo-msg bad";
      msg.textContent = `“${code}” isn't a valid code.`;
      return;
    }
    if (p.type === "fixed" && Cart.subtotal() < p.min) {
      msg.className = "promo-msg bad";
      msg.textContent = `${code} needs a subtotal of at least ${money(p.min)}.`;
      return;
    }
    state.promo = code;
    msg.className = "promo-msg ok";
    msg.innerHTML = `${code} applied: ${p.label}. <button class="link" type="button" id="promo-rm" style="font-size:12px">Remove</button>`;
    $("#promo-rm").onclick = () => {
      state.promo = null;
      $("#promo").value = "";
      msg.className = "promo-msg";
      msg.textContent = "Code removed.";
      renderSummary();
    };
    renderSummary();
  }
  $("#promo-apply").onclick = applyPromo;
  $("#promo").addEventListener("keydown", (e) => e.key === "Enter" && (e.preventDefault(), applyPromo()));

  /* ---------- Schedule (dates & slots) ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtHour = (h) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;
  const fmtDate = (iso) =>
    new Date(iso + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  function availableDates() {
    const out = [];
    const d = new Date();
    for (let i = 0; out.length < 6 && i < 10; i++) {
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      if (day.getDay() === 1) continue; // closed Mondays
      out.push(day);
    }
    return out;
  }

  function slotDisabled(dateISO, [start]) {
    const now = new Date();
    if (state.method !== "pickup") {
      const zone = ZONES[$("#f-zone").value];
      if (zone && start < zone.firstHour) return true;
    }
    if (dateISO === isoDate(now)) return start < now.getHours() + LEAD_HOURS;
    return false;
  }

  function renderSchedule() {
    const expressBlock = state.method === "express";
    $("#schedule-block").classList.toggle("hidden", expressBlock);
    $("#schedule-title").textContent = state.method === "pickup" ? "Pickup day" : "Delivery day";

    const dates = availableDates();
    if (!state.date || !dates.some((d) => isoDate(d) === state.date)) state.date = null;

    const today = isoDate(new Date());
    $("#dates").innerHTML = dates
      .map((d, i) => {
        const iso = isoDate(d);
        const label = iso === today ? "Today" : i <= 1 && d - new Date() < 2 * 864e5 ? "Tomorrow" : d.toLocaleDateString(undefined, { weekday: "short" });
        const sub = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
        const slots = state.method === "pickup" ? PICKUP_SLOTS : DELIVERY_SLOTS;
        const none = slots.every((s) => slotDisabled(iso, s));
        return `<div class="choice"><input type="radio" name="date" id="d-${iso}" value="${iso}" ${state.date === iso ? "checked" : ""} ${none ? "disabled" : ""}>
          <label for="d-${iso}"><strong>${label}</strong><small>${sub}</small></label></div>`;
      })
      .join("");

    if (!state.date) {
      const first = $("#dates input:not(:disabled)");
      if (first) { first.checked = true; state.date = first.value; }
    }
    renderSlots();
  }

  function renderSlots() {
    const slots = state.method === "pickup" ? PICKUP_SLOTS : DELIVERY_SLOTS;
    if (state.slot) {
      const [s] = state.slot.split("-").map(Number);
      if (slotDisabled(state.date, [s])) state.slot = null;
    }
    $("#slots").innerHTML = slots
      .map(([a, b]) => {
        const key = `${a}-${b}`;
        const dis = !state.date || slotDisabled(state.date, [a, b]);
        return `<div class="choice"><input type="radio" name="slot" id="s-${key}" value="${key}" ${state.slot === key ? "checked" : ""} ${dis ? "disabled" : ""}>
          <label for="s-${key}">${fmtHour(a)} – ${fmtHour(b)}</label></div>`;
      })
      .join("");
  }

  $("#dates").addEventListener("change", (e) => { state.date = e.target.value; renderSlots(); $("#slot-err").textContent = ""; });
  $("#slots").addEventListener("change", (e) => { state.slot = e.target.value; $("#slot-err").textContent = ""; });
  $("#f-zone").addEventListener("change", () => { renderSchedule(); renderSummary(); });

  function expressAvailable() {
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60;
    return now.getDay() !== 1 && h >= 7 && h < 17;
  }
  const expressInput = $("#m-express");
  if (!expressAvailable()) {
    expressInput.disabled = true;
    $("#express-note").textContent = "Available 7am–5pm, Tue–Sun";
  }

  $("#method-choices").addEventListener("change", (e) => {
    state.method = e.target.value;
    const pickup = state.method === "pickup";
    $("#address-block").classList.toggle("hidden", pickup);
    $("#pickup-block").classList.toggle("hidden", !pickup);
    $("#cod-title").textContent = pickup ? "Pay at pickup" : "Pay on delivery";
    $("#cod-sub").textContent = pickup ? "Cash or card at the counter" : "Cash or card to the rider";
    renderSchedule();
    renderSummary();
  });

  /* ---------- Step navigation ---------- */
  function goStep(n) {
    state.step = n;
    $$(".step-pane").forEach((p, i) => p.classList.toggle("hidden", i + 1 !== n));
    $$("#stepper li").forEach((li, i) => {
      li.classList.toggle("active", i + 1 === n);
      li.classList.toggle("done", i + 1 < n);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $$("[data-back]").forEach((b) => b.addEventListener("click", () => goStep(+b.dataset.back)));

  /* ---------- Step 1 validation ---------- */
  function req(id, test, msg) {
    const el = $(id);
    const ok = test(el.value.trim());
    setFieldError(el, ok ? "" : msg);
    return ok;
  }

  $("#step-1").addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    ok = req("#f-first", (v) => v.length > 0, "Required") && ok;
    ok = req("#f-last", (v) => v.length > 0, "Required") && ok;
    ok = req("#f-email", (v) => /^\S+@\S+\.\S+$/.test(v), "Enter a valid email") && ok;
    ok = req("#f-phone", (v) => v.replace(/\D/g, "").length >= 7, "Enter a valid phone number") && ok;
    if (state.method !== "pickup") {
      ok = req("#f-addr", (v) => v.length > 3, "Enter your street address") && ok;
      ok = req("#f-city", (v) => v.length > 1, "Required") && ok;
      ok = req("#f-zone", (v) => !!v, "Select your delivery zone") && ok;
      ok = req("#f-zip", (v) => /^[A-Za-z0-9 -]{3,10}$/.test(v), "Enter a valid postal code") && ok;
    }
    if (state.method !== "express") {
      if (!state.date || !state.slot) {
        $("#slot-err").textContent = "Please choose a day and time window.";
        ok = false;
      }
    } else if (!expressAvailable()) {
      ok = false;
    }
    if (!ok) {
      const first = $("#step-1 .field.invalid input, #step-1 .field.invalid select");
      (first || $("#slot-err")).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    goStep(2);
  });
  // clear errors as the user types
  $$("#checkout input, #checkout select").forEach((el) =>
    el.addEventListener("input", () => el.closest(".field")?.classList.contains("invalid") && setFieldError(el, ""))
  );

  /* ---------- Step 2: payment ---------- */
  const cardBrand = (num) => {
    if (/^4/.test(num)) return "VISA";
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(num)) return "MASTERCARD";
    if (/^3[47]/.test(num)) return "AMEX";
    return "";
  };
  const luhn = (num) => {
    let sum = 0, dbl = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let d = +num[i];
      if (dbl) { d *= 2; if (d > 9) d -= 9; }
      sum += d; dbl = !dbl;
    }
    return num.length >= 13 && sum % 10 === 0;
  };

  const numEl = $("#c-num"), nameEl = $("#c-name"), expEl = $("#c-exp"), cvcEl = $("#c-cvc");
  numEl.addEventListener("input", () => {
    const digits = numEl.value.replace(/\D/g, "").slice(0, 19);
    const brand = cardBrand(digits);
    numEl.value = brand === "AMEX"
      ? digits.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "))
      : digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    cvcEl.maxLength = brand === "AMEX" ? 4 : 3;
    $("#cv-brand").textContent = brand;
    $("#cv-num").textContent = (numEl.value || "•••• •••• •••• ••••");
  });
  nameEl.addEventListener("input", () => ($("#cv-name").textContent = nameEl.value.toUpperCase() || "YOUR NAME"));
  expEl.addEventListener("input", (e) => {
    let v = expEl.value.replace(/\D/g, "").slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
    else if (v.length === 2 && e.inputType !== "deleteContentBackward") v += "/";
    expEl.value = v;
    $("#cv-exp").textContent = v || "MM/YY";
  });
  cvcEl.addEventListener("input", () => (cvcEl.value = cvcEl.value.replace(/\D/g, "")));

  $("#fill-test").onclick = () => {
    numEl.value = "4242424242424242"; numEl.dispatchEvent(new Event("input"));
    nameEl.value = `${$("#f-first").value} ${$("#f-last").value}`.trim() || "Test Customer"; nameEl.dispatchEvent(new Event("input"));
    const y = (new Date().getFullYear() + 3) % 100;
    expEl.value = `12${pad(y)}`; expEl.dispatchEvent(new Event("input"));
    cvcEl.value = "123";
    $$("#card-pane .field").forEach((f) => f.classList.remove("invalid"));
  };

  $$('input[name="pay"]').forEach((r) =>
    r.addEventListener("change", () => {
      state.pay = r.value;
      $("#card-pane").classList.toggle("hidden", r.value !== "card");
      $("#wallet-pane").classList.toggle("hidden", r.value !== "wallet");
      $("#cod-pane").classList.toggle("hidden", r.value !== "cod");
      $("#cod-text").innerHTML = `Pay <b class="js-total">${money(totals().total)}</b> by cash or card ${state.method === "pickup" ? "at the counter when you collect" : "when your order arrives"}.`;
    })
  );

  function validateCard() {
    const digits = numEl.value.replace(/\D/g, "");
    const brand = cardBrand(digits);
    let ok = true;
    if (!luhn(digits) || !brand) { setFieldError(numEl, "Enter a valid Visa, Mastercard or Amex number"); ok = false; } else setFieldError(numEl, "");
    if (nameEl.value.trim().length < 2) { setFieldError(nameEl, "Enter the name on the card"); ok = false; } else setFieldError(nameEl, "");
    const m = expEl.value.match(/^(\d{2})\/(\d{2})$/);
    let expOk = false;
    if (m) {
      const mon = +m[1], yr = 2000 + +m[2];
      const now = new Date();
      expOk = mon >= 1 && mon <= 12 && (yr > now.getFullYear() || (yr === now.getFullYear() && mon >= now.getMonth() + 1));
    }
    if (!expOk) { setFieldError(expEl, "Enter a valid future date"); ok = false; } else setFieldError(expEl, "");
    const cvcLen = brand === "AMEX" ? 4 : 3;
    if (cvcEl.value.length !== cvcLen) { setFieldError(cvcEl, `${cvcLen} digits`); ok = false; } else setFieldError(cvcEl, "");
    return ok;
  }

  $("#step-2").addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.pay === "card" && !validateCard()) return;
    renderReview();
    goStep(3);
  });

  /* ---------- Step 3: review ---------- */
  function fulfilmentText() {
    if (state.method === "express") return "Express delivery · today, within 90 minutes";
    const when = `${fmtDate(state.date)}, ${state.slot.split("-").map((h) => fmtHour(+h)).join(" – ")}`;
    return (state.method === "pickup" ? "Pickup · " : "Scheduled delivery · ") + when;
  }
  function addressText() {
    if (state.method === "pickup") return $('input[name="loc"]:checked').value;
    const apt = $("#f-apt").value.trim();
    return `${$("#f-addr").value.trim()}${apt ? ", " + apt : ""}\n${$("#f-city").value.trim()} ${$("#f-zip").value.trim()}\n${ZONES[$("#f-zone").value].name}`;
  }
  function paymentText() {
    if (state.pay === "card") {
      const d = numEl.value.replace(/\D/g, "");
      return `${cardBrand(d)} ending in ${d.slice(-4)}`;
    }
    if (state.pay === "wallet") return "Digital wallet";
    return state.method === "pickup" ? "Pay at pickup (cash or card)" : "Pay on delivery (cash or card)";
  }

  function renderReview() {
    const first = esc($("#f-first").value.trim()), last = esc($("#f-last").value.trim());
    $("#review").innerHTML = `
      <div class="review-block"><div><h4>Contact</h4><p>${first} ${last}<br>${esc($("#f-email").value.trim())}<br>${esc($("#f-phone").value.trim())}</p></div><button type="button" class="link" data-back="1">Edit</button></div>
      <div class="review-block"><div><h4>${state.method === "pickup" ? "Pickup from" : "Deliver to"}</h4><p>${esc(addressText()).replace(/\n/g, "<br>")}</p></div><button type="button" class="link" data-back="1">Edit</button></div>
      <div class="review-block"><div><h4>When</h4><p>${esc(fulfilmentText())}</p></div><button type="button" class="link" data-back="1">Edit</button></div>
      <div class="review-block"><div><h4>Payment</h4><p>${esc(paymentText())}</p></div><button type="button" class="link" data-back="2">Edit</button></div>`;
    $$("#review [data-back]").forEach((b) => b.addEventListener("click", () => goStep(+b.dataset.back)));
    $("#place-err").textContent = "";
  }

  /* ---------- Place order ---------- */
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  $("#step-3").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#place-err");
    if (!$("#terms").checked) { err.textContent = "Please accept the terms to continue."; return; }
    err.textContent = "";

    const overlay = $("#processing"), text = $("#processing-text");
    overlay.classList.remove("hidden");
    if (state.pay === "card") {
      text.textContent = "Contacting your bank…";
      await wait(1100);
      text.textContent = "Authorising payment…";
      await wait(900);
      if (numEl.value.replace(/\D/g, "") === "4000000000000002") {
        overlay.classList.add("hidden");
        err.textContent = "Your card was declined (test card). Please use a different card.";
        return;
      }
    } else if (state.pay === "wallet") {
      text.textContent = "Waiting for approval in your wallet app…";
      await wait(1600);
      text.textContent = "Payment approved ✓";
      await wait(600);
    } else {
      text.textContent = "Confirming your order…";
      await wait(1000);
    }

    const t = totals();
    const digits = numEl.value.replace(/\D/g, "");
    const order = {
      id: "HH-" + Date.now().toString(36).toUpperCase().slice(-6),
      placedAt: Date.now(),
      customer: {
        first: $("#f-first").value.trim(), last: $("#f-last").value.trim(),
        email: $("#f-email").value.trim(), phone: $("#f-phone").value.trim(),
      },
      fulfilment: {
        method: state.method,
        date: state.method === "express" ? isoDate(new Date()) : state.date,
        slot: state.method === "express" ? null : state.slot,
        when: fulfilmentText(),
        location: state.method === "pickup" ? $('input[name="loc"]:checked').value : null,
        address: state.method === "pickup" ? null : {
          line1: $("#f-addr").value.trim(), line2: $("#f-apt").value.trim(), city: $("#f-city").value.trim(),
          zip: $("#f-zip").value.trim(), zone: ZONES[$("#f-zone").value].name, notes: $("#f-notes").value.trim(),
        },
      },
      payment: {
        method: state.pay, label: paymentText(),
        status: state.pay === "cod" ? "Due on " + (state.method === "pickup" ? "pickup" : "delivery") : "Paid",
        last4: state.pay === "card" ? digits.slice(-4) : null,
      },
      lines: Cart.lines().map(({ id, name, price, qty, weight, img }) => ({ id, name, price, qty, weight, img })),
      promo: state.promo,
      totals: t,
    };
    Orders.save(order);
    placing = true;
    Cart.clear();
    text.textContent = "Order placed!";
    await wait(400);
    location.href = "order.html?id=" + encodeURIComponent(order.id);
  });

  /* ---------- Init ---------- */
  renderSchedule();
  renderSummary();
});

/* Home page: favourites grid, filters, hero quick-add, process modal, forms */
document.addEventListener("DOMContentLoaded", () => {
  const grid = $("#fav-grid");

  function render(filter) {
    const list = PRODUCTS.filter((p) => (filter === "all" ? p.favourite : p.category === filter)).slice(0, 8);
    grid.innerHTML = list.length ? list.map(productCard).join("") : `<p class="empty">Nothing here yet.</p>`;
  }

  $$(".filter-btn").forEach((b) =>
    b.addEventListener("click", () => {
      $$(".filter-btn").forEach((x) => x.classList.toggle("active", x === b));
      render(b.dataset.filter);
    })
  );
  render("all");
  bindCards(grid);

  $$("[data-quick-add]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = getProduct(b.dataset.quickAdd);
      Cart.add(p.id);
      toast(`${p.name} added to cart`, "View cart", openCart);
    })
  );

  $("#how-btn").addEventListener("click", () =>
    openModal(`
      <div class="process">
        <span class="eyebrow">Our process</span>
        <h2>How we make it</h2>
        <p>Every loaf takes about 36 hours from mixing bowl to your table.</p>
        <ol>
          <li><img src="images/four-seed-whole-wheat.jpg" alt=""><div><h4>1. Feed the starter</h4><p>Our 20-year-old wild yeast starter is refreshed every morning with stone-milled flour.</p></div></li>
          <li><img src="images/seeded-multigrain.jpg" alt=""><div><h4>2. Mix &amp; fold by hand</h4><p>Dough is mixed slowly and folded by hand every 30 minutes to build strength.</p></div></li>
          <li><img src="images/cranberry-walnut.jpg" alt=""><div><h4>3. Cold ferment overnight</h4><p>Shaped loaves rest in the cool room for up to 24 hours, developing flavour.</p></div></li>
          <li><img src="images/country-sourdough.jpg" alt=""><div><h4>4. Bake on the hearth</h4><p>Into the wood-fired brick oven at dawn for a deep, blistered crust.</p></div></li>
        </ol>
      </div>`)
  );

  // Contact form (demo: validates and confirms, nothing is sent)
  const cf = $("#contact-form");
  cf.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    const name = $("#c-name"), email = $("#c-email"), msg = $("#c-msg");
    setFieldError(name, name.value.trim() ? "" : "Please enter your name");
    setFieldError(email, /^\S+@\S+\.\S+$/.test(email.value) ? "" : "Please enter a valid email");
    setFieldError(msg, msg.value.trim().length >= 10 ? "" : "Please write at least 10 characters");
    ok = !$(".field.invalid", cf);
    if (!ok) return;
    const out = $("#contact-ok");
    out.textContent = `Thanks, ${name.value.trim()}! Your message has been received (demo: nothing was actually sent).`;
    out.classList.remove("hidden");
    cf.reset();
  });

  $("#news-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#news-email");
    if (!/^\S+@\S+\.\S+$/.test(input.value)) return toast("Please enter a valid email address");
    input.value = "";
    toast("You're subscribed! (demo)");
  });
});

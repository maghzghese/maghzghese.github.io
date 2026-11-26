// =========================================================
// صفحه‌ی قصه: یک قالب برای همه‌ی قصه‌ها.
// آدرس story.html?id=saat-se قصه‌ای را نشان می‌دهد که در data.js
// شناسه‌اش (id) برابر saat-se است.
// =========================================================
(() => {
  const STORIES = window.STORIES || [];
  const PRODUCTS = window.PRODUCTS || [];
  const $ = (s) => document.querySelector(s);
  const fa = (n) => Number(n).toLocaleString("fa-IR");
  const link = (s) => "story.html?id=" + encodeURIComponent(s.id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rich = (t) => esc(t).replace(/\*(.+?)\*/g, "<em>$1</em>"); // *کلمه* ← رنگی
  const fear = (n) =>
    `<span class="fear" aria-label="ترس: ${fa(n)} از ۵">ترس <em>${"●".repeat(n)}</em>${"○".repeat(5 - n)}</span>`;
  const drips = `<span class="drips" aria-hidden="true">
      <i style="--x:12%;--h:18px;--d:2s"></i><i style="--x:34%;--h:28px;--d:2.5s"></i>
      <i style="--x:58%;--h:14px;--d:2.2s"></i><i style="--x:82%;--h:22px;--d:2.8s"></i></span>`;

  const id = new URLSearchParams(location.search).get("id");
  const index = STORIES.findIndex((s) => s.id === id);
  const bodyEl = $("#s-body");
  const endEl = $("#s-end");
  const titleEl = $("#s-title");

  // اگر قصه پیدا نشد
  if (index < 0) {
    document.title = "قصه پیدا نشد | قصه‌های ترسناک";
    titleEl.innerHTML = "این قصه نیست" + drips;
    $("#s-num").textContent = "شاید کسی برش داشته...";
    $("#s-art").src = "img/mirror.svg";
    bodyEl.innerHTML = `
      <p class="first">قصه‌ای که دنبالش بودی این‌جا نیست. شاید هنوز نوشته نشده، شاید هم کسی آن را برداشته.</p>
      <p style="text-align:center"><a class="btn" href="index.html#stories">برگشت به قصه‌ها</a></p>`;
    return;
  }

  const s = STORIES[index];

  // ---------- سربرگ ----------
  document.title = `${s.title} | قصه‌های ترسناک`;
  $('meta[name="description"]')?.setAttribute("content", s.teaser);
  document.documentElement.style.setProperty("--tint", s.tint || "#e08a45");
  titleEl.innerHTML = esc(s.title) + drips;
  $("#s-num").textContent = `قصه‌ی شماره‌ی ${fa(index + 1)}`;
  $("#s-meta").innerHTML = `<li>زمان خواندن: ${fa(s.minutes)} دقیقه</li><li>${fear(s.fear)}</li>`;
  const art = $("#s-art");
  art.src = s.image;
  art.alt = s.alt;

  // ---------- متن قصه ----------
  bodyEl.innerHTML =
    s.body.map((p, k) => {
      const text = typeof p === "string" ? p : p.text;
      const fx = typeof p === "string" ? "" : p.fx || "";
      return `<p class="para reveal${k === 0 ? " first" : ""}"${fx ? ` data-fx="${fx}"` : ""}>${rich(text)}</p>`;
    }).join("") +
    `<p class="twist" id="twist">${rich(s.twist)}</p>`;

  // ---------- پایان قصه ----------
  const next = STORIES[(index + 1) % STORIES.length];
  const prev = STORIES[(index - 1 + STORIES.length) % STORIES.length];
  const product = PRODUCTS.find((p) => p.story === s.id);
  const mini = (x, label) => `
    <a class="mini tilt reveal" href="${link(x)}">
      <span class="glare" aria-hidden="true"></span>
      <img src="${x.image}" alt="" width="112" height="112">
      <div><span class="eyebrow">${label}</span><h3>${x.title}</h3><p>${x.teaser}</p></div>
    </a>`;
  const productMini = (p) => `
    <a class="mini tilt reveal" style="--i:1" href="index.html#shop">
      <span class="glare" aria-hidden="true"></span>
      <img src="${p.image}" alt="" width="112" height="112">
      <div><span class="eyebrow">از همین قصه، در فروشگاه</span><h3>${p.name}</h3><p>${p.desc}</p></div>
    </a>`;

  // قصه‌های چندقسمتی «ادامه دارد…» و کادر «قسمت بعد» دارند
  const after = s.after
    ? `<div class="after reveal"><span class="eyebrow">قسمت بعد</span><p>${rich(s.after)}</p></div>`
    : "";
  endEl.innerHTML = `
    <div class="divider" role="presentation" style="margin-bottom:60px"></div>
    <p class="the-end">${esc(s.ending || "پایان.")}</p>
    ${s.ending ? "" : `<p class="maybe">شاید.</p>`}
    ${after}
    <div class="end-actions">
      <button class="btn ghost" type="button" id="copy-link">کپی لینک قصه</button>
      <a class="btn ghost" href="index.html#stories">همه‌ی قصه‌ها</a>
    </div>
    <div class="end-grid">
      ${STORIES.length > 1 ? mini(next, "قصه‌ی بعدی") : ""}
      ${product ? productMini(product) : STORIES.length > 2 ? mini(prev, "قصه‌ی قبلی") : ""}
    </div>`;

  $("#copy-link")?.addEventListener("click", async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(location.href); b.textContent = "کپی شد ✓"; }
    catch (err) { b.textContent = "کپی نشد"; }
    setTimeout(() => { b.textContent = "کپی لینک قصه"; }, 2000);
  });

  // ---------- افکت‌ها: وقتی پاراگراف دیده شد، افکتش اجرا می‌شود ----------
  const twist = $("#twist");
  if (!("IntersectionObserver" in window)) { twist.classList.add("seen"); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target;
      if (el === twist) {
        el.classList.add("seen");
        setTimeout(() => window.FX?.scare(), 120);
        return;
      }
      setTimeout(() => window.FX?.[el.dataset.fx]?.(el), 450);
    });
  }, { threshold: 0.8 });
  bodyEl.querySelectorAll("[data-fx]").forEach((el) => io.observe(el));
  io.observe(twist);
})();

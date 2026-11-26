// =========================================================
// صفحه‌ی اصلی: ساختن کارت‌ها از روی data.js، فیلتر و شمارش معکوس
// =========================================================
(() => {
  const STORIES = window.STORIES || [];
  const PRODUCTS = window.PRODUCTS || [];
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const fa = (n) => Number(n).toLocaleString("fa-IR");
  const link = (s) => "story.html?id=" + encodeURIComponent(s.id);
  const fear = (n) =>
    `<span class="fear" aria-label="ترس: ${fa(n)} از ۵">ترس <em>${"●".repeat(n)}</em>${"○".repeat(5 - n)}</span>`;

  // ---------- قصه‌ی این هفته ----------
  const featured = STORIES.find((s) => s.featured) || STORIES[0];
  const box = $("#featured-box");
  if (featured && box) {
    box.innerHTML = `
      <div class="featured-text reveal">
        <span class="eyebrow">قصه‌ی این هفته · شماره‌ی ${fa(STORIES.indexOf(featured) + 1)}</span>
        <h2 class="featured-title">${featured.title}</h2>
        <blockquote>«${featured.quote}»</blockquote>
        <p>${featured.teaser}</p>
        <ul class="meta">
          <li>زمان خواندن: ${fa(featured.minutes)} دقیقه</li>
          <li>${fear(featured.fear)}</li>
        </ul>
        <a class="btn" href="${link(featured)}">وارد قصه شو <span aria-hidden="true">←</span></a>
      </div>
      <a class="featured-art reveal" style="--i:2; --tint:${featured.tint}" href="${link(featured)}" aria-label="خواندن قصه‌ی ${featured.title}">
        <span class="halo" aria-hidden="true"></span>
        <img src="${featured.image}" alt="${featured.alt}" width="400" height="420">
      </a>`;
    const cta = $("#hero-cta");
    if (cta) cta.href = link(featured);
  }

  // ---------- همه‌ی قصه‌ها ----------
  const grid = $("#stories-grid");
  if (grid) {
    grid.innerHTML = STORIES.map((s, i) => `
      <a class="card story-card tilt reveal" style="--i:${i % 4}; --tint:${s.tint}" href="${link(s)}" data-fear="${s.fear}">
        <span class="glare" aria-hidden="true"></span>
        <div class="art"><img src="${s.image}" alt="" width="400" height="420" loading="lazy"></div>
        <span class="num" aria-hidden="true">${fa(i + 1)}</span>
        <h3>${s.title}</h3>
        <p>${s.teaser}</p>
        <div class="card-foot">${fear(s.fear)}<span class="enter">وارد شو ←</span></div>
      </a>`).join("");
  }

  // فیلتر بر اساس میزان ترس
  $$(".chip").forEach((chip) =>
    chip.addEventListener("click", () => {
      $$(".chip").forEach((c) => {
        c.classList.toggle("is-on", c === chip);
        c.setAttribute("aria-pressed", String(c === chip));
      });
      const f = chip.dataset.filter;
      $$(".story-card").forEach((card) => {
        const n = +card.dataset.fear;
        const show = f === "all" || (f === "low" ? n <= 3 : n >= 4);
        card.classList.toggle("hide", !show);
        if (show) { card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop"); }
      });
    })
  );

  // ---------- فروشگاه ----------
  const shop = $("#shop-grid");
  if (shop) {
    shop.innerHTML = PRODUCTS.map((p, i) => {
      const s = STORIES.find((x) => x.id === p.story);
      const from = s
        ? `<a class="from-story" href="${link(s)}">از قصه‌ی «${s.title}» ←</a>`
        : `<span class="from-story">از همه‌ی قصه‌ها</span>`;
      return `
        <article class="card product-card tilt reveal" style="--i:${i % 4}; --tint:${s ? s.tint : "#e08a45"}">
          <span class="glare" aria-hidden="true"></span>
          <span class="tag">به‌زودی</span>
          <div class="art"><img src="${p.image}" alt="${p.alt}" width="300" height="300" loading="lazy"></div>
          <h3>${p.name}</h3>
          <p>${p.desc}</p>
          ${from}
          <div class="card-foot"><span class="price">قیمت: به‌زودی</span><span>هنوز موجود نیست</span></div>
        </article>`;
    }).join("");
  }

  // آمار بخش «درباره»
  const st = $('[data-count="stories"]');
  const pr = $('[data-count="products"]');
  if (st) st.dataset.target = STORIES.length;
  if (pr) pr.dataset.target = PRODUCTS.length;

  // ---------- شمارش معکوس تا پنجشنبه ساعت ۳ بامداد ----------
  const clock = $("#countdown");
  if (clock) {
    const units = {
      d: clock.querySelector('[data-u="d"]'),
      h: clock.querySelector('[data-u="h"]'),
      m: clock.querySelector('[data-u="m"]'),
      s: clock.querySelector('[data-u="s"]'),
    };
    const next = () => {
      const now = new Date();
      const t = new Date(now);
      t.setHours(3, 0, 0, 0);
      t.setDate(t.getDate() + ((4 - t.getDay() + 7) % 7)); // ۴ یعنی پنجشنبه
      if (t <= now) t.setDate(t.getDate() + 7);
      return t;
    };
    const two = (n) => fa(n).padStart(2, "۰");
    const tick = () => {
      let left = Math.max(0, Math.floor((next() - Date.now()) / 1000));
      const vals = {
        d: Math.floor(left / 86400),
        h: Math.floor((left % 86400) / 3600),
        m: Math.floor((left % 3600) / 60),
        s: left % 60,
      };
      for (const k in units) {
        const text = two(vals[k]);
        const el = units[k];
        if (el && el.textContent !== text) {
          el.textContent = text;
          el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
        }
      }
    };
    tick();
    setInterval(tick, 1000);
  }
})();

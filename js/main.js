// =========================================================
// قصه‌های ترسناک — رفتارهای مشترک همه‌ی صفحه‌ها
// این فایل باید آخر از همه بارگذاری شود.
// =========================================================
(() => {
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const S = window.Sound || {};
  const fa = (n) => Number(n).toLocaleString("fa-IR");

  // ---------- ۱) لایه‌های فضاسازی ----------
  function addLayer(cls, tag = "div") {
    const el = document.createElement(tag);
    el.className = cls;
    el.setAttribute("aria-hidden", "true");
    body.append(el);
    return el;
  }
  addLayer("grain");
  const vignette = addLayer("vignette");
  const dimmer = addLayer("dimmer");
  const scareLayer = addLayer("scare");
  if (!reduce) startDust(addLayer("dust", "canvas"));

  // گرد و غبار و جرقه‌هایی که آرام بالا می‌روند
  function startDust(canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const parts = [];
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 10,
        r: Math.random() * 1.8 + 0.4,
        vy: -(Math.random() * 0.35 + 0.08),
        vx: (Math.random() - 0.5) * 0.2,
        a: Math.random() * 0.45 + 0.15,
        t: Math.random() * 6.28,
        ember: Math.random() < 0.25,
      };
    }
    size();
    addEventListener("resize", size);
    const count = Math.round(Math.min(70, w / 18));
    for (let i = 0; i < count; i++) parts.push(make(true));
    (function frame() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const p of parts) {
          p.t += 0.01;
          p.x += p.vx + Math.sin(p.t) * 0.15;
          p.y += p.vy;
          if (p.y < -10) Object.assign(p, make(false));
          ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(p.t * 3));
          ctx.fillStyle = p.ember ? "#e08a45" : "#efe4cc";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    })();
  }

  // ---------- ۲) افکت‌ها (صفحه‌ی قصه از این‌ها استفاده می‌کند) ----------
  function restart(el, cls, ms) {
    el.classList.remove(cls);
    void el.offsetWidth; // ترفند کوچک برای اینکه انیمیشن از اول شروع شود
    el.classList.add(cls);
    clearTimeout(el._fxTimer);
    el._fxTimer = setTimeout(() => el.classList.remove(cls), ms);
  }

  window.FX = {
    knock() { S.knock?.(3); if (!reduce) restart(body, "quake", 1300); },
    flicker() { S.buzz?.(); if (!reduce) restart(dimmer, "on", 2100); },
    glitch(el) { S.glitch?.(); if (!el || reduce) return; el.dataset.text = el.textContent; restart(el, "glitching", 2500); },
    whisper(el) { S.whisper?.(); if (el && !reduce) restart(el, "whispering", 3100); },
    heartbeat() { S.heartbeat?.(3); if (!reduce) restart(vignette, "beat", 2800); },
    scare() { S.sting?.(); if (!reduce) { restart(scareLayer, "on", 1200); restart(body, "quake", 1300); } },
    lightning() {
      const flash = $(".scene .flash");
      if (!flash) return;
      S.thunder?.();
      if (!reduce) restart(flash, "on", 1100);
    },
  };

  // ---------- ۳) منوی بالا و دکمه‌ی برگشت به بالا ----------
  const topbar = $(".topbar");
  const toTop = $(".to-top");
  const progress = $(".progress");
  function onScroll() {
    const y = scrollY;
    topbar?.classList.toggle("scrolled", y > 30);
    toTop?.classList.toggle("show", y > 700);
    if (progress) {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    }
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop?.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));

  // منوی موبایل
  const menuBtn = $(".menu-btn");
  function setMenu(open) {
    body.classList.toggle("menu-open", open);
    body.classList.toggle("no-scroll", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
    menuBtn?.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
  }
  menuBtn?.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  $$(".menu a").forEach((a, i) => {
    a.style.setProperty("--i", i);
    a.addEventListener("click", () => setMenu(false));
  });

  // ---------- ۴) دکمه‌ی صدا ----------
  const soundBtn = $(".sound-btn");
  function syncSound() {
    if (!soundBtn) return;
    const on = !!S.isOn?.();
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "خاموش کردن صدا" : "روشن کردن صدا");
    soundBtn.title = on ? "صدا روشن است" : "صدا خاموش است";
  }
  soundBtn?.addEventListener("click", () => { S.set?.(!S.isOn?.()); syncSound(); });
  syncSound();
  // مرورگر تا اولین کلیک اجازه‌ی پخش صدا نمی‌دهد
  ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
    addEventListener(ev, () => S.start?.(), { once: true, passive: true })
  );

  // ---------- ۵) چراغ‌قوه ----------
  const lightsBtn = $(".lights-btn");
  function moveLight(x, y) {
    body.style.setProperty("--x", x + "px");
    body.style.setProperty("--y", y + "px");
  }
  function setLights(off) {
    body.classList.toggle("lights-off", off);
    lightsBtn?.setAttribute("aria-pressed", String(off));
    lightsBtn?.setAttribute("aria-label", off ? "روشن کردن چراغ" : "خاموش کردن چراغ");
  }
  lightsBtn?.addEventListener("click", () => {
    setLights(!body.classList.contains("lights-off"));
    const r = lightsBtn.getBoundingClientRect();
    moveLight(r.left + r.width / 2, r.top + r.height / 2 + 120);
  });
  addEventListener("pointermove", (e) => moveLight(e.clientX, e.clientY), { passive: true });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (body.classList.contains("lights-off")) setLights(false);
    if (body.classList.contains("menu-open")) setMenu(false);
  });

  // ---------- ۶) رفتن به صفحه‌ی دیگر با بسته شدن چشم ----------
  const samePath = (a, b) => a.replace(/index\.html$/, "") === b.replace(/index\.html$/, "");
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    if (a.getAttribute("href").startsWith("#")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (samePath(url.pathname, location.pathname) && url.search === location.search) return;
    e.preventDefault();
    if (reduce) { location.href = url.href; return; }
    body.classList.add("leaving");
    setTimeout(() => { location.href = url.href; }, 620);
  });
  // وقتی کاربر دکمه‌ی «برگشت» مرورگر را می‌زند
  addEventListener("pageshow", (e) => { if (e.persisted) body.classList.remove("leaving"); });

  // ---------- ۷) دروازه‌ی ورود (فقط صفحه‌ی اصلی، فقط بار اول) ----------
  const gate = $(".gate");
  if (gate) {
    let entered = false;
    try { entered = sessionStorage.getItem("horror-entered") === "1"; } catch (e) {}
    if (!entered) {
      gate.hidden = false;
      body.classList.add("gated", "no-scroll");
      $$("[data-enter]", gate).forEach((b) =>
        b.addEventListener("click", () => {
          S.set?.(b.dataset.enter === "sound");
          syncSound();
          try { sessionStorage.setItem("horror-entered", "1"); } catch (e) {}
          gate.classList.add("out");
          body.classList.remove("gated", "no-scroll");
          setTimeout(() => { gate.hidden = true; }, 900);
        })
      );
      setTimeout(() => $("[data-enter]", gate)?.focus({ preventScroll: true }), 1600);
    }
  }

  // ---------- ۸) ظاهر شدن بخش‌ها با اسکرول ----------
  const reveals = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  // شمارنده‌هایی که از صفر بالا می‌روند
  const counters = $$("[data-target]");
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        const el = en.target, end = +el.dataset.target;
        if (reduce) { el.textContent = fa(end); return; }
        const t0 = performance.now();
        (function step(now) {
          const k = Math.min((now - t0) / 1200, 1);
          el.textContent = fa(Math.round(end * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  }

  // ---------- ۹) چشم‌هایی که موس را دنبال می‌کنند ----------
  const irises = $$(".watcher i");
  if (irises.length && !reduce) {
    let px = innerWidth / 2, py = innerHeight / 2, queued = false;
    const update = () => {
      queued = false;
      irises.forEach((iris) => {
        const r = iris.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(d / 6, r.width * 0.22) / d;
        iris.style.translate = `${dx * k}px ${dy * k * 0.7}px`;
      });
    };
    addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
  }

  // ---------- ۱۰) کج شدن کارت‌ها زیر موس ----------
  if (finePointer && !reduce) {
    let active = null;
    const reset = (c) => {
      c.classList.remove("tilting");
      c.style.setProperty("--rx", "0deg");
      c.style.setProperty("--ry", "0deg");
    };
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest?.(".tilt");
      if (active && active !== card) reset(active);
      active = card;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.classList.add("tilting");
      card.style.setProperty("--ry", `${(px - 0.5) * 14}deg`);
      card.style.setProperty("--rx", `${(0.5 - py) * 12}deg`);
      card.style.setProperty("--gx", `${px * 100}%`);
      card.style.setProperty("--gy", `${py * 100}%`);
    }, { passive: true });
    document.addEventListener("pointerleave", () => { if (active) reset(active); active = null; });
  }

  // ---------- ۱۱) صحنه: عمق با موس، رعد و برق ----------
  const scene = $(".scene");
  if (scene && !reduce) {
    let tx = 0, ty = 0, mx = 0, my = 0;
    addEventListener("pointermove", (e) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    (function loop() {
      if (scrollY < innerHeight * 1.3) {
        mx += (tx - mx) * 0.06;
        my += (ty - my) * 0.06;
        scene.style.setProperty("--mx", mx.toFixed(3));
        scene.style.setProperty("--my", my.toFixed(3));
        scene.style.setProperty("--sy", Math.round(scrollY));
      }
      requestAnimationFrame(loop);
    })();

    const strike = () => {
      if (!document.hidden && scrollY < innerHeight && !body.classList.contains("gated")) window.FX.lightning();
      setTimeout(strike, 9000 + Math.random() * 12000);
    };
    setTimeout(strike, 5000);
  }

  // ---------- ۱۲) نوارهای متحرک: محتوا دوبار تکرار می‌شود تا بی‌وقفه بچرخد ----------
  $$(".marquee .track").forEach((t) => { t.innerHTML += t.innerHTML; });
})();

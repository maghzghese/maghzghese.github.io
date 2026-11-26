// =========================================================
// صداهای سایت — همه با کد ساخته می‌شوند، هیچ فایل صوتی لازم نیست.
// از Web Audio API استفاده می‌کنیم: مرورگر خودش موج صدا را می‌سازد.
// مرورگرها اجازه نمی‌دهند صدا قبل از اولین کلیک پخش شود؛
// برای همین صدا بعد از اولین کلیک یا لمس شروع می‌شود.
// =========================================================
window.Sound = (() => {
  const KEY = "horror-sound";
  let on = false;
  try { on = localStorage.getItem(KEY) === "on"; } catch (e) {}

  let ctx = null;     // موتور صدا
  let master = null;  // ولوم اصلی
  let noise = null;   // نویز سفید؛ مادّه‌ی خام باد، ضربه و رعد
  let amb = null;     // صدای محیط که دائم پخش می‌شود

  function ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      const comp = ctx.createDynamicsCompressor(); // نمی‌گذارد صدا گوش را اذیت کند
      master.connect(comp).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  // بالا رفتن و پایین آمدن ولوم یک صدا
  function env(g, t, peak, attack, release) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  }

  function noiseAt(t, dur) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.start(t, Math.random() * 2, dur);
    return n;
  }

  function osc(type, freq) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    return o;
  }

  // ---------- صدای محیط: بم تاریک + باد ----------
  function startAmbience() {
    if (amb || !ensure()) return;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(1, t + 4);
    out.connect(master);
    const nodes = [];

    // بم: سه موج نزدیک به هم که آرام «موج» می‌خورند
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 180; lp.Q.value = 4;
    const dg = ctx.createGain(); dg.gain.value = 0.07;
    lp.connect(dg).connect(out);
    [55, 55.4, 82.6].forEach((f) => { const o = osc("sawtooth", f); o.connect(lp); o.start(); nodes.push(o); });
    const lfo = osc("sine", 0.06); const lg = ctx.createGain(); lg.gain.value = 90;
    lfo.connect(lg).connect(lp.frequency); lfo.start(); nodes.push(lfo);

    // باد
    const wind = ctx.createBufferSource(); wind.buffer = noise; wind.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 450; bp.Q.value = 0.7;
    const wg = ctx.createGain(); wg.gain.value = 0.05;
    const w1 = osc("sine", 0.11); const w1g = ctx.createGain(); w1g.gain.value = 260;
    w1.connect(w1g).connect(bp.frequency); w1.start(); nodes.push(w1);
    const w2 = osc("sine", 0.17); const w2g = ctx.createGain(); w2g.gain.value = 0.03;
    w2.connect(w2g).connect(wg.gain); w2.start(); nodes.push(w2);
    wind.connect(bp).connect(wg).connect(out); wind.start(); nodes.push(wind);

    amb = { out, nodes };
  }

  function stopAmbience() {
    if (!amb || !ctx) return;
    const { out, nodes } = amb;
    amb = null;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    setTimeout(() => {
      nodes.forEach((n) => { try { n.stop(); } catch (e) {} });
      out.disconnect();
    }, 1400);
  }

  // ---------- افکت‌ها ----------
  // سه ضربه به در چوبی
  function knock(times = 3, gap = 0.42) {
    if (!on || !ensure()) return;
    const t0 = ctx.currentTime + 0.03;
    for (let i = 0; i < times; i++) {
      const t = t0 + i * gap;
      const o = osc("sine", 150);
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.14);
      const g = ctx.createGain(); env(g, t, 1, 0.004, 0.2);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.26);

      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 2;
      const ng = ctx.createGain(); env(ng, t, 0.6, 0.002, 0.07);
      noiseAt(t, 0.1).connect(f).connect(ng).connect(master);
    }
  }

  // رعد
  function thunder() {
    if (!on || !ensure()) return;
    const t = ctx.currentTime + 0.4 + Math.random() * 0.6;
    const f = ctx.createBiquadFilter(); f.type = "lowpass";
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(70, t + 3);
    const g = ctx.createGain(); env(g, t, 0.9, 0.08, 3.4);
    noiseAt(t, 3.6).connect(f).connect(g).connect(master);
  }

  // ضربان قلب
  function heartbeat(beats = 3) {
    if (!on || !ensure()) return;
    const t0 = ctx.currentTime + 0.05;
    for (let i = 0; i < beats; i++) {
      [0, 0.24].forEach((off, k) => {
        const t = t0 + i * 0.9 + off;
        const o = osc("sine", 70);
        o.frequency.setValueAtTime(k ? 60 : 72, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
        const g = ctx.createGain(); env(g, t, k ? 0.6 : 0.9, 0.01, 0.22);
        o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
      });
    }
  }

  // نجوا: نویز زیر و لرزان
  function whisper() {
    if (!on || !ensure()) return;
    const t = ctx.currentTime + 0.05;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3200; f.Q.value = 4;
    const l = osc("sine", 7); const lg = ctx.createGain(); lg.gain.value = 900;
    l.connect(lg).connect(f.frequency); l.start(t); l.stop(t + 2.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    noiseAt(t, 2.2).connect(f).connect(g).connect(master);
  }

  // وزوز لامپ خراب
  function buzz() {
    if (!on || !ensure()) return;
    const t = ctx.currentTime + 0.02;
    const o = osc("sawtooth", 100);
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    [[0, 0.08], [0.3, 0.0001], [0.7, 0.08], [1.4, 0.0001]].forEach(([at, v]) => g.gain.setValueAtTime(v, t + at));
    o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 1.5);
  }

  // به‌هم ریختن
  function glitch() {
    if (!on || !ensure()) return;
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < 6; i++) {
      const t = t0 + i * 0.09;
      const o = osc("square", 200 + Math.random() * 1400);
      const g = ctx.createGain(); env(g, t, 0.12, 0.003, 0.05);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.07);
    }
  }

  // ضربه‌ی آخر قصه
  function sting() {
    if (!on || !ensure()) return;
    const t = ctx.currentTime + 0.02;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2600;
    const g = ctx.createGain(); env(g, t, 0.4, 0.03, 2.6);
    f.connect(g).connect(master);
    [233, 247, 349, 466].forEach((fr) => {
      const o = osc("sawtooth", fr);
      o.frequency.setValueAtTime(fr, t);
      o.frequency.linearRampToValueAtTime(fr * 0.93, t + 2.5);
      o.connect(f); o.start(t); o.stop(t + 2.7);
    });
    const ng = ctx.createGain(); env(ng, t, 0.7, 0.002, 0.5);
    noiseAt(t, 0.6).connect(ng).connect(master);
    const b = osc("sine", 90);
    b.frequency.setValueAtTime(90, t); b.frequency.exponentialRampToValueAtTime(30, t + 0.6);
    const bg = ctx.createGain(); env(bg, t, 1, 0.005, 0.7);
    b.connect(bg).connect(master); b.start(t); b.stop(t + 0.8);
  }

  function set(value) {
    on = !!value;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
    if (on) startAmbience(); else stopAmbience();
  }

  return {
    isOn: () => on,
    set,
    start: () => { if (on) startAmbience(); },
    knock, thunder, heartbeat, whisper, buzz, glitch, sting,
  };
})();

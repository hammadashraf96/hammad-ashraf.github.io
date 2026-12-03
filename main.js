/* ==========================================================
   Hammad Ashraf — portfolio scripts
   1. Contact form settings (EmailJS)  ← fill these in
   2. Oscilloscope hero canvas
   3. Nav, scroll reveal, project filters, card glow
   4. Contact form
   ========================================================== */

/* ---------- 1. CONTACT FORM SETTINGS ----------
   From https://dashboard.emailjs.com :
     serviceId  → Email Services → your service ID   (service_xxxxxxx)
     templateId → Email Templates → your template ID (template_xxxxxxx)
     publicKey  → Account → General → Public Key
   In the template set:  Subject = {{subject}}
   Body can use: {{from_name}}, {{from_email}}, {{subject}}, {{topic}} (subject without prefix), {{message}}; set Reply-To = {{from_email}}.
   The public key is meant to be visible in browser code.
   Until all three are filled in, the form falls back to opening the visitor's email app. */
const EMAILJS = {
  serviceId: "service_gq1458w",
  templateId: "contacthammad",
  publicKey: "bmRPBZ7IgVQGrJv_w",
};
const SUBJECT_PREFIX = "GITHUB-Portfolio: ";
const CONTACT_EMAIL = "hammadashraf96@gmail.com";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 2. OSCILLOSCOPE HERO ---------- */
(function scope() {
  const canvas = document.getElementById("scope");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const freqEl = document.getElementById("meas-freq");
  const vppEl = document.getElementById("meas-vpp");

  const COLORS = { ch1: "#f5d90a", ch2: "#22d3ee", ch3: "#f472b6", grid: "rgba(255,255,255,0.055)", axis: "rgba(255,255,255,0.12)" };
  const DIV_X = 10, DIV_Y = 8;
  const TIME_PER_DIV = 0.005; // 5 ms/div, shown in the readout

  let w = 0, h = 0, dpr = 1;
  let mouseX = 0.62, targetX = 0.62, mouseInside = false;
  let t = 0, running = true, raf = 0;

  // A fixed pseudo-random CAN-style bit pattern for CH2
  const bits = [];
  let seed = 7;
  for (let i = 0; i < 256; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; bits.push((seed >> 16) & 1); }
  for (let i = 0; i < 256; i += 32) for (let j = 0; j < 6; j++) bits[i + j] = 1; // recessive gaps between frames

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!running || reduceMotion) draw();
  }

  function graticule() {
    const dx = w / DIV_X, dy = h / DIV_Y;
    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    for (let i = 1; i < DIV_X; i++) { const x = Math.round(i * dx) + .5; ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let j = 1; j < DIV_Y; j++) { const y = Math.round(j * dy) + .5; ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    // centre axes with minor ticks
    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath();
    const cx = Math.round(w / 2) + .5, cy = Math.round(h / 2) + .5;
    for (let x = 0; x < w; x += dx / 5) { ctx.moveTo(x, cy - 3); ctx.lineTo(x, cy + 3); }
    for (let y = 0; y < h; y += dy / 5) { ctx.moveTo(cx - 3, y); ctx.lineTo(cx + 3, y); }
    ctx.stroke();
  }

  function trace(color, fn, width = 1.6) {
    const step = Math.max(1.5, w / 900);
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) { const y = fn(x); x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    // phosphor glow: wide faint stroke, then a crisp core
    ctx.strokeStyle = color; ctx.globalAlpha = .16; ctx.lineWidth = width * 5; ctx.lineJoin = "round"; ctx.stroke();
    ctx.globalAlpha = .95; ctx.lineWidth = width; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    graticule();
    const dy = h / DIV_Y;

    // CH1 — sine; frequency follows the cursor
    const cycles = (1.5 + mouseX * 5.5) * Math.max(0.45, Math.min(1, w / 1000)); // fewer cycles on narrow screens
    const amp1 = dy * 1.15;
    const y1 = h * 0.5;
    const ch1 = (x) => y1 - Math.sin((x / w) * cycles * Math.PI * 2 - t * 1.4) * amp1 + Math.sin(x * 0.9 + t * 30) * 0.6;
    trace(COLORS.ch1, ch1, 1.8);

    // CH2 — scrolling CAN-style differential bit stream
    const y2 = h * 0.79, hi = dy * 0.55, bitW = Math.max(14, w / 70), edge = 3;
    const offset = (t * 60) % (bits.length * bitW);
    trace(COLORS.ch2, (x) => {
      const p = (x + offset) / bitW, i = Math.floor(p) % bits.length, f = (p - Math.floor(p)) * bitW;
      const cur = bits[i] ? 0 : 1, prev = bits[(i - 1 + bits.length) % bits.length] ? 0 : 1;
      const v = f < edge ? prev + (cur - prev) * (f / edge) : cur;
      return y2 - v * hi;
    }, 1.4);

    // CH3 — damped ring-down after each step
    const y3 = h * 0.2, period = w / 3.2;
    const shift = (t * 40) % period;
    trace(COLORS.ch3, (x) => {
      const p = ((x + shift) % period) / period;
      return y3 - Math.exp(-p * 7) * Math.sin(p * 46) * dy * 0.9;
    }, 1.3);

    // Cursor + measurement
    if (!reduceMotion) {
      const cx = mouseX * w;
      ctx.strokeStyle = "rgba(232,237,243,0.22)"; ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + .5, 0); ctx.lineTo(cx + .5, h); ctx.stroke(); ctx.setLineDash([]);
      const cy = ch1(cx);
      ctx.fillStyle = COLORS.ch1; ctx.shadowColor = COLORS.ch1; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    const freq = cycles / (DIV_X * TIME_PER_DIV);
    if (freqEl) freqEl.textContent = `FREQ ${freq.toFixed(1)} Hz`;
    if (vppEl) vppEl.textContent = `Vpp ${(2 * amp1 / dy).toFixed(2)} V`;
  }

  function loop() {
    mouseX += (targetX - mouseX) * 0.08;
    if (!mouseInside) targetX = 0.55 + Math.sin(t * 0.35) * 0.25; // idle sweep
    t += 1 / 60;
    draw();
    if (running) raf = requestAnimationFrame(loop);
  }

  const hero = canvas.parentElement;
  hero.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    targetX = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    mouseInside = true;
  });
  hero.addEventListener("pointerleave", () => { mouseInside = false; });

  window.addEventListener("resize", resize);
  resize();

  if (reduceMotion) { running = false; draw(); return; }

  // Pause when the hero is off-screen or the tab is hidden
  new IntersectionObserver(([entry]) => {
    const want = entry.isIntersecting && !document.hidden;
    if (want && !running) { running = true; raf = requestAnimationFrame(loop); }
    else if (!want && running) { running = false; cancelAnimationFrame(raf); }
  }).observe(hero);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); }
    else if (!running) { running = true; raf = requestAnimationFrame(loop); }
  });
  raf = requestAnimationFrame(loop);
})();

/* ---------- 3. NAV, REVEAL, FILTERS, GLOW ---------- */
(function ui() {
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 60}ms`;
    io.observe(el);
  });

  const buttons = document.querySelectorAll(".filter");
  const projects = document.querySelectorAll(".project");
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
    const f = b.dataset.filter;
    projects.forEach((p) => p.classList.toggle("hidden", f !== "all" && !p.dataset.tags.split(" ").includes(f)));
  }));

  projects.forEach((p) => p.addEventListener("pointermove", (e) => {
    const r = p.getBoundingClientRect();
    p.style.setProperty("--mx", `${e.clientX - r.left}px`);
    p.style.setProperty("--my", `${e.clientY - r.top}px`);
  }));

  document.getElementById("year").textContent = new Date().getFullYear();
})();

/* ---------- 4. CONTACT FORM ---------- */
(function contact() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const status = document.getElementById("form-status");
  const btn = document.getElementById("send-btn");
  const configured = EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey;

  const setStatus = (msg, cls = "") => { status.textContent = msg; status.className = `form-status mono ${cls}`; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (data.company_website) return; // honeypot: bots fill hidden fields

    let firstBad = null;
    form.querySelectorAll("input[required], textarea[required]").forEach((el) => {
      const ok = el.value.trim() && (el.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.classList.toggle("invalid", !ok);
      el.setAttribute("aria-invalid", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) { setStatus("> check the highlighted fields", "err"); firstBad.focus(); return; }

    const subject = SUBJECT_PREFIX + data.subject.trim();

    if (!configured) {
      const body = `${data.message.trim()}\n\n— ${data.name.trim()} <${data.email.trim()}>`;
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus("> opening your email app…");
      return;
    }

    btn.disabled = true; btn.textContent = "Sending…";
    setStatus("> transmitting…");
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS.serviceId,
          template_id: EMAILJS.templateId,
          user_id: EMAILJS.publicKey,
          template_params: {
            subject,                        // "GITHUB-Portfolio: …" — used as the email subject in your inbox
            topic: data.subject.trim(),     // the visitor's subject without the prefix — for the auto-reply body
            from_name: data.name.trim(),
            from_email: data.email.trim(),
            reply_to: data.email.trim(),
            message: data.message.trim(),
          },
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      form.reset();
      setStatus("✓ message received. I'll get back to you soon.", "ok");
    } catch (err) {
      console.error("Contact form error:", err);
      setStatus(`✗ couldn't send. Email me directly at ${CONTACT_EMAIL}`, "err");
    } finally {
      btn.disabled = false; btn.textContent = "Send message";
    }
  });

  form.addEventListener("input", (e) => { e.target.classList.remove("invalid"); e.target.removeAttribute("aria-invalid"); });
})();

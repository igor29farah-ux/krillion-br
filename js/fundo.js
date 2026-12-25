// Fundo das telas grandes: caverna escura com brasas e pó de ouro subindo devagar.
// Só roda quando o canvas está visível (telas ≥ 900px) e sem "reduzir movimento".
(function () {
  const cv = document.getElementById("fundo");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const reduz = matchMedia("(prefers-reduced-motion: reduce)");
  const largo = matchMedia("(min-width: 900px)");
  let W = 0, H = 0, dpr = 1, ps = [], raf = 0, mx = 0, my = 0, t0 = 0;

  function medir() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(110, (W * H) / 16000));
    ps = Array.from({ length: n }, () => nova(true));
  }
  function nova(espalha) {
    const ouro = Math.random() < 0.7;
    return {
      x: Math.random() * W, y: espalha ? Math.random() * H : H + 10,
      r: ouro ? 0.8 + Math.random() * 1.8 : 1.5 + Math.random() * 2.5,
      vy: 8 + Math.random() * 22, fase: Math.random() * 6.28, amp: 6 + Math.random() * 18,
      prof: 0.3 + Math.random() * 0.7, cor: ouro ? "255,206,90" : "255,140,50", vida: Math.random(),
    };
  }
  function quadro(t) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (t - (t0 || t)) / 1000); t0 = t;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const p of ps) {
      p.y -= p.vy * dt * p.prof; p.fase += dt * 0.8; p.vida += dt * 0.25;
      if (p.y < -20) Object.assign(p, nova(false));
      const x = p.x + Math.sin(p.fase) * p.amp + mx * 14 * p.prof, y = p.y + my * 10 * p.prof;
      const brilho = 0.35 + 0.65 * Math.abs(Math.sin(p.vida * 3.1));
      const g = ctx.createRadialGradient(x, y, 0, x, y, p.r * 5);
      g.addColorStop(0, `rgba(${p.cor},${0.85 * brilho * p.prof})`);
      g.addColorStop(1, `rgba(${p.cor},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r * 5, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  function liga() {
    cancelAnimationFrame(raf); raf = 0;
    if (!largo.matches || reduz.matches || document.hidden) { ctx.clearRect(0, 0, W, H); return; }
    medir(); t0 = 0; raf = requestAnimationFrame(quadro);
  }
  addEventListener("resize", () => { if (raf) medir(); else liga(); });
  addEventListener("pointermove", (e) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; }, { passive: true });
  document.addEventListener("visibilitychange", liga);
  largo.addEventListener?.("change", liga); reduz.addEventListener?.("change", liga);
  liga();
})();

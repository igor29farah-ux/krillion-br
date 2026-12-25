// Efeitos visuais do Krillion BR: partículas (pepitas, gemas, poeira) num canvas por cima da página.
// Tudo é decorativo: com "reduzir movimento" ligado, nada é desenhado.
(function () {
  const reduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cv, cx, parts = [], raf = 0, dpr = 1;

  function prepara() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.className = "fx-canvas"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    cx = cv.getContext("2d");
    const ajusta = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    ajusta(); addEventListener("resize", ajusta);
  }

  // formas desenhadas centradas em (0,0) com tamanho s
  const FORMAS = {
    pepita(s, c) { cx.beginPath(); cx.ellipse(0, 0, s, s * 0.78, 0, 0, 7); cx.fillStyle = c; cx.fill();
      cx.beginPath(); cx.ellipse(-s * 0.3, -s * 0.28, s * 0.28, s * 0.18, -0.5, 0, 7); cx.fillStyle = "rgba(255,255,255,.55)"; cx.fill(); },
    gema(s, c) { cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(s * 0.8, -s * 0.2); cx.lineTo(0, s); cx.lineTo(-s * 0.8, -s * 0.2); cx.closePath();
      cx.fillStyle = c; cx.fill(); cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(s * 0.8, -s * 0.2); cx.lineTo(0, -s * 0.1); cx.closePath(); cx.fillStyle = "rgba(255,255,255,.45)"; cx.fill(); },
    faisca(s, c) { cx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.32 : s, a = (i * Math.PI) / 4; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      cx.closePath(); cx.fillStyle = c; cx.fill(); },
    poeira(s, c) { cx.beginPath(); cx.arc(0, 0, s, 0, 7); cx.fillStyle = c; cx.fill(); },
  };

  function loop() {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    const agora = performance.now();
    parts = parts.filter((p) => agora - p.t0 < p.vida);
    for (const p of parts) {
      const t = (agora - p.t0) / 1000, k = (agora - p.t0) / p.vida;
      const x = p.x + p.vx * t + p.ax * t * t / 2, y = p.y + p.vy * t + p.g * t * t / 2;
      cx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      cx.rotate(p.r + p.vr * t);
      cx.globalAlpha = p.fade ? Math.max(0, 1 - Math.pow(k, 2.2)) : (k > 0.85 ? (1 - k) / 0.15 : 1);
      const s = p.s * (p.cresce ? 0.5 + k : 1);
      FORMAS[p.forma](s, p.cor);
    }
    cx.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function solta(lista) {
    if (reduzido()) return;
    prepara(); parts.push(...lista);
    if (!raf) raf = requestAnimationFrame(loop);
  }
  const sorteia = (a) => a[Math.floor(Math.random() * a.length)];

  // explosão a partir de um ponto (coordenadas da janela)
  function explode(x, y, { cores = ["#f6c33a"], formas = ["pepita"], n = 24, forca = 380, gravidade = 900, tam = [4, 9], vida = 1400, cima = 0.75 } = {}) {
    const t0 = performance.now(), l = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 2 * cima, v = forca * (0.45 + Math.random() * 0.75);
      l.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ax: 0, g: gravidade, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
        s: tam[0] + Math.random() * (tam[1] - tam[0]), cor: sorteia(cores), forma: sorteia(formas), t0: t0 + Math.random() * 60, vida: vida * (0.7 + Math.random() * 0.5), fade: true });
    }
    solta(l);
  }
  // nuvem de poeira (resposta errada)
  function poeira(x, y, n = 12) {
    const t0 = performance.now(), l = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110;
      l.push({ x: x + (Math.random() - 0.5) * 40, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 30, ax: 0, g: 60, r: 0, vr: 0,
        s: 3 + Math.random() * 5, cor: sorteia(["rgba(165,123,79,.55)", "rgba(201,162,111,.6)", "rgba(122,90,60,.45)"]), forma: "poeira", t0, vida: 700 + Math.random() * 400, fade: true, cresce: true });
    }
    solta(l);
  }
  // chuva de pepitas e gemas caindo do topo (fim de jogo)
  function chuva(cores, formas, n = 70, dur = 2600) {
    const t0 = performance.now(), l = [];
    for (let i = 0; i < n; i++) {
      l.push({ x: Math.random() * innerWidth, y: -20, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 200, ax: 0, g: 380, r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 6, s: 4 + Math.random() * 6, cor: sorteia(cores), forma: sorteia(formas), t0: t0 + Math.random() * dur * 0.6, vida: 2600, fade: false });
    }
    solta(l);
  }
  // número subindo até o valor (contagem)
  function conta(el, ate, ms = 900, fmt = (v) => v) {
    if (reduzido()) { el.textContent = fmt(ate); return; }
    const t0 = performance.now();
    (function q(a) { const k = Math.min(1, (a - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(ate * e)); if (k < 1) requestAnimationFrame(q); })(t0);
  }
  function centro(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

  window.KFx = { explode, poeira, chuva, conta, centro };
})();

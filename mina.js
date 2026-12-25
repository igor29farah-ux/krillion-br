// Animação pós-resposta: o carrinho desce o poço da mina até a profundidade da pontuação
// (pontos × 10 metros, como o "sink" do Krillion original) e volta cheio da pedra da faixa.
// Tempo inspirado no original: ~3 s de descida com desaceleração, pausa, contagem de pontos e o cartão.
(function () {
  const K = 0.8;            // pixels por metro
  const SUP = 130;          // altura da superfície (céu + chão) no "mundo"
  const FUNDO = 1120;       // metros desenhados
  const CAMADAS = [         // [até (m), cor da rocha]
    [80, "#dcc093"], [200, "#c9a26f"], [450, "#a57b4f"], [700, "#7a5a3c"], [920, "#56432f"], [FUNDO, "#3a3238"],
  ];
  const LINHAS = [[100, "Cascalho · 10"], [150, "Ouro de Tolo · 15"], [300, "Prata · 30"], [600, "Ouro · 60"], [850, "Esmeralda · 85"], [1000, "Diamante Bruto · 100"]];
  const CLIMA = [[45, "a luz do sol fica para trás"], [230, "o ar começa a esquentar"], [420, "só o eco das picaretas"], [730, "veios de quartzo na parede"], [940, "onde só os melhores chegam"]];
  const MINERIO = [[300, 600, "#e9edf3"], [600, 850, "#f6c33a"], [850, 1000, "#3fbf7f"], [1000, FUNDO, "#bfefff"]];
  const QTD = { 0: 0, 10: 2, 15: 3, 30: 4, 60: 5, 85: 6, 100: 7 };
  const FRASE = {
    0: "O carrinho voltou vazio.",
    10: "Resposta da superfície: quase todo mundo pensou nela.",
    15: "Brilhou… mas era pirita. Muita gente teve a mesma ideia.",
    30: "Boa! Um veio que pouca gente explora.",
    60: "Ouro de verdade. Poucos garimpeiros chegam aqui.",
    85: "Lá no fundo! Quase ninguém lembrou dessa.",
    100: "Diamante bruto! A resposta mais especial desta pergunta.",
  };
  // Como no original: começa devagar, acelera até a velocidade normal e freia ao chegar (easeInOutCubic).
  // No Krillion, uma resposta de 300 m estava em ~24% do caminho após 1 s e em ~96% após 2 s.
  const facil = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function montarMundo() {
    const h = SUP + FUNDO * K;
    let fundo = "", y0 = SUP;
    for (const [ate, cor] of CAMADAS) { const y1 = SUP + ate * K; fundo += `<rect x="0" y="${y0}" width="360" height="${y1 - y0 + 1}" fill="${cor}"/>`; y0 = y1; }
    // pedrinhas de minério nas paredes (posições fixas para ser igual em toda partida)
    let pedras = "", s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (const [a, b, cor] of MINERIO) for (let i = 0; i < 16; i++) {
      const d = a + rnd() * (b - a), x = rnd() < 0.5 ? 18 + rnd() * 90 : 252 + rnd() * 90;
      pedras += `<circle cx="${x.toFixed(0)}" cy="${(SUP + d * K).toFixed(0)}" r="${(2 + rnd() * 3).toFixed(1)}" fill="${cor}" opacity=".9"/>`;
    }
    const linhas = LINHAS.map(([m, t]) => { const y = SUP + m * K;
      return `<line x1="0" x2="360" y1="${y}" y2="${y}" class="mn-linha"/><text x="352" y="${y - 6}" text-anchor="end" class="mn-rot">${t.toUpperCase()}</text>`; }).join("");
    const clima = CLIMA.map(([m, t]) => `<text x="16" y="${SUP + m * K}" class="mn-clima">${t}</text>`).join("");
    return `<svg class="mn-mundo" viewBox="0 0 360 ${h}" width="360" height="${h}" preserveAspectRatio="xMidYMin slice">
      <rect width="360" height="${SUP}" class="mn-ceu"/>
      <circle cx="306" cy="34" r="16" fill="#ffd45c"/>
      ${fundo}
      <rect x="140" y="${SUP}" width="80" height="${FUNDO * K}" fill="#2a2124" opacity=".55"/>
      <g stroke="#7a4f22" stroke-width="6" stroke-linecap="round"><line x1="132" y1="${SUP}" x2="150" y2="40"/><line x1="228" y1="${SUP}" x2="210" y2="40"/><line x1="146" y1="58" x2="214" y2="58"/></g>
      <rect x="138" y="30" width="84" height="12" rx="3" fill="#8a5a2b"/><circle cx="180" cy="36" r="9" fill="#5c3a1a"/><circle cx="180" cy="36" r="4" fill="#c99858"/>
      <rect x="0" y="${SUP - 10}" width="140" height="12" fill="#b88a55"/><rect x="220" y="${SUP - 10}" width="140" height="12" fill="#b88a55"/>
      ${pedras}${linhas}${clima}
    </svg>`;
  }

  // ícones (vem do app): mapa pontos -> SVG
  function animar(caixa, { pts, icone, reduzido, aoChegar }, aoFim) {
    const prof = pts * 10;
    caixa.innerHTML = `
      <div class="mn-hud"><span><small>PROFUNDIDADE</small><b class="mn-prof">0 m</b></span><span><small>PONTOS</small><b class="mn-pts">+0</b></span></div>
      <div class="mn-janela"><div class="mn-trilho">${montarMundo()}</div>
        <div class="mn-cabo"></div>
        <div class="mn-carro"><div class="mn-carga"></div>
          <svg viewBox="0 0 60 40" class="mn-caixa"><path d="M4 6 H56 L50 30 H10Z" fill="#8a5a2b" stroke="#5c3a1a" stroke-width="2.5"/><path d="M9 14 H51 M11 22 H49" stroke="#6b4320" stroke-width="2"/><circle cx="18" cy="34" r="5" fill="#3d3d3d"/><circle cx="42" cy="34" r="5" fill="#3d3d3d"/><circle cx="18" cy="34" r="1.8" fill="#999"/><circle cx="42" cy="34" r="1.8" fill="#999"/></svg>
        </div>
        <div class="mn-raios"></div><div class="mn-flash"></div>
        <button class="mn-pular" type="button">pular ▸</button>
      </div>`;
    const janela = caixa.querySelector(".mn-janela"), mundo = caixa.querySelector(".mn-trilho");
    const carro = caixa.querySelector(".mn-carro"), cabo = caixa.querySelector(".mn-cabo");
    const elProf = caixa.querySelector(".mn-prof"), elPts = caixa.querySelector(".mn-pts"), carga = caixa.querySelector(".mn-carga");
    const altJanela = janela.clientHeight || 280, carroY = Math.round(altJanela * 0.42);
    const posMundo = (m) => carroY + 40 - (SUP + m * K);      // desloca o mundo para o carro ficar "em m metros"
    let fim = false, raf = 0;

    function encherCarro(rapido) {
      const n = QTD[pts] || 0;
      // pilha em pirâmide (de baixo para cima)
      const lugares = [[0, 0], [16, 0], [-16, 0], [8, -12], [-8, -12], [0, -24], [24, -8]].slice(0, n);
      carga.innerHTML = lugares.map(([x, y], i) => `<span class="mn-pedra" style="--x:${x}px;--y:${y}px;animation-delay:${rapido ? 0 : i * 0.07}s">${icone}</span>`).join("");
      if (pts >= 85) carro.classList.add("mn-brilha");
    }
    function concluir() {
      if (fim) return; fim = true; cancelAnimationFrame(raf);
      mundo.style.transform = `translateY(${posMundo(prof)}px)`;
      elProf.textContent = `${prof} m`; elPts.textContent = `+${pts}`;
      if (!carga.childElementCount) encherCarro(true);
      caixa.querySelector(".mn-pular").remove();
      aoFim();
    }
    caixa.querySelector(".mn-pular").onclick = concluir;
    janela.addEventListener("click", (e) => { if (!e.target.closest(".mn-pular")) concluir(); });

    mundo.style.transform = `translateY(${posMundo(0)}px)`;
    cabo.style.height = carroY + "px";
    if (reduzido) { encherCarro(true); return concluir(); }

    // 1) descida: 2,2 s + até 1 s conforme a profundidade (300 m ≈ 2,5 s como no original; 1000 m = 3,2 s)
    const dur = pts ? 2200 + 1000 * Math.min(1, prof / 1000) : 0;
    const t0 = performance.now();
    function quadro(agora) {
      const t = dur ? Math.min(1, (agora - t0) / dur) : 1, m = prof * facil(t);
      mundo.style.transform = `translateY(${posMundo(m)}px)`;
      elProf.textContent = `${Math.round(m)} m`;
      if (t < 1) { raf = requestAnimationFrame(quadro); return; }
      // 2) chegou: enche o carrinho com a pedra da faixa e conta os pontos (~0,5 s)
      carro.classList.add("mn-chegou");
      encherCarro(false);
      if (aoChegar) aoChegar({ janela, carro });
      const c0 = performance.now();
      (function contar(a) { const k = Math.min(1, (a - c0) / 450); elPts.textContent = `+${Math.round(pts * k)}`;
        if (k < 1 && !fim) requestAnimationFrame(contar); })(c0);
      // 3) cartão do resultado ~0,5 s depois (no original o cartão aparece ~3,5 s após responder)
      setTimeout(concluir, pts >= 85 ? 1100 : pts ? 750 : 900);
    }
    raf = requestAnimationFrame(quadro);
  }

  window.KMina = { animar, FRASE };
})();

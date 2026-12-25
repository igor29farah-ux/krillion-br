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

  // vigas de madeira que escoram o poço a cada 55 m
  function escoras() {
    let g = "";
    for (let d = 20; d < FUNDO; d += 55) { const y = SUP + d * K;
      g += `<rect x="108" y="${y}" width="144" height="7" fill="#5e3d1f" opacity=".85"/><rect x="108" y="${y}" width="144" height="2" fill="#8a5a2b" opacity=".8"/>` +
           `<rect x="106" y="${y - 30}" width="8" height="44" fill="#4a2f17" opacity=".8"/><rect x="246" y="${y - 30}" width="8" height="44" fill="#4a2f17" opacity=".8"/>`; }
    return g;
  }
  // carrinho de mina em aço rebitado, com alça, rodas raiadas e lanterna
  const CARRO_SVG = `<svg viewBox="0 0 120 100" class="mn-caixa" aria-hidden="true">
    <defs>
      <linearGradient id="ca-aco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa4ab"/><stop offset=".35" stop-color="#6c757c"/><stop offset="1" stop-color="#3a4046"/></linearGradient>
      <linearGradient id="ca-borda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dfe3"/><stop offset="1" stop-color="#7f888f"/></linearGradient>
      <linearGradient id="ca-brilho" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="ca-ferrugem"><stop offset="0" stop-color="#9a4f1c" stop-opacity=".75"/><stop offset="1" stop-color="#9a4f1c" stop-opacity="0"/></radialGradient>
      <radialGradient id="ca-lamp"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd45c"/><stop offset="1" stop-color="#ffb400" stop-opacity="0"/></radialGradient>
    </defs>
    <path d="M14 40 Q14 6 60 6 Q106 6 106 40" fill="none" stroke="#3a4046" stroke-width="4.5"/>
    <path d="M14 40 Q14 6 60 6 Q106 6 106 40" fill="none" stroke="#aab3b9" stroke-width="1.5" opacity=".7"/>
    <circle cx="60" cy="6" r="5" fill="none" stroke="#2b3035" stroke-width="3"/>
    <path d="M8 38 H112 L100 80 H20Z" fill="url(#ca-aco)" stroke="#23272b" stroke-width="2.5" stroke-linejoin="round"/>
    <g stroke="#2f353a" stroke-width="3" opacity=".9"><line x1="40" y1="40" x2="43" y2="79"/><line x1="80" y1="40" x2="77" y2="79"/></g>
    <g stroke="#b9c1c6" stroke-width="1" opacity=".5"><line x1="38.5" y1="41" x2="41.5" y2="78"/><line x1="78.5" y1="41" x2="75.5" y2="78"/></g>
    <ellipse cx="28" cy="66" rx="9" ry="6" fill="url(#ca-ferrugem)"/><ellipse cx="92" cy="52" rx="7" ry="5" fill="url(#ca-ferrugem)"/><ellipse cx="62" cy="74" rx="10" ry="4" fill="url(#ca-ferrugem)"/>
    <path d="M14 46 H106 L104 54 H16Z" fill="url(#ca-brilho)"/>
    <rect x="4" y="33" width="112" height="9" rx="3" fill="url(#ca-borda)" stroke="#23272b" stroke-width="2"/>
    <g fill="#2b3035">${[12, 26, 40, 54, 66, 80, 94, 108].map((x) => `<circle cx="${x}" cy="37.5" r="1.6"/>`).join("")}${[25, 46, 74, 95].map((x) => `<circle cx="${x}" cy="74" r="1.5"/>`).join("")}</g>
    <rect x="16" y="79" width="88" height="6" rx="2" fill="#2b3035"/>
    <g class="mn-roda" style="transform-origin:32px 88px"><circle cx="32" cy="88" r="11" fill="#1f2326" stroke="#4d555b" stroke-width="2.5"/><g stroke="#7d868c" stroke-width="2"><line x1="32" y1="78" x2="32" y2="98"/><line x1="22" y1="88" x2="42" y2="88"/><line x1="25" y1="81" x2="39" y2="95"/><line x1="39" y1="81" x2="25" y2="95"/></g><circle cx="32" cy="88" r="3.5" fill="#c3cad0"/></g>
    <g class="mn-roda" style="transform-origin:88px 88px"><circle cx="88" cy="88" r="11" fill="#1f2326" stroke="#4d555b" stroke-width="2.5"/><g stroke="#7d868c" stroke-width="2"><line x1="88" y1="78" x2="88" y2="98"/><line x1="78" y1="88" x2="98" y2="88"/><line x1="81" y1="81" x2="95" y2="95"/><line x1="95" y1="81" x2="81" y2="95"/></g><circle cx="88" cy="88" r="3.5" fill="#c3cad0"/></g>
    <g class="mn-lanterna"><circle cx="112" cy="54" r="13" fill="url(#ca-lamp)" opacity=".9"/><rect x="106" y="48" width="10" height="12" rx="2" fill="#3a4046"/><circle cx="111" cy="54" r="3.6" fill="#fff6c9"/></g>
  </svg>`;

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
      <defs><linearGradient id="mn-poco" x1="0" x2="1"><stop offset="0" stop-color="#120d0b" stop-opacity=".85"/><stop offset=".18" stop-color="#2a2124" stop-opacity=".55"/><stop offset=".82" stop-color="#2a2124" stop-opacity=".55"/><stop offset="1" stop-color="#120d0b" stop-opacity=".85"/></linearGradient></defs>
      <rect x="108" y="${SUP}" width="144" height="${FUNDO * K}" fill="url(#mn-poco)"/>
      ${escoras()}
      <g stroke="#6b5f57" stroke-width="3"><line x1="122" y1="${SUP}" x2="122" y2="${SUP + FUNDO * K}"/><line x1="238" y1="${SUP}" x2="238" y2="${SUP + FUNDO * K}"/></g>
      <g stroke="#9aa3a8" stroke-width="1" opacity=".55"><line x1="121" y1="${SUP}" x2="121" y2="${SUP + FUNDO * K}"/><line x1="237" y1="${SUP}" x2="237" y2="${SUP + FUNDO * K}"/></g>
      <g stroke="#7a4f22" stroke-width="7" stroke-linecap="round"><line x1="104" y1="${SUP}" x2="140" y2="26"/><line x1="256" y1="${SUP}" x2="220" y2="26"/><line x1="122" y1="74" x2="238" y2="74"/><line x1="128" y1="${SUP - 2}" x2="232" y2="78" stroke-width="4"/><line x1="232" y1="${SUP - 2}" x2="128" y2="78" stroke-width="4"/></g>
      <rect x="128" y="16" width="104" height="14" rx="3" fill="#8a5a2b" stroke="#5c3a1a" stroke-width="2"/><circle cx="180" cy="23" r="13" fill="#5c3a1a"/><circle cx="180" cy="23" r="9" fill="none" stroke="#c99858" stroke-width="2"/><circle cx="180" cy="23" r="3" fill="#c99858"/>
      <rect x="0" y="${SUP - 10}" width="108" height="12" fill="#b88a55"/><rect x="252" y="${SUP - 10}" width="108" height="12" fill="#b88a55"/>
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
        <div class="mn-carro"><div class="mn-halo"></div><div class="mn-farol"></div><div class="mn-carga"></div>${CARRO_SVG}</div>
        <div class="mn-raios"></div><div class="mn-flash"></div>
        <button class="mn-pular" type="button">pular ▸</button>
      </div>`;
    const janela = caixa.querySelector(".mn-janela"), mundo = caixa.querySelector(".mn-trilho");
    const carro = caixa.querySelector(".mn-carro"), cabo = caixa.querySelector(".mn-cabo");
    const elProf = caixa.querySelector(".mn-prof"), elPts = caixa.querySelector(".mn-pts"), carga = caixa.querySelector(".mn-carga");
    const altJanela = janela.clientHeight || 280, carroY = Math.round(altJanela * 0.3);
    carro.style.top = carroY + "px";
    const altCarro = carro.querySelector(".mn-caixa").getBoundingClientRect().height / (parseFloat(getComputedStyle(caixa).zoom) || 1) || 80;
    const posMundo = (m) => carroY + altCarro - 10 - (SUP + m * K);      // desloca o mundo para o carro ficar "em m metros"
    // faíscas das rodas raspando nos trilhos-guia durante a descida
    let ultFaisca = 0;
    function soltaFaisca(agora, vel) {
      if (agora - ultFaisca < 45 || vel < 0.15) return; ultFaisca = agora;
      const lado = Math.random() < 0.5 ? -1 : 1, f = document.createElement("i");
      f.className = "mn-faisca";
      f.style.left = `calc(50% + ${lado * (44 + Math.random() * 8)}px)`;
      f.style.top = carroY + altCarro * (0.55 + Math.random() * 0.3) + "px";
      f.style.setProperty("--dx", (lado * (8 + Math.random() * 26)).toFixed(0) + "px");
      f.style.setProperty("--dy", (-20 - Math.random() * 40).toFixed(0) + "px");
      janela.appendChild(f); setTimeout(() => f.remove(), 600);
    }
    let fim = false, raf = 0;

    function encherCarro(rapido) {
      const n = QTD[pts] || 0;
      // pilha em pirâmide (de baixo para cima)
      const lugares = [[0, 0], [24, 0], [-24, 0], [12, -17], [-12, -17], [0, -33], [34, -10]].slice(0, n);
      carga.innerHTML = lugares.map(([x, y], i) => `<span class="mn-pedra" style="--x:${x}px;--y:${y}px;animation-delay:${rapido ? 0 : i * 0.07}s">${icone}</span>`).join("");
      if (pts >= 85) carro.classList.add("mn-brilha");
    }
    function concluir() {
      if (fim) return; fim = true; cancelAnimationFrame(raf);
      mundo.style.transform = `translateY(${posMundo(prof)}px)`;
      carro.classList.remove("mn-descendo");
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
    if (dur) carro.classList.add("mn-descendo");
    let mAnt = 0;
    function quadro(agora) {
      const t = dur ? Math.min(1, (agora - t0) / dur) : 1, m = prof * facil(t);
      const vel = (m - mAnt) / Math.max(1, prof) * 60; mAnt = m;
      if (t < 0.96) soltaFaisca(agora, vel);
      mundo.style.transform = `translateY(${posMundo(m)}px)`;
      elProf.textContent = `${Math.round(m)} m`;
      if (t < 1) { raf = requestAnimationFrame(quadro); return; }
      // 2) chegou: enche o carrinho com a pedra da faixa e conta os pontos (~0,5 s)
      carro.classList.remove("mn-descendo"); carro.classList.add("mn-chegou");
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

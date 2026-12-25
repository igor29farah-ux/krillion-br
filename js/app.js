// Krillion BR — lógica do jogo (site estático, sem servidor)
(() => {
  // ---------- Configuração ----------
  const LANCAMENTO = "2026-11-24";   // dia do desafio nº 1 (horário de Brasília)
  const TEMPO = 25;                  // segundos por pergunta
  const N_GLOBAIS = 5, N_BR = 2;     // composição de cada rodada
  const SVG = {
    pedra: (c, b) => `<svg viewBox="0 0 40 40"><path d="M6 26 L10 14 L20 9 L31 12 L35 24 L28 32 L13 33 Z" fill="${c}" stroke="${b}" stroke-width="2"/><path d="M10 14 L18 19 L31 12 M18 19 L20 33" stroke="${b}" stroke-width="1.2" fill="none" opacity=".5"/></svg>`,
    cubo: (c, b) => `<svg viewBox="0 0 40 40"><path d="M20 5 L34 12 L34 28 L20 35 L6 28 L6 12Z" fill="${c}" stroke="${b}" stroke-width="2"/><path d="M6 12 L20 19 L34 12 M20 19 L20 35" stroke="${b}" stroke-width="1.5" fill="none"/></svg>`,
    pepita: (c, b) => `<svg viewBox="0 0 40 40"><path d="M7 24 C5 15 14 9 21 11 C29 8 36 15 33 24 C31 31 22 34 15 32 C10 31 8 28 7 24Z" fill="${c}" stroke="${b}" stroke-width="2"/><circle cx="15" cy="17" r="3" fill="#fff" opacity=".6"/></svg>`,
    esmeralda: (c, b) => `<svg viewBox="0 0 40 40"><path d="M13 5 H27 L35 13 V27 L27 35 H13 L5 27 V13Z" fill="${c}" stroke="${b}" stroke-width="2"/><path d="M15 11 H25 L29 15 V25 L25 29 H15 L11 25 V15Z" fill="#fff" opacity=".35"/></svg>`,
    diamante: (c, b) => `<svg viewBox="0 0 40 40"><path d="M10 7 H30 L37 16 L20 36 L3 16Z" fill="${c}" stroke="${b}" stroke-width="2"/><path d="M3 16 H37 M14 7 L20 16 L26 7 M20 16 L20 36 M10 7 L13 16 M30 7 L27 16" stroke="${b}" stroke-width="1.2" fill="none" opacity=".6"/></svg>`,
    vazia: () => `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="24" rx="16" ry="8" fill="#c99858" stroke="#8a6232" stroke-width="2"/><ellipse cx="20" cy="22" rx="11" ry="4.5" fill="#e8c48e"/><path d="M14 10 L26 22 M26 10 L14 22" stroke="#c9372c" stroke-width="3" stroke-linecap="round"/></svg>`,
  };
  // pontos: [emoji (compartilhar), nome, classe de cor, ícone]
  const FAIXAS = {
    0: ["❌", "Sem pontos", "t0", SVG.vazia()],
    10: ["🪨", "Cascalho", "t10", SVG.pedra("#b9b2a6", "#7d7568")],
    15: ["🃏", "Ouro de Tolo", "t15", SVG.cubo("#e9cf5a", "#a8891c")],
    30: ["🥈", "Prata", "t30", SVG.pepita("#dfe3ea", "#8b93a1")],
    60: ["🥇", "Ouro", "t60", SVG.pepita("#f6c33a", "#b3820b")],
    85: ["💚", "Esmeralda", "t85", SVG.esmeralda("#3fbf7f", "#1d7a4c")],
    100: ["💎", "Diamante Bruto", "t100", SVG.diamante("#bfefff", "#3a9cc0")],
  };
  const icone = (pts, tam = 24, extra = "") => `<span class="ic ${extra}" style="width:${tam}px;height:${tam}px">${FAIXAS[pts][3]}</span>`;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function placarHTML(lista, total = 7, novo = -1) {
    let h = lista.map((it, i) => icone(it.pts, 26, i === novo ? "novo" : "")).join("");
    for (let i = lista.length; i < total; i++) h += '<span class="vaz"></span>';
    return h;
  }

  // ---------- Utilidades ----------
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  function rngDe(seedStr) {               // PRNG determinístico (mesma sequência p/ todos)
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function embaralhar(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function hojeBR() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  }
  function diasEntre(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); }

  // ---------- Montagem das rodadas ----------
  // Escolhe 5 globais + 2 BR de 7 categorias diferentes, sem repetir perguntas já usadas.
  // Famílias de perguntas parecidas: nunca duas na mesma rodada e, de preferência, não em dias seguidos
  const GRUPOS = {
    animacao: "tv-g-001 tv-g-002 tv-g-008 tv-g-013 tv-g-017", herois: "tv-g-003 tv-g-015 liv-g-006 mit-g-003",
    personagens: "tv-g-005 tv-g-010 tv-g-012 liv-g-002 gam-g-001 gam-g-005 mit-g-002", filmes: "tv-g-004 tv-g-009 tv-g-011 tv-g-018 tv-br-005 mit-g-005",
    f1: "esp-g-004 esp-g-012 esp-br-005", futebol: "esp-g-002 esp-g-017 esp-br-002 esp-g-003 esp-br-001 esp-g-014 esp-br-004",
    olimpiada: "esp-g-001 esp-g-007 esp-g-013 esp-br-003 esp-g-016 esp-g-015", paises: "geo-g-001 geo-g-002 geo-g-003 geo-g-004 pal-g-SIA esp-g-008 geo-g-006",
    cidades: "geo-g-011 geo-br-001 geo-br-002", pop: "mus-g-003 mus-g-008 mus-g-009 mus-g-015 mus-g-010", rock: "mus-g-002 mus-br-004",
    musbr: "mus-br-001 mus-br-002 mus-br-003 mus-br-005 mus-br-006 mus-br-008", culinaria: "com-g-003 com-g-006 com-g-008 com-g-012 com-br-003",
    doces: "com-br-002 com-g-009 mar-g-010 com-g-013", animais: "nat-g-001 nat-g-003 nat-g-004 nat-g-005 nat-g-011 nat-g-012 nat-br-002 nat-br-004 nat-br-006 nat-br-007 nat-g-008",
    plantas: "nat-g-006 nat-g-009 nat-br-003 nat-br-001 cor-br-001", corpo: "cor-g-001 cor-g-002 cor-g-003 cor-br-003",
    doencas: "cor-g-004 cor-g-009 cor-br-005 cor-br-004", escritores: "cie-g-018 cie-br-005 liv-g-001 liv-br-001 liv-g-004 liv-g-005",
    ciencia: "cie-g-003 cie-br-003 cie-g-011 cie-g-014", mitologia: "cie-g-013 mit-g-004 mit-g-001 mit-br-001", carros: "mar-g-001 vei-g-002 vei-br-001 vei-g-003",
    games: "mar-g-012 gam-g-007 gam-g-002 mar-g-017", moda: "mar-g-005 mar-g-016 mar-g-009 mod-g-007 mod-g-001", historia: "cie-g-012 cie-br-006 cie-br-002",
  };
  const FAM = {};
  for (const [g, ids] of Object.entries(GRUPOS)) for (const id of ids.split(" ")) FAM[id] = g;
  function familia(id) {
    if (FAM[id]) return FAM[id];
    let m;
    if ((m = id.match(/^(geo-br-cid|geo-br-uf|pal-g-5|pal-g-T|pal-g-P|pal-g-C)/))) return m[1];
    if (/^pal-g-[A-Z][A-Z]$/.test(id)) return "pal-par";
    if ((m = id.match(/^(.*?)(-L|animal|fruta|corpo|esporte)[A-Z]$/))) return m[1] + m[2];
    return id;
  }
  // Escolhe 5 globais + 2 BR de 7 categorias e 7 famílias diferentes, sem repetir perguntas já usadas.
  // "recentes": família -> quão recente foi usada (0 = livre); famílias recentes vão para o fim da fila.
  function montarRodada(pool, rnd, usados, recentes = new Map()) {
    const livres = pool.filter((p) => !usados.has(p.id));
    const resta = {};
    for (const p of livres) resta[p.cat + p.br] = (resta[p.cat + p.br] || 0) + 1;
    const ordenar = (br) => embaralhar(livres.filter((p) => p.br === br), rnd)
      .sort((a, b) => (recentes.get(familia(a.id)) || 0) - (recentes.get(familia(b.id)) || 0) || resta[b.cat + b.br] - resta[a.cat + a.br]);
    const escolha = [], cats = new Set(), fams = new Set();
    for (const [br, n] of [[true, N_BR], [false, N_GLOBAIS]]) {
      let k = 0;
      for (const p of ordenar(br)) {
        if (k === n) break;
        const f = familia(p.id);
        if (!cats.has(p.cat) && !fams.has(f)) { escolha.push(p); cats.add(p.cat); fams.add(f); k++; }
      }
      if (k < n) return null;
    }
    return embaralhar(escolha, rnd);
  }
  // O calendário roda em ciclos: dentro de um ciclo nenhuma pergunta se repete.
  const cacheCiclos = {};
  function rodadaDoDia(pool, nDia) {
    let ciclo = 0, inicio = 0;
    for (;;) {
      if (!cacheCiclos[ciclo]) {
        const rnd = rngDe("krillion-br-ciclo-" + ciclo), usados = new Set(), dias = [], ultimo = new Map();
        for (;;) {
          const d = dias.length, rec = new Map();
          for (const [f, dia] of ultimo) if (d - dia <= 4) rec.set(f, 5 - (d - dia));   // usada nos últimos 4 dias
          const r = montarRodada(pool, rnd, usados, rec);
          if (!r) break;
          r.forEach((p) => { usados.add(p.id); ultimo.set(familia(p.id), d); });
          dias.push(r);
        }
        cacheCiclos[ciclo] = dias;
      }
      const dias = cacheCiclos[ciclo];
      if (nDia < inicio + dias.length) return dias[nDia - inicio];
      inicio += dias.length; ciclo++;
    }
  }

  // ---------- Estado ----------
  let BASE = [], rodada = [], atual = 0, itens = [], modo = "livre", chaveDia = null, nDia = 0;
  let fim = 0, tick = null, tentativas = new Set();

  function mostrar(tela) {
    document.querySelectorAll(".tela").forEach((t) => t.classList.remove("ativa"));
    $(tela).classList.add("ativa");
    document.body.classList.toggle("jogando", tela === "tela-jogo");
    window.scrollTo(0, 0);
    const palco = $("app"); if (palco) palco.scrollTop = 0;
  }
  // parallax da tela inicial
  addEventListener("pointermove", (e) => {
    const t = document.getElementById("tela-inicio"); if (!t || !t.classList.contains("ativa")) return;
    t.style.setProperty("--px", (e.clientX / innerWidth - 0.5).toFixed(3));
    t.style.setProperty("--py", (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });
  // faíscas douradas saindo do fim do texto enquanto a pessoa digita
  const medidor = document.createElement("canvas").getContext("2d");
  function faiscasDigitando(campo) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = campo.getBoundingClientRect(), cs = getComputedStyle(campo);
    medidor.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    const x = Math.min(r.right - 14, r.left + parseFloat(cs.paddingLeft) + medidor.measureText(campo.value).width + 2), y = r.top + r.height / 2;
    for (let k = 0; k < 3; k++) {
      const s = document.createElement("i"); s.className = "digita-faisca";
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.setProperty("--dx", (Math.random() * 36 - 10).toFixed(0) + "px");
      s.style.setProperty("--dy", (-10 - Math.random() * 30).toFixed(0) + "px");
      document.body.appendChild(s); setTimeout(() => s.remove(), 550);
    }
  }

  // ---------- Fluxo ----------
  function iniciar(m, ids) {
    modo = m; atual = 0; itens = [];
    if (m === "multi") {
      rodada = ids.map((id) => BASE.find((p) => p.id === id)).filter(Boolean);
      if (rodada.length < 7) return mostrar("tela-sala");
      return mpComecarRodada(0);
    }
    if (m === "diario") {
      const salvo = store.get(chaveDia);
      if (salvo) { itens = salvo.itens; rodada = itens.map((i) => BASE.find((p) => p.id === i.id)); return telaFim(); }
      rodada = rodadaDoDia(BASE, nDia);
    } else {
      // modo livre: aplica filtro de categorias se houver
      const sel = window.getCategoriasSelecionadas && window.getCategoriasSelecionadas();
      const pool = sel ? BASE.filter(p => sel.includes(p.cat)) : BASE;
      if (pool.length < 7) { alert("Selecione mais categorias (precisa de pelo menos 7 perguntas)."); return; }
      const vistas = store.get("kbr-vistas") || [];
      const evitar = new Set([...rodadaDoDia(BASE, nDia).map((p) => p.id), ...vistas]);
      const rec = new Map();
      vistas.slice(-35).forEach((id, i, a) => rec.set(familia(id), 1 + i / a.length));
      rodada = montarRodada(pool, Math.random, evitar, rec) || montarRodada(pool, Math.random, new Set(vistas.slice(-60)), rec)
        || montarRodada(pool, Math.random, new Set());
    }
    proxima();
  }

  function proxima() {
    if (atual >= rodada.length) return telaFim();
    const p = rodada[atual];
    if (modo === "multi") multiProgresso(false);
    { const v = (store.get("kbr-vistas") || []).filter((id) => id !== p.id); v.push(p.id); store.set("kbr-vistas", v.slice(-Math.floor(BASE.length * 0.6))); }
    tentativas = new Set(); limparCorrecao(); travado = false;
    $("progresso").textContent = `${atual + 1}/${rodada.length}`;
    $("placar").innerHTML = icone(60, 18) + " " + itens.reduce((s, i) => s + i.pts, 0);
    $("categoria").textContent = p.cat + (p.br ? " · 🇧🇷" : "");
    $("pergunta").textContent = p.q;
    const pq = $("placa-q"); pq.classList.remove("cai"); void pq.offsetWidth; pq.classList.add("cai");
    $("feedback").textContent = "";
    $("campo").value = "";
    mostrar("tela-jogo");
    $("campo").focus();
    fim = modo === "multi" && mp ? mp.prazo : performance.now() + TEMPO * 1000;
    clearInterval(tick);
    tick = setInterval(atualizarTimer, 100);
    atualizarTimer();
  }

  function atualizarTimer() {
    const resta = Math.max(0, fim - performance.now());
    const andou = 100 - resta / (TEMPO * 10);
    $("barra").style.width = andou + "%";
    $("carrinho").style.left = andou + "%";
    document.querySelector(".trilho").classList.toggle("alerta", resta < 6000);
    const seg = Math.ceil(resta / 1000), elT = $("tempo");
    if (elT.textContent !== String(seg)) elT.textContent = seg;
    elT.classList.toggle("alerta", resta < 6000);
    if (resta <= 0) encerrarPergunta(null);
  }

  // Correção de digitação (como no Krillion original): mostra a forma exata da lista e pede confirmação.
  // Enviar de novo o mesmo texto (ou tocar no botão) confirma; editar o texto cancela.
  let pendente = null;   // {i, k}
  function limparCorrecao() { pendente = null; $("correcao").hidden = true; }
  function responder(e) {
    if (e) e.preventDefault();
    if (travado) return;
    const p = rodada[atual], texto = $("campo").value;
    const k = KMatch.norm(texto);
    if (!k) return;
    if (pendente && pendente.k === k) { const i = pendente.i; limparCorrecao(); return acertou(i, texto); }
    limparCorrecao();
    const r = KMatch.conferir(p, texto);
    if (r.i !== undefined && r.exato) return acertou(r.i, texto);
    const fb = $("feedback");
    if (r.i !== undefined) {
      pendente = { i: r.i, k };
      fb.textContent = "";
      $("corr-digitado").textContent = texto.trim();
      $("corr-lista").textContent = p.r[r.i][0];
      $("correcao").hidden = false;
      return;
    }
    const letra = (p.q.match(/começa com a letra ([A-Z])/) || [])[1];
    const errouLetra = letra && texto.trim().normalize("NFD")[0].toUpperCase() !== letra;
    fb.textContent = tentativas.has(k) ? "Você já tentou essa." :
      errouLetra ? `Tem que começar com a letra ${letra}!` :
      r.erro === "ambigua" ? "Ficou parecido com mais de uma resposta — escreva de outro jeito." :
      "Não aceita — tente outra!";
    tentativas.add(k);
    { const r0 = $("campo").getBoundingClientRect(); KFx.poeira(r0.left + r0.width / 2, r0.bottom - 6, 14); }
    $("campo").classList.remove("shake"); void $("campo").offsetWidth; $("campo").classList.add("shake");
    $("campo").select();
  }

  // Resposta aceita: vai direto para a mina; a resposta aparece grande no topo enquanto o carrinho desce
  let travado = false;
  function acertou(i, texto) { encerrarPergunta(i, texto); }

  function encerrarPergunta(i, texto) {
    clearInterval(tick); limparCorrecao(); travado = false;
    const p = rodada[atual];
    const resp = i === null || i === undefined ? null : p.r[i];
    const pts = resp ? resp[1] : 0;
    itens.push({ id: p.id, resp: resp ? resp[0] : null, digitado: texto || null, pts });
    // revelação
    $("rev-categoria").textContent = p.cat + (p.br ? " · 🇧🇷" : "");
    $("rev-pergunta").textContent = p.q;
    const [, nome, cls] = FAIXAS[pts];
    const rr = $("rev-resposta");
    rr.className = "placa-papel rev-resposta " + cls;
    rr.innerHTML = `<span class="rr-nome">${resp ? esc(resp[0]) : i === null ? "Tempo esgotado" : "Você desistiu"}</span>` +
      `<span class="rr-faixa"><span class="ic">${FAIXAS[pts][3]}</span>${nome}${pts ? " · +" + pts : ""}</span>`;
    void rr.offsetWidth; rr.classList.add("cai");
    $("rev-resultado").innerHTML =
      `<p class="fx ${cls}"><span class="ic" style="width:26px;height:26px">${FAIXAS[pts][3]}</span> ${nome}</p>` +
      `<p class="nome">${resp ? "“" + esc(resp[0]) + "”" : i === null ? "Tempo esgotado" : "Você desistiu"}</p>` +
      `<p class="valor ${cls}">${pts ? "+" + pts + " pts" : "0 pts"} <span>· ${pts * 10} m</span></p>` +
      `<p class="nota">${KMina.FRASE[pts]}</p>`;
    const ul = $("rev-raras"); ul.innerHTML = "";
    const diamante = p.r.find((x) => x[1] === 100);
    const esmeraldas = embaralhar(p.r.filter((x) => x[1] === 85 && x !== resp), Math.random).slice(0, 4);
    for (const x of [diamante, ...esmeraldas]) {
      if (!x || x === resp) continue;
      const li = document.createElement("li");
      li.innerHTML = `${icone(x[1], 22)} <span>${esc(x[0])}</span> <em>${x[1]}</em>`;
      ul.appendChild(li);
    }
    atual++;
    $("rev-placar").innerHTML = placarHTML(itens, rodada.length, itens.length - 1);
    if (modo === "multi") { multiProgresso(atual >= rodada.length); renderRanking(); }
    $("rev-raras-card").hidden = modo === "multi";
    $("mp-rodada").hidden = modo !== "multi";
    $("btn-proxima").hidden = modo === "multi";
    if (modo === "multi") mpRender();
    $("btn-proxima").textContent = atual >= rodada.length ? "Ver resultado" : "Próxima";
    $("rev-detalhe").classList.remove("visivel");
    mostrar("tela-revela");
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    KMina.animar($("mina"), { pts, icone: FAIXAS[pts][3], reduzido, aoChegar: efeitoChegada(pts) }, () => {
      $("rev-detalhe").classList.add("visivel");
      $("btn-proxima").focus({ preventScroll: true });
      setTimeout(() => $("rev-resultado").scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" }), 250);
    });
  }

  // Efeito quando o carrinho chega ao fundo: explosão de pedras da faixa (mais forte quanto mais raro)
  const CORES = { 10: ["#b9b2a6", "#8d867a", "#d5cfc4"], 15: ["#e9cf5a", "#c9a82a", "#f6e08a"], 30: ["#eef1f6", "#b7bfcc", "#ffffff"],
    60: ["#ffd45c", "#f6c33a", "#e0a800", "#fff0a8"], 85: ["#3fbf7f", "#5fe0a0", "#1d9a5c", "#b8ffd9"], 100: ["#bfefff", "#7fd3ff", "#ffffff", "#e6f9ff"] };
  function efeitoChegada(pts) {
    return ({ janela, carro }) => {
      const [x, y] = KFx.centro(carro);
      if (!pts) return KFx.poeira(x, y, 16);
      const forte = pts >= 85, gema = pts >= 85;
      KFx.explode(x, y - 10, { cores: CORES[pts], formas: gema ? ["gema", "gema", "faisca"] : pts >= 30 ? ["pepita", "pepita", "faisca"] : ["pepita"],
        n: { 10: 10, 15: 14, 30: 20, 60: 30, 85: 42, 100: 64 }[pts], forca: forte ? 520 : 360, tam: forte ? [5, 11] : [4, 8] });
      if (forte) {
        janela.querySelector(".mn-raios").classList.add("on");
        janela.classList.remove("treme"); void janela.offsetWidth; janela.classList.add("treme");
      }
      if (pts === 100) {
        janela.querySelector(".mn-flash").classList.add("on");
        setTimeout(() => KFx.explode(x, y - 10, { cores: CORES[100], formas: ["faisca", "gema"], n: 40, forca: 640, tam: [4, 9] }), 260);
      }
    };
  }
  const TITULOS = [[600, "Lenda do garimpo!"], [450, "Garimpeiro de elite"], [320, "Faro para o raro"], [200, "Boa colheita"], [100, "Primeiras pepitas"], [0, "Só cascalho hoje…"]];

  function telaFim() {
    clearInterval(tick);
    const total = itens.reduce((s, i) => s + i.pts, 0);
    $("fim-total").textContent = "0";
    $("fim-titulo").textContent = TITULOS.find(([min]) => total >= min)[1];
    const emojis = itens.map((i) => FAIXAS[i.pts][0]).join("");
    $("fim-placar").innerHTML = placarHTML(itens, itens.length);
    const ol = $("fim-lista"); ol.innerHTML = "";
    itens.forEach((it) => {
      const p = BASE.find((x) => x.id === it.id);
      const [, nome, cls] = FAIXAS[it.pts];
      const li = document.createElement("li");
      li.innerHTML = `${icone(it.pts, 30)}<div><span class="q">${esc(p ? p.q : it.id)}</span><b>${esc(it.resp || "(sem resposta)")}</b></div><em class="${cls}">${it.pts}</em>`;
      ol.appendChild(li);
    });
    $("fim-ranking").hidden = modo !== "multi"; $("btn-voltar-sala").hidden = modo !== "multi";
    if (modo === "multi") { mpParar(); multiProgresso(true); setTimeout(renderRanking, 0); }
    const nova = modo !== "diario" || !store.get(chaveDia);   // não conta de novo ao só rever o resultado do dia
    if (nova) {
      const hist = historico();
      hist.push({ d: hojeBR(), m: modo, t: total });
      store.set("kbr-historico", hist.slice(-500));
    }
    if (modo === "diario" && !store.get(chaveDia)) {
      store.set(chaveDia, { total, itens });
      const ult = store.get("kbr-ultimo-dia"), seq = store.get("kbr-sequencia") || 0;
      store.set("kbr-sequencia", ult === nDia - 1 ? seq + 1 : 1);
      store.set("kbr-ultimo-dia", nDia);
    }
    const seq = store.get("kbr-sequencia");
    $("sequencia").textContent = modo === "diario" && seq ? `🔥 Sequência: ${seq} dia${seq > 1 ? "s" : ""}` : "";
    $("btn-compartilhar").dataset.texto =
      (modo === "diario" ? `Krillion BR #${nDia + 1}` : modo === "multi" ? "Krillion BR (com amigos)" : "Krillion BR (modo livre)") +
      ` — ${total}/700\n${emojis}\n${location.origin}${location.pathname}`;
    $("copiado").classList.add("oculto");
    atualizarInicio();
    mostrar("tela-fim");
    // animações da tela final: contagem, pedras aparecendo uma a uma e chuva de pepitas
    KFx.conta($("fim-total"), total, 1100);
    const fp = $("fim-placar"); fp.classList.remove("mostra");
    fp.querySelectorAll(".ic").forEach((el, i) => (el.style.animationDelay = 0.25 + i * 0.12 + "s"));
    void fp.offsetWidth; fp.classList.add("mostra");
    ol.querySelectorAll("li").forEach((el, i) => (el.style.animationDelay = 0.4 + i * 0.07 + "s"));
    if (total >= 250) {
      const cores = [...new Set(itens.filter((i) => i.pts >= 30).flatMap((i) => CORES[i.pts]))];
      setTimeout(() => KFx.chuva(cores.length ? cores : CORES[60], ["pepita", "gema", "faisca"], Math.min(110, 30 + total / 6)), 500);
    }
  }

  async function compartilhar() {
    const texto = $("btn-compartilhar").dataset.texto;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) return await navigator.share({ text: texto });
      await navigator.clipboard.writeText(texto);
      $("copiado").textContent = "Resultado copiado!";
    } catch {
      $("copiado").textContent = "Copie seu resultado:\n" + texto;   // quando o navegador bloqueia a cópia
    }
    $("copiado").classList.remove("oculto");
  }

  // Histórico de partidas deste aparelho (inclui desafios diários salvos antes do histórico existir)
  function historico() {
    let h = store.get("kbr-historico");
    if (!Array.isArray(h)) {
      h = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("kbr-diario-")) { const r = store.get(k); if (r && typeof r.total === "number") h.push({ d: k.slice(11), m: "diario", t: r.total }); }
        }
      } catch {}
      h.sort((x, y) => (x.d < y.d ? -1 : 1));
      store.set("kbr-historico", h);
    }
    return h;
  }
  function atualizarMedia() {
    const h = historico();
    if (!h.length) {
      $("media-valor").textContent = "—";
      $("media-det").textContent = "Jogue uma partida para começar a contar.";
      return;
    }
    const media = Math.round(h.reduce((s, x) => s + x.t, 0) / h.length);
    const recorde = Math.max(...h.map((x) => x.t));
    $("media-valor").textContent = media;
    $("media-det").textContent = `${h.length} partida${h.length > 1 ? "s" : ""} · recorde ${recorde}`;
  }

  function atualizarInicio() {
    atualizarMedia();
    const ult = store.get("kbr-ultimo-dia"), seq = store.get("kbr-sequencia") || 0;
    const seqAtiva = ult !== undefined && ult !== null && ult >= nDia - 1 ? seq : 0;
    $("ini-seq").textContent = seqAtiva ? `${seqAtiva} dia${seqAtiva > 1 ? "s" : ""}` : "—";
    const jogado = store.get(chaveDia);
    $("lbl-dia").textContent = `#${nDia + 1}`;
    $("btn-diario").firstChild.textContent = jogado ? "Ver resultado do dia " : "Desafio do dia ";
    $("aviso-diario").textContent = jogado ? `Você fez ${jogado.total} pts hoje. Volte amanhã para um novo desafio!` : "";
    $("aviso-diario").classList.toggle("oculto", !jogado);
  }

  // ---------- Jogar com amigos (salas de 2 a 6) ----------
  let partidaAtual = null;   // n da partida que este aparelho está jogando / jogou
  // ---------- Multiplayer em rodadas sincronizadas ----------
  // Cada jogador publica as respostas que já deu (res). Uma rodada termina quando todos responderam
  // ou quando o tempo acaba; os últimos 5 s aparecem como contagem regressiva para todo mundo.
  // Depois a tabela da rodada fica alguns segundos na tela e a próxima pergunta começa sozinha.
  const MP_RESULTADO = 8000, MP_FOLGA = 6000;
  let mp = null;   // { q, prazo, fase: "pergunta"|"fecha"|"resultado", ate, timer }
  function multiProgresso(fim) {
    if (!partidaAtual) return;
    KSala.progresso({ n: partidaAtual, q: itens.length, total: itens.reduce((s, i) => s + i.pts, 0), fim: !!fim,
      res: itens.map((i) => [i.resp ? String(i.resp).slice(0, 60) : null, i.pts]) });
  }
  function jogadoresDaPartida() {
    const e = KSala.estado();
    return e.jogadores.filter((j) => j.eu || (j.prog && j.prog.n === partidaAtual)).map((j) => {
      const res = j.eu ? itens.map((i) => [i.resp, i.pts]) : (Array.isArray(j.prog && j.prog.res) ? j.prog.res.slice(0, 7) : []);
      const limpo = res.map((r) => [Array.isArray(r) && r[0] != null ? String(r[0]).slice(0, 60) : null, Array.isArray(r) && FAIXAS[r[1]] ? r[1] : 0]);
      return { nick: j.nick, eu: j.eu, res: limpo };
    });
  }
  const totalAte = (j, q) => j.res.slice(0, q + 1).reduce((s, r) => s + r[1], 0);
  function todosResponderam(q) { const js = jogadoresDaPartida(); return js.length > 0 && js.every((j) => j.res.length > q); }

  function mpComecarRodada(q) {
    clearInterval(mp && mp.timer);
    mp = { q, prazo: performance.now() + TEMPO * 1000, fase: "pergunta", ate: 0, timer: null };
    atual = q;
    proxima();
    mp.timer = setInterval(mpTick, 150);
    mpTick();
  }
  function mpParar() { if (mp) clearInterval(mp.timer); mp = null; $("mp-conta").hidden = true; }
  function mpTick() {
    if (!mp || modo !== "multi") return mpParar();
    const agora = performance.now();
    if (mp.fase === "pergunta") {
      // todos já responderam: encurta para a contagem final de 5 s
      if (todosResponderam(mp.q) && mp.prazo - agora > 5000) { mp.prazo = agora + 5000; mp.todos = true; }
      if (itens.length <= mp.q) fim = mp.prazo;            // quem ainda está respondendo usa o mesmo prazo
      const resta = mp.prazo - agora;
      mostraConta(resta, itens.length > mp.q);
      if (resta <= 0) mp.fase = "fecha";
    }
    if (mp.fase === "fecha") {
      mostraConta(0, true);
      if (itens.length <= mp.q && $("tela-jogo").classList.contains("ativa")) encerrarPergunta(null);
      if (todosResponderam(mp.q) || agora > mp.prazo + MP_FOLGA) { mp.fase = "resultado"; mp.ate = agora + MP_RESULTADO; $("mp-conta").hidden = true; }
    }
    if (mp.fase === "resultado") {
      const resta = Math.max(0, mp.ate - agora);
      $("mp-prox").hidden = false;
      $("mp-prox-txt").textContent = mp.q + 1 < rodada.length ? `Próxima pergunta em ${Math.ceil(resta / 1000)} s` : `Ranking final em ${Math.ceil(resta / 1000)} s`;
      $("mp-prox-barra").style.width = (100 - (resta / MP_RESULTADO) * 100) + "%";
      if (resta <= 0) {
        const q = mp.q + 1;
        if (q < rodada.length) return mpComecarRodada(q);
        mpParar(); return telaFim();
      }
    }
    mpRender();
  }
  function mostraConta(resta, respondeu) {
    const el = $("mp-conta");
    if (resta > 5000) { el.hidden = true; el.dataset.n = ""; return; }
    const n = String(Math.max(0, Math.ceil(resta / 1000)));
    el.hidden = false;
    $("mp-conta-txt").textContent = mp && mp.todos ? "Todos responderam!" : respondeu ? "Fim da rodada em" : "Tempo acabando!";
    el.classList.toggle("urgente", !respondeu && !(mp && mp.todos));
    if (el.dataset.n !== n) {
      el.dataset.n = n; $("mp-conta-n").textContent = n;
      const b = $("mp-conta-n"); b.classList.remove("bate"); void b.offsetWidth; b.classList.add("bate");
    }
  }
  // tabela da rodada (na tela da resposta)
  function mpRender() {
    if (modo !== "multi" || !mp) return;
    const q = mp.q, aberta = mp.fase === "resultado";
    const js = jogadoresDaPartida();
    $("mp-rod-tit").textContent = `Rodada ${q + 1}/${rodada.length}`;
    const faltam = js.filter((j) => j.res.length <= q).length;
    $("mp-rod-st").textContent = aberta ? "resultado" : faltam ? `${faltam} ainda respondendo` : "todos responderam";
    if (!aberta) $("mp-prox").hidden = true;
    const ordem = js.map((j) => ({ j, tot: totalAte(j, aberta ? q : q - 1), r: j.res[q] }))
      .sort((x, y) => y.tot - x.tot || (y.r ? y.r[1] : -1) - (x.r ? x.r[1] : -1));
    const melhor = aberta ? Math.max(0, ...ordem.map((o) => (o.r ? o.r[1] : 0))) : 0;
    const html = ordem.map(({ j, tot, r }, i) => {
      let resp, pts;
      if (!r) { resp = `<span class="mp-pensa">⛏ respondendo…</span>`; pts = "—"; }
      else if (!aberta && !j.eu) { resp = `<span class="mp-ok">✔ respondeu</span>`; pts = "?"; }
      else {
        const [, nome, cls] = FAIXAS[r[1]];
        resp = r[0] ? `<span class="mp-resp ${cls}">${icone(r[1], 18)} ${esc(r[0])}</span>` : `<span class="mp-resp t0">${icone(0, 18)} sem resposta</span>`;
        pts = `<span class="${cls}">+${r[1]}</span>`;
      }
      const estrela = aberta && r && r[1] && r[1] === melhor ? ' <span class="mp-estrela" title="mais rara da rodada">★</span>' : "";
      return `<tr class="${j.eu ? "eu" : ""}"><td class="pos">${aberta ? i + 1 + "º" : ""}</td><td class="nome">${esc(j.nick)}${j.eu ? " <small>(você)</small>" : ""}${estrela}</td>` +
        `<td class="resp">${resp}</td><td class="pts">${pts}</td><td class="tot">${tot}</td></tr>`;
    }).join("");
    const tb = $("mp-rod-lista");
    if (tb.dataset.html !== html) { tb.dataset.html = html; tb.innerHTML = html; }
  }
  // ranking final
  function rankingDaPartida() {
    return jogadoresDaPartida().map((j) => ({ ...j, total: totalAte(j, 6), q: j.res.length, fim: j.res.length >= 7 }))
      .sort((a, b) => b.total - a.total || b.q - a.q);
  }
  function renderRanking() {
    if (modo !== "multi") return;
    mpRender();
    if (!$("tela-fim").classList.contains("ativa")) return;
    const r = rankingDaPartida();
    const medalha = ["🥇", "🥈", "🥉"];
    $("fim-rank-lista").innerHTML = r.map((j, i) => `<tr class="${j.eu ? "eu" : ""}"><td class="pos">${j.fim && i < 3 ? medalha[i] : i + 1 + "º"}</td>` +
      `<td class="nome">${esc(j.nick)}${j.eu ? " <small>(você)</small>" : ""}</td>` +
      `<td class="rods">${Array.from({ length: 7 }, (_, k) => j.res[k] ? `<span title="${esc(j.res[k][0] || "sem resposta")} · ${j.res[k][1]}">${icone(j.res[k][1], 16)}</span>` : '<span class="vazio"></span>').join("")}</td>` +
      `<td class="tot">${j.total}</td></tr>`).join("");
    const top = r.slice(0, 3);
    const ordemPodio = [1, 0, 2].filter((k) => top[k]);
    $("fim-podio").innerHTML = ordemPodio.map((k) => `<div class="degrau d${k + 1}${top[k].eu ? " eu" : ""}"><span class="med">${medalha[k]}</span><b>${esc(top[k].nick)}</b><em>${top[k].total}</em><i></i></div>`).join("");
    const falta = r.filter((j) => !j.fim).map((j) => j.nick);
    const todos = r.length && !falta.length;
    $("fim-rank-status").textContent = !r.length ? "" : todos ? `🏆 ${r[0].nick} venceu com ${r[0].total} pontos!` : `Aguardando: ${falta.join(", ")}`;
    $("fim-ranking").classList.toggle("final", !!todos);
  }
  function renderSala(e) {
    if (!$("tela-sala").classList.contains("ativa") && modo !== "multi") return;
    renderRanking();
    if (!e.codigo) return;
    $("sala-cod").textContent = e.codigo;
    $("sala-conta").textContent = `(${e.jogadores.length}/${KSala.MAX})`;
    $("sala-lista").innerHTML = e.jogadores.map((j, i) =>
      `<li class="${j.eu ? "eu" : ""}"><span class="av">${esc(j.nick.slice(0, 1).toUpperCase())}</span><b>${esc(j.nick)}${j.eu ? " <small>(você)</small>" : ""}</b>${i === 0 ? '<span class="host">👑 host</span>' : ""}</li>`).join("");
    const pode = e.souHost && e.jogadores.length >= KSala.MIN;
    $("btn-comecar").hidden = !e.souHost;
    $("btn-comecar").disabled = !pode;
    $("sala-status").textContent = e.souHost ? (pode ? "Todos prontos? Comece quando quiser." : "Esperando pelo menos mais 1 garimpeiro…")
      : `Aguardando ${e.host ? e.host.nick : "o host"} começar a partida…`;
    // o host começou uma partida nova: quem está no saguão entra junto
    if (e.partida && e.partida.estado === "jogo" && e.partida.n !== partidaAtual && $("tela-sala").classList.contains("ativa")
        && Array.isArray(e.partida.ids)) {
      partidaAtual = e.partida.n;
      iniciar("multi", e.partida.ids.map(String).slice(0, 7));
    }
  }
  function mostraSala(parte) {
    for (const id of ["sala-carregando", "sala-indisp", "sala-entrada", "sala-lobby"]) $(id).hidden = id !== parte;
  }
  async function abrirSala() {
    mostrar("tela-sala"); $("sala-msg").textContent = "";
    if (KSala.estado().codigo) { mostraSala("sala-lobby"); return renderSala(KSala.estado()); }
    mostraSala("sala-carregando");
    const r = await KSala.obterRoom();
    if (!$("tela-sala").classList.contains("ativa")) return;
    if (!r) return mostraSala("sala-indisp");
    $("sala-nick").value = store.get("kbr-apelido") || "";
    mostraSala("sala-entrada");
  }
  async function entrarSala(criar) {
    const nick = $("sala-nick").value.trim(), cod = $("sala-codigo").value.replace(/\D/g, "");
    if (!nick) { $("sala-msg").textContent = "Escolha um apelido."; return $("sala-nick").focus(); }
    if (!criar && !/^\d{4}$/.test(cod)) { $("sala-msg").textContent = "O código tem 4 números."; return $("sala-codigo").focus(); }
    store.set("kbr-apelido", nick);
    $("sala-msg").textContent = ""; mostraSala("sala-carregando");
    try {
      if (criar) await KSala.criar(nick); else await KSala.entrar(cod, nick, "existente");
      mostraSala("sala-lobby"); renderSala(KSala.estado());
    } catch (err) {
      mostraSala("sala-entrada");
      $("sala-msg").textContent = err.message === "cheia" ? "Essa sala já está cheia (máximo de 6)." :
        err.message === "andamento" ? "Essa sala está no meio de uma partida. Tente quando ela acabar." :
        err.message === "naoexiste" ? "Não achamos a sala " + cod + ". Confira o código com quem criou." :
        err.message === "indisponivel" ? "Não foi possível conectar." : "Não deu para entrar agora. Tente de novo.";
    }
  }
  async function comecarPartida() {
    const doDia = new Set(rodadaDoDia(BASE, nDia).map((p) => p.id));
    const r = montarRodada(BASE, Math.random, doDia) || montarRodada(BASE, Math.random, new Set());
    if (!r) return;
    $("btn-comecar").disabled = true;
    await KSala.iniciar(r.map((p) => p.id));
    renderSala(KSala.estado());
  }

  // ---------- Início ----------
  async function carregar() {
    const res = await fetch("data/perguntas.json");
    BASE = (await res.json()).perguntas;
    // Categorias
    const cats = [...new Set(BASE.map(p => p.cat))].sort();
    const temasEl = document.getElementById("temas-lista");
    if (temasEl) {
      temasEl.innerHTML = cats.map(c => `<label><input type="checkbox" value="${c}" checked> ${c}</label>`).join("");
      document.getElementById("temas-todas").onclick = () => temasEl.querySelectorAll("input").forEach(i => i.checked = true);
      document.getElementById("temas-nenhuma").onclick = () => temasEl.querySelectorAll("input").forEach(i => i.checked = false);
    }
    window.getCategoriasSelecionadas = () => {
      if (!temasEl) return null;
      const sel = [...temasEl.querySelectorAll("input:checked")].map(i => i.value);
      return sel.length === cats.length ? null : sel; // null = todas
    };
    const hoje = hojeBR();
    nDia = Math.max(0, diasEntre(LANCAMENTO, hoje));
    chaveDia = "kbr-diario-" + hoje;
    $("lista-faixas").innerHTML = [10, 15, 30, 60, 85, 100].map((k) => `<li>${icone(k, 22)}<b>${FAIXAS[k][1]}</b><em>${k}</em></li>`).join("");
    atualizarInicio();
    $("btn-diario").onclick = () => iniciar("diario");
    $("btn-livre").onclick = () => iniciar("livre");
    $("form-resposta").onsubmit = responder;
    $("btn-amigos").onclick = abrirSala;
    $("btn-criar-sala").onclick = () => entrarSala(true);
    $("btn-entrar-sala").onclick = () => entrarSala(false);
    $("sala-codigo").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); });
    $("sala-codigo").addEventListener("keydown", (e) => { if (e.key === "Enter") entrarSala(false); });
    $("btn-comecar").onclick = comecarPartida;
    $("btn-sair-sala").onclick = async () => { mpParar(); await KSala.sair(); partidaAtual = null; atualizarInicio(); mostrar("tela-inicio"); };
    $("btn-voltar-sala").onclick = () => { KSala.encerrarLobby(); mostrar("tela-sala"); mostraSala("sala-lobby"); renderSala(KSala.estado()); };
    KSala.onChange(renderSala);
    $("btn-pular").onclick = () => { if (!travado) { limparCorrecao(); encerrarPergunta(undefined); } };
    $("corr-sim").onclick = () => { if (pendente) { const i = pendente.i; limparCorrecao(); acertou(i, $("campo").value); } };
    $("campo").addEventListener("input", (e) => { if (e.inputType !== "deleteContentBackward") faiscasDigitando($("campo")); });
    $("campo").addEventListener("input", () => { if (pendente && KMatch.norm($("campo").value) !== pendente.k) limparCorrecao(); });
    $("btn-proxima").onclick = proxima;
    $("btn-compartilhar").onclick = compartilhar;
    $("btn-inicio").onclick = () => mostrar("tela-inicio");
  }
  carregar().catch((e) => { document.body.innerHTML = "<p style='padding:20px'>Erro ao carregar as perguntas. Recarregue a página.</p>"; console.error(e); });

  window.__KBR = { familia, rodadaDoDia: (n) => rodadaDoDia(BASE, n), base: () => BASE, ciclos: () => Object.values(cacheCiclos).map((c) => c.length) }; // p/ testes
})();

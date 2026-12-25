// Validação de respostas do Krillion BR.
// Funciona no navegador (window.KMatch) e no Node (module.exports) para testes.
(function (root) {
  const ARTIGOS = /^(o|a|os|as|um|uma|the|el|la|le)\s+/;

  function norm(s) {
    return s
      .toLowerCase()
      .normalize("NFKD").replace(/[̀-ͯ]/g, "")   // tira acentos
      .replace(/&/g, " e ")
      .replace(/[^a-z0-9 ]/g, " ")                          // tira pontuação
      .replace(/\s+/g, " ").trim()
      .replace(ARTIGOS, "");
  }

  // Variações aceitas da mesma resposta: plural e feminino simples.
  function variantes(k) {
    const v = new Set([k]);
    const add = (x) => { if (x && x.length >= 2) v.add(x); };
    if (k.endsWith("oes")) add(k.slice(0, -3) + "ao");
    if (k.endsWith("aes")) add(k.slice(0, -3) + "ao");
    if (k.endsWith("ns")) add(k.slice(0, -2) + "m");
    if (k.endsWith("es") && k.length > 4) add(k.slice(0, -2));
    if (k.endsWith("s") && k.length > 3) add(k.slice(0, -1));
    for (const x of [...v]) {                   // feminino -> masculino
      if (x.endsWith("ora")) add(x.slice(0, -1));
      if (x.endsWith("esa")) add(x.slice(0, -1));
      if (x.endsWith("eira")) add(x.slice(0, -1) + "o");
      if (x.endsWith("a") && x.length > 4) add(x.slice(0, -1) + "o");
    }
    return [...v];
  }

  // Distância de edição com transposição (Damerau/OSA): "hermoine" ~ "hermione" = 1
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const m = a.length, n = b.length;
    let pp = null, prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= n; j++) {
        let c = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c = Math.min(c, pp[j - 2] + 1);
        cur.push(c);
        if (c < best) best = c;
      }
      if (best > max) return max + 1;
      pp = prev; prev = cur;
    }
    return prev[n];
  }

  // Monta o índice de uma pergunta: chave normalizada -> índice da resposta
  function indexar(pergunta) {
    const idx = new Map();
    const chaves = pergunta.r.map((resp) => [resp[0]].concat(resp[2] || []).map(norm));
    // 1º os nomes exatos (têm prioridade), depois as formas sem plural
    chaves.forEach((ks, i) => ks.forEach((k) => { if (k && !idx.has(k)) idx.set(k, i); }));
    if (!pergunta.x) chaves.forEach((ks, i) => ks.forEach((k) => {
      if (k.endsWith("s") && k.length > 3 && !idx.has(k.slice(0, -1))) idx.set(k.slice(0, -1), i);
    }));
    return idx;
  }

  // Devolve {i: índice da resposta} | {erro: "vazio"|"invalida"|"ambigua"}
  function conferir(pergunta, texto) {
    if (!pergunta._idx) pergunta._idx = indexar(pergunta);
    const idx = pergunta._idx;
    let k0 = norm(texto);
    if (!k0) return { erro: "vazio" };
    // perguntas de palavras (terminação, tamanho, letras): só a forma exata — plural ou erro de digitação vira outra palavra
    if (pergunta.x) return idx.has(k0) ? { i: idx.get(k0), exato: true } : { erro: "invalida" };
    for (const k of variantes(k0)) if (idx.has(k)) return { i: idx.get(k), exato: true };

    // "rio Nilo", "queijo minas", "país Egito": tira a palavra que repete a pergunta
    if (!pergunta._gen) pergunta._gen = norm(pergunta.q).split(" ").filter((w) => w.length >= 3 && !["cite","uma","que","dos","das","sem","pelo","seu"].includes(w));
    const m = k0.match(/^([a-z]+) (?:(?:de|da|do|dos|das) )?(.+)$/);
    if (m && pergunta._gen.some((g) => g === m[1] || g === m[1] + "s" || g + "s" === m[1])) {
      for (const k of variantes(m[2])) if (idx.has(k)) return { i: idx.get(k), exato: true };
      k0 = m[2];
    }

    // Tolerância a erro de digitação: 1 letra (6+ letras), 2 letras (10+ letras)
    const max = k0.length >= 10 ? 2 : k0.length >= 6 ? 1 : 0;
    if (max === 0) return { erro: "invalida" };
    let melhor = max + 1, achados = new Set();
    for (const [k, i] of idx) {
      if (k.length < 5 || k[0] !== k0[0]) continue;   // erro de digitação na 1ª letra é raro e gera falsos acertos
      const d = lev(k0, k, max);
      if (d < melhor) { melhor = d; achados = new Set([i]); }
      else if (d === melhor && d <= max) achados.add(i);
    }
    if (melhor > max) return { erro: "invalida" };
    if (achados.size > 1) return { erro: "ambigua" };      // perto de 2 respostas diferentes
    return { i: [...achados][0], exato: false };
  }

  const api = { norm, variantes, lev, conferir };
  if (typeof module !== "undefined") module.exports = api; else root.KMatch = api;
})(this);

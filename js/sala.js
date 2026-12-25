// Modo "Jogar com amigos": salas de 2 a 6 pessoas usando a capacidade "room" do artefato no Claude.
// Não há servidor próprio: cada pessoa publica o próprio estado em "presence" (apelido, quando entrou,
// progresso). O host — quem entrou primeiro na sala — publica também a partida: as 7 perguntas e o início.
// Fora do Claude (ex.: GitHub Pages) usa sala-p2p.js (PeerJS), com a mesma interface.
(function () {
  const MAX = 6, MIN = 2;
  let room = null, sala = null, eu = null, ouvintes = [], desliga = null, tentou = false;

  async function obterRoom() {
    if (tentou) return room;
    tentou = true;
    // 1) dentro do Claude: capacidade "room" do artefato
    try {
      if (window.claude && typeof window.claude.use === "function")
        room = await Promise.race([window.claude.use("room"), new Promise((r) => setTimeout(() => r(null), 15000))]);
    } catch (e) { room = null; }
    // 2) fora do Claude (GitHub Pages etc.): conexão direta entre navegadores via PeerJS
    if (!room && window.KRoomP2P && !window.claude) {
      try { if (await window.KRoomP2P.disponivel()) room = window.KRoomP2P; } catch (e) { room = null; }
    }
    return room;
  }
  const codigoNovo = () => String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  const nomeSala = (c) => "krbr-" + c.toLowerCase();

  // jogadores da sala, ordenados por chegada; o primeiro é o host
  function jogadores() {
    if (!sala) return [];
    return sala.peers().filter((p) => p.kind === "viewer" && p.presence && typeof p.presence.nick === "string" && typeof p.presence.t0 === "number")
      .map((p) => ({ peer: p.peer, eu: p.sameTab, nick: String(p.presence.nick).slice(0, 18), t0: p.presence.t0,
        partida: p.presence.partida && typeof p.presence.partida === "object" ? p.presence.partida : null,
        prog: p.presence.prog && typeof p.presence.prog === "object" ? p.presence.prog : null }))
      .sort((a, b) => a.t0 - b.t0 || (a.peer < b.peer ? -1 : 1));
  }
  function host() { return jogadores()[0] || null; }
  function estado() {
    const js = jogadores(), h = js[0] || null;
    return { codigo: sala ? sala.name.slice(5) : null, jogadores: js.slice(0, MAX), host: h,
      souHost: !!(h && h.eu), partida: h && h.partida ? h.partida : null, conectado: sala ? sala.connected() : false };
  }
  function avisa() { const e = estado(); ouvintes.forEach((f) => { try { f(e); } catch (x) { console.error(x); } }); }

  async function entrar(codigo, nick, modo) {
    const r = await obterRoom();
    if (!r) throw new Error("indisponivel");
    await sair();
    sala = await r.join(nomeSala(codigo));
    eu = { nick: String(nick || "Garimpeiro").trim().slice(0, 18) || "Garimpeiro", t0: Date.now() };
    await sala.presence({ nick: eu.nick, t0: eu.t0, partida: null, prog: null });
    desliga = sala.onPeers(() => avisa(), () => avisa());
    // espera os outros responderem antes de decidir se a sala está cheia ou já em jogo
    await new Promise((res) => setTimeout(res, 1800));
    const js = jogadores(), pos = js.findIndex((j) => j.eu), h = js[0];
    const outros = js.filter((j) => !j.eu).length;
    if (modo === "nova" && outros > 0) { await sair(); throw new Error("ocupada"); }
    if (modo === "existente" && outros === 0) { await sair(); throw new Error("naoexiste"); }
    if (pos >= MAX) { await sair(); throw new Error("cheia"); }
    if (h && !h.eu && h.partida && h.partida.estado === "jogo" && Date.now() - (h.partida.n || 0) < 10 * 60 * 1000) { await sair(); throw new Error("andamento"); }
    avisa();
    return estado();
  }
  async function criar(nick) {
    for (let t = 0; t < 6; t++) {
      try { return await entrar(codigoNovo(), nick, "nova"); }
      catch (e) { if (e.message !== "ocupada") throw e; }
    }
    throw new Error("falhou");
  }
  async function sair() {
    if (desliga) { desliga(); desliga = null; }
    if (sala) { try { await sala.leave(); } catch (e) {} sala = null; }
    eu = null;
  }
  // host: começa a partida com estas perguntas
  async function iniciar(ids) {
    const e = estado();
    if (!e.souHost || e.jogadores.length < MIN) return false;
    const partida = { estado: "jogo", ids, n: Date.now() };
    await sala.presence({ partida });
    return true;
  }
  async function encerrarLobby() { if (sala && estado().souHost) await sala.presence({ partida: null }); }
  // progresso de cada jogador: pergunta atual, total e se terminou
  async function progresso(prog) { if (sala) await sala.presence({ prog }); }
  function onChange(fn) { ouvintes.push(fn); return () => { ouvintes = ouvintes.filter((f) => f !== fn); }; }

  window.KSala = { obterRoom, criar, entrar, sair, iniciar, encerrarLobby, progresso, onChange, estado, MIN, MAX };
})();

// Salas fora do Claude (GitHub Pages etc.) via PeerJS: os navegadores se conectam direto (WebRTC).
// O servidor público do PeerJS só serve para os navegadores se acharem; nenhum dado do jogo passa por ele.
// Uma sala = um "hub": o primeiro navegador que conseguir o id "krillionbr-v1-<código>" vira o hub e
// repassa a todos o estado (presence) de cada um. Se o hub sair, o próximo da fila assume o id.
// Expõe a mesma interface usada por sala.js: join(nome) → { name, peers(), onPeers(), presence(), connected(), leave() }.
(function () {
  const PREFIXO = "krillionbr-v1-";
  const PING = 4000, LIMITE = 13000;
  let carregando = null;

  function opcoesPeer() {
    // ?peerhost=localhost:9000 permite usar um servidor PeerJS próprio (testes)
    const q = new URLSearchParams(location.search).get("peerhost");
    if (!q) return { debug: 0 };
    const [host, port] = q.split(":");
    return { host, port: Number(port) || 9000, path: "/", secure: location.protocol === "https:", debug: 0 };
  }
  function carregarLib() {
    if (window.Peer) return Promise.resolve(true);
    if (!carregando) carregando = new Promise((res) => {
      const s = document.createElement("script");
      s.src = "js/peerjs.min.js"; s.onload = () => res(!!window.Peer); s.onerror = () => res(false);
      document.head.appendChild(s);
    });
    return carregando;
  }
  const idAleatorio = () => PREFIXO + "p-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  // cria um Peer; resolve com o peer aberto, ou rejeita com o tipo do erro ("unavailable-id" etc.)
  function abrirPeer(id) {
    return new Promise((res, rej) => {
      const p = new window.Peer(id, opcoesPeer());
      const t = setTimeout(() => { try { p.destroy(); } catch (e) {} rej(new Error("timeout")); }, 12000);
      p.once("open", () => { clearTimeout(t); res(p); });
      p.once("error", (e) => { clearTimeout(t); try { p.destroy(); } catch (x) {} rej(new Error(e && e.type || "erro")); });
    });
  }

  function criarSala(nome) {
    const hubId = PREFIXO + nome;
    let peer = null, souHub = false, meuId = null, saiu = false;
    let minha = {};                 // minha presence
    let todos = {};                 // id → presence (o que o hub mandou por último)
    let conexoes = new Map();       // hub: id → { conn, visto }
    let hubConn = null, ultimoHub = 0, ok = false;
    let ouvintes = [], timer = null;

    const snapshot = () => {
      const lista = [];
      if (meuId) lista.push({ peer: meuId, isMe: true, sameTab: true, kind: "viewer", guest: false, presence: Object.freeze({ ...minha }) });
      for (const [id, pr] of Object.entries(todos)) if (id !== meuId && pr) lista.push({ peer: id, isMe: false, sameTab: false, kind: "viewer", guest: false, presence: pr });
      return lista;
    };
    const avisa = () => setTimeout(() => { const s = snapshot(); ouvintes.forEach((h) => { try { h({ peers: s, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); }, 0);

    // ----- hub -----
    function estadoHub() { const o = { [meuId]: minha }; for (const [id, c] of conexoes) if (c.pres) o[id] = c.pres; return o; }
    function difundir() {
      todos = estadoHub();
      const msg = { t: "estado", peers: todos };
      for (const c of conexoes.values()) { try { if (c.conn.open) c.conn.send(msg); } catch (e) {} }
      avisa();
    }
    function virarHub(p) {
      souHub = true; peer = p; meuId = p.id; hubConn = null; ok = true;
      p.on("connection", (conn) => {
        conn.on("data", (d) => {
          if (!d || typeof d !== "object") return;
          const reg = conexoes.get(conn.peer) || { conn, pres: null, visto: 0 };
          reg.conn = conn; reg.visto = Date.now();
          if (d.t === "pres" && d.pres && typeof d.pres === "object") reg.pres = d.pres;
          conexoes.set(conn.peer, reg);
          if (d.t === "pres") difundir();
          else if (d.t === "ping") { try { conn.send({ t: "estado", peers: todos }); } catch (e) {} }
        });
        conn.on("close", () => { if (conexoes.get(conn.peer)?.conn === conn) { conexoes.delete(conn.peer); difundir(); } });
      });
      p.on("disconnected", () => { if (!saiu) try { p.reconnect(); } catch (e) {} });
      difundir();
    }
    function vigiaHub() {
      const agora = Date.now();
      for (const [id, c] of conexoes) if (agora - c.visto > LIMITE) { conexoes.delete(id); try { c.conn.close(); } catch (e) {} }
      difundir(); // reenvia o estado periodicamente (e avisa quem saiu)
    }

    // ----- cliente -----
    function conectarAoHub(p) {
      return new Promise((res, rej) => {
        souHub = false; peer = p; meuId = p.id;
        const conn = p.connect(hubId, { reliable: true, serialization: "json" });
        const t = setTimeout(() => rej(new Error("timeout")), 10000);
        conn.on("open", () => { hubConn = conn; ultimoHub = Date.now(); conn.send({ t: "pres", pres: minha }); });
        conn.on("data", (d) => {
          if (!d || d.t !== "estado" || typeof d.peers !== "object") return;
          ultimoHub = Date.now(); todos = d.peers;
          if (!ok) { ok = true; clearTimeout(t); res(); }
          avisa();
        });
        conn.on("close", () => { if (hubConn === conn) { hubConn = null; ultimoHub = 0; } });
        p.on("error", (e) => { if (e && e.type === "peer-unavailable" && !ok) { clearTimeout(t); rej(new Error("sem-hub")); } });
      });
    }
    async function assumirOuReconectar() {
      // hub caiu: quem chegou antes tenta assumir primeiro
      const fila = Object.entries(todos).filter(([id, pr]) => id !== hubId && pr && typeof pr.t0 === "number").sort((a, b) => a[1].t0 - b[1].t0).map(([id]) => id);
      const pos = Math.max(0, fila.indexOf(meuId));
      await new Promise((r) => setTimeout(r, 400 + pos * 1500));
      if (saiu || hubConn) return;
      try { const ph = await abrirPeer(hubId); const velho = peer; try { velho.destroy(); } catch (e) {} todos = {}; virarHub(ph); return; } catch (e) {}
      try { ok = false; await conectarAoHub(peer); } catch (e) {}
    }
    function vigiaCliente() {
      if (hubConn && hubConn.open) { try { hubConn.send({ t: "ping" }); } catch (e) {} }
      if (Date.now() - ultimoHub > LIMITE && !reconectando) { reconectando = true; try { if (hubConn) hubConn.close(); } catch (e) {} hubConn = null; assumirOuReconectar().finally(() => { reconectando = false; ultimoHub = Date.now(); }); }
    }
    let reconectando = false;

    return {
      name: nome,
      async iniciar() {
        try { virarHub(await abrirPeer(hubId)); }
        catch (e) {
          if (e.message !== "unavailable-id") throw e;
          const p = await abrirPeer(idAleatorio());
          try { await conectarAoHub(p); }
          catch (x) {
            // o hub existia mas não respondeu: tenta assumir a sala
            try { p.destroy(); } catch (y) {}
            virarHub(await abrirPeer(hubId));
          }
        }
        timer = setInterval(() => { if (souHub) vigiaHub(); else vigiaCliente(); }, PING);
      },
      peers: snapshot,
      onPeers(h) { ouvintes.push(h); avisa(); return () => { ouvintes = ouvintes.filter((x) => x !== h); }; },
      async presence(patch) {
        for (const [k, v] of Object.entries(patch || {})) { if (v === null || v === undefined) delete minha[k]; else minha[k] = v; }
        if (souHub) difundir();
        else { if (hubConn && hubConn.open) try { hubConn.send({ t: "pres", pres: minha }); } catch (e) {} avisa(); }
      },
      connected: () => !!peer && !peer.disconnected && (souHub || !!(hubConn && hubConn.open)),
      async leave() {
        saiu = true; clearInterval(timer); ouvintes = [];
        try { if (hubConn) hubConn.close(); } catch (e) {}
        try { if (peer) peer.destroy(); } catch (e) {}
      },
    };
  }

  window.KRoomP2P = {
    async disponivel() { return (await carregarLib()) && !!(window.RTCPeerConnection); },
    async join(nome) { const s = criarSala(nome); await s.iniciar(); return s; },
  };
})();

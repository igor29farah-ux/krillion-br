// Validacao de respostas do Krillion BR.
// Funciona no navegador (window.KMatch) e no Node (module.exports).
(function(global) {
  const NORMALIZE = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function match(resposta, lista) {
    const r = NORMALIZE(resposta);
    for (const item of lista) {
      const principal = NORMALIZE(item[0]);
      if (r === principal) return item;
      if (item[2]) {
        for (const alias of item[2]) {
          if (r === NORMALIZE(alias)) return item;
        }
      }
    }
    return null;
  }
  global.KMatch = { match, NORMALIZE };
})(typeof window !== 'undefined' ? window : global);

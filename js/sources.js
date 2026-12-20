window.DF = window.DF || {};

(function() {
  const C = DF.config, G = DF.github;

  function loadSources() {
    try {
      const raw = localStorage.getItem(C.SOURCES_KEY);
      const hasDefault = C.DEFAULT_SOURCE && C.DEFAULT_SOURCE.owner;
      if (raw === null) return hasDefault ? [ { ...C.DEFAULT_SOURCE } ] : [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return hasDefault ? [ { ...C.DEFAULT_SOURCE } ] : [];
      return arr.map(s => {
        const parsed = G.parseGithubUrl(s.url);
        return { ...s, ...(parsed || {}) };
      });
    } catch {
      return (C.DEFAULT_SOURCE && C.DEFAULT_SOURCE.owner) ? [ { ...C.DEFAULT_SOURCE } ] : [];
    }
  }
  function saveSources() {
    try { localStorage.setItem(C.SOURCES_KEY, JSON.stringify(DF.state.sources)); } catch {}
  }
  function loadSourceTokens() {
    try { return JSON.parse(localStorage.getItem(C.SOURCE_TOKENS_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveSourceTokens(tokens) {
    try { localStorage.setItem(C.SOURCE_TOKENS_KEY, JSON.stringify(tokens)); } catch {}
  }
  function getTokenFor(source) {
    return DF.state.sourceTokens[source.id] || '';
  }
  function getSavesSource() {
    return DF.state.sources.find(s => s.saveSaves) || null;
  }

  DF.state.sources = loadSources();
  DF.state.sourceTokens = loadSourceTokens();

  DF.sources = { loadSources, saveSources, loadSourceTokens, saveSourceTokens, getTokenFor, getSavesSource };
})();
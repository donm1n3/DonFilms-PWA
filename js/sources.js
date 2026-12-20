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

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function renderSourcesList() {
    const listEl = document.getElementById('sourcesList');
    const emptyEl = document.getElementById('sourcesEmpty');
    if (!listEl || !emptyEl) return;

    const sources = DF.state.sources || [];
    listEl.innerHTML = '';

    if (!sources.length) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    sources.forEach(src => {
      const card = document.createElement('div');
      card.className = 'source-card';

      const url = src.url || `${src.owner || ''}/${src.repo || ''}`;

      card.innerHTML = `
        <div class="source-card-top">
          <div class="source-card-name">${escHtml(src.name || src.repo || 'Источник')}</div>
          <button class="source-card-remove" type="button" title="Удалить источник" data-id="${escHtml(src.id)}">✕</button>
        </div>
        <div class="source-card-url">${escHtml(url)}</div>
        <div class="source-card-checks">
          <label class="source-card-check">
            <input type="checkbox" class="src-read" ${src.readMovies !== false ? 'checked' : ''} />
            Читать фильмы
          </label>
          <label class="source-card-check">
            <input type="checkbox" class="src-saves" ${src.saveSaves ? 'checked' : ''} />
            Сохранять сейвы
          </label>
        </div>
      `;

      card.querySelector('.source-card-remove').addEventListener('click', () => {
        removeSource(src.id);
      });

      card.querySelector('.src-read').addEventListener('change', (e) => {
        src.readMovies = e.target.checked;
        saveSources();
        try { if (DF.sync && DF.sync.updateSyncUI) DF.sync.updateSyncUI(); } catch {}
      });

      card.querySelector('.src-saves').addEventListener('change', (e) => {
        const checked = e.target.checked;
        // сохраняем сейвы только у одного источника
        if (checked) {
          DF.state.sources.forEach(s => { if (s !== src) s.saveSaves = false; });
        }
        src.saveSaves = checked;
        saveSources();
        renderSourcesList();
        try { if (DF.sync && DF.sync.updateSyncUI) DF.sync.updateSyncUI(); } catch {}
      });

      listEl.appendChild(card);
    });
  }

  function removeSource(id) {
    const idx = DF.state.sources.findIndex(s => s.id === id);
    if (idx === -1) return;
    const [removed] = DF.state.sources.splice(idx, 1);

    if (removed && DF.state.sourceTokens && DF.state.sourceTokens[removed.id]) {
      delete DF.state.sourceTokens[removed.id];
      saveSourceTokens(DF.state.sourceTokens);
    }

    saveSources();
    renderSourcesList();

    try { if (DF.sync && DF.sync.updateSyncUI) DF.sync.updateSyncUI(); } catch {}
    try { if (DF.sync && DF.sync.updateSourcesList) DF.sync.updateSourcesList(); } catch {}
  }

  DF.state.sources = loadSources();
  DF.state.sourceTokens = loadSourceTokens();

  DF.sources = {
    loadSources, saveSources, loadSourceTokens, saveSourceTokens,
    getTokenFor, getSavesSource, renderSourcesList, removeSource
  };
})();
window.DF = window.DF || {};

(function() {
  const C = DF.config, G = DF.github, U = DF.utils;

  // Алиасы: старые имена категорий → новые
  const CAT_ALIAS = {
    series: 'tv_shows'
  };
  const CANONICAL_CATS = ['movies', 'tv_shows', 'cartoons', 'cartoon_series', 'anime', 'anime_series'];

  async function fetchSourceJson(src) {
    const token = DF.sources.getTokenFor(src);
    if (token) {
      const res = await fetch(G.sourceApiUrl(src), {
        headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' },
        cache: 'no-cache'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.content && data.download_url) {
        const r2 = await fetch(data.download_url, { cache: 'no-cache' });
        if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
        return r2.json();
      }
      return JSON.parse(U.fromBase64(data.content));
    }
    const res = await fetch(G.sourceToJsonUrl(src) + '?t=' + Date.now(), { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function canonicalCat(cat) {
    if (!cat) return null;
    return CAT_ALIAS[cat] || cat;
  }

  function putItem(cats, id, item, fallbackCat) {
    if (!item || typeof item !== 'object' || !item.title) return;
    let cat = canonicalCat(item.category || item.cat || fallbackCat || null);
    if (!cat) {
      // Если категории нет — по наличию seasons: series (→ tv_shows) или movies
      cat = item.seasons ? 'tv_shows' : 'movies';
    }
    if (!cats[cat]) cats[cat] = {};
    cats[cat][id] = item;
  }

  function mergeRawInto(cats, raw) {
    if (!raw || typeof raw !== 'object') return;

    if (Array.isArray(raw)) {
      raw.forEach((item, i) => {
        if (!item?.title) return;
        const id = item.id || String(i);
        putItem(cats, id, item);
      });
      return;
    }

    const known = ['movies','tv_shows','series','cartoons','cartoon_series','anime','anime_series'];
    const hasAnyCat = known.some(k => raw[k] && typeof raw[k] === 'object' && !Array.isArray(raw[k]));
    if (hasAnyCat) {
      for (const cat of Object.keys(raw)) {
        const dict = raw[cat];
        if (!dict || typeof dict !== 'object' || Array.isArray(dict)) continue;
        const c = canonicalCat(cat);
        if (!cats[c]) cats[c] = {};
        for (const [id, item] of Object.entries(dict)) {
          putItem(cats, id, item, c);
        }
      }
      return;
    }

    for (const [id, item] of Object.entries(raw)) {
      if (!item || typeof item !== 'object') continue;
      putItem(cats, id, item);
    }
  }

  function readDbCache() {
    try {
      const raw = localStorage.getItem(C.DB_CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.ts || Date.now() - obj.ts > C.DB_CACHE_TTL) return null;
      if (!obj.cats && !obj.movies) return null;
      return obj;
    } catch { return null; }
  }
  function writeDbCache(cats) {
    try { localStorage.setItem(C.DB_CACHE_KEY, JSON.stringify({ ts: Date.now(), cats })); } catch {}
  }

  async function loadDatabase(force = false) {
    const st = DF.state;
    const els = st.els;
    if (st.dbCache && !force) return st.dbCache;

    const readSources = st.sources.filter(s => s.readMovies);
    if (!readSources.length) {
      st.dbCache = { cats: {} };
      try { localStorage.removeItem(C.DB_CACHE_KEY); } catch {}
      if (!els.catalog.hidden) DF.render.renderCatalog();
      if (!els.library.hidden) DF.render.renderLibrary();
      if (!els.history.hidden) DF.render.renderHistory();
      if (!els.collections.hidden) DF.render.renderCollections();
      if (!els.collectionDetail.hidden) DF.render.renderCollectionDetail();
      return st.dbCache;
    }

    const cached = !force && readDbCache();
    if (cached) {
      // совместимость со старым кэшем (movies/series)
      if (cached.cats) {
        st.dbCache = { cats: cached.cats };
      } else {
        const cats = {};
        if (cached.movies) cats.movies = cached.movies;
        if (cached.series) cats.tv_shows = cached.series;
        st.dbCache = { cats };
      }
      return st.dbCache;
    }

    const cats = {};
    const errors = [];
    for (const src of readSources) {
      try {
        const raw = await fetchSourceJson(src);
        if (raw && typeof raw === 'object' && !raw.movies && !raw.series
            && (raw.version !== undefined || Array.isArray(raw.history) || raw.ratings)) {
          throw new Error('Это файл сейвов, а не каталог. Укажите путь к catalog.json');
        }
        mergeRawInto(cats, raw);
        src._lastError = null;
      } catch (e) {
        src._lastError = e.message || String(e);
        errors.push(`${src.name}: ${src._lastError}`);
      }
    }

    st.dbCache = { cats };
    const hasData = Object.values(cats).some(c => Object.keys(c).length > 0);
    if (!errors.length && hasData) writeDbCache(cats);

    if (!els.catalog.hidden) DF.render.renderCatalog();
    if (!els.library.hidden) DF.render.renderLibrary();
    if (!els.history.hidden) DF.render.renderHistory();
    if (!els.collections.hidden) DF.render.renderCollections();
    if (!els.collectionDetail.hidden) DF.render.renderCollectionDetail();

    return st.dbCache;
  }

  function allItems(db) {
    const out = [];
    if (!db || !db.cats) return out;
    for (const [cat, dict] of Object.entries(db.cats)) {
      for (const [id, item] of Object.entries(dict || {})) {
        out.push({ id, category: cat, item });
      }
    }
    return out;
  }

  function getItem(db, id, category) {
    if (!db || !db.cats) return null;
    if (category && db.cats[category] && db.cats[category][id]) return db.cats[category][id];
    for (const dict of Object.values(db.cats)) {
      if (dict && dict[id]) return dict[id];
    }
    return null;
  }

  function categoryOf(db, id) {
    if (!db || !db.cats) return null;
    for (const [cat, dict] of Object.entries(db.cats)) {
      if (dict && dict[id]) return cat;
    }
    return null;
  }

  DF.db = {
    loadDatabase, fetchSourceJson, mergeRawInto, readDbCache, writeDbCache,
    allItems, getItem, categoryOf,
    CANONICAL_CATS
  };
})();
window.DF = window.DF || {};

(async function init() {
  console.log('[DF] main.js start');
  const st = DF.state, els = st.els, C = DF.config;

  try {
    if (screen.orientation && screen.orientation.unlock) {
      const p = screen.orientation.unlock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {}

  const l = DF.userdata.loadUserDataFromLocal(); if(l) st.userData = l;

  try { st.hideYear = localStorage.getItem(C.HIDE_YEAR_KEY)==='1'; } catch{}
  try { st.hideCount = localStorage.getItem(C.HIDE_COUNT_KEY)==='1'; } catch{}
  try { DF.nav.updateToggles(); } catch (e) { console.error('nav.updateToggles:', e); }

  try {
    const legacyToken = localStorage.getItem('donfilms_gh_token');
    if (legacyToken && st.sources.length) {
      const first = st.sources.find(s => s.saveSaves) || st.sources[0];
      const t = DF.sources.loadSourceTokens();
      if (first && !t[first.id]) { t[first.id] = legacyToken; DF.sources.saveSourceTokens(t); st.sourceTokens = t; }
      localStorage.removeItem('donfilms_gh_token');
    }
  } catch {}

  try { DF.player.initStarHandlers(); } catch (e) { console.error('player.initStarHandlers:', e); }
  try { DF.extras.init(); } catch (e) { console.error('extras.init:', e); }
  try { DF.sync.init(); } catch (e) { console.error('sync.init:', e); }
  try { DF.nav.init(); } catch (e) { console.error('nav.init:', e); }
  try { DF.season.init(); } catch (e) { console.error('season.init:', e); }
  try { DF.userdata.initProfileUI(); } catch (e) { console.error('userdata.initProfileUI:', e); }

  try { DF.sync.updateSyncUI(); } catch (e) { console.error('sync.updateSyncUI:', e); }
  try { DF.render.setState('idle'); } catch (e) { console.error('render.setState idle:', e); }

  const savesSrc = DF.sources.getSavesSource();
  if (savesSrc && DF.sources.getTokenFor(savesSrc)) {
    st.sync.status = 'ready';
    try { DF.sync.updateSyncUI(); } catch {}
    DF.sync.pullFromGitHub().catch(() => {});
  } else {
    st.sync.status = 'off';
    try { DF.sync.updateSyncUI(); } catch {}
  }

  try {
    await DF.db.loadDatabase();
  } catch (e) {
    console.warn('Не удалось загрузить базу при старте:', e);
  }
  if (!els.catalog.hidden) DF.render.renderCatalog();
  if (!els.library.hidden) DF.render.renderLibrary();
  if (!els.history.hidden) DF.render.renderHistory();
  if (!els.collections.hidden) DF.render.renderCollections();
  if (!els.collectionDetail.hidden) DF.render.renderCollectionDetail();

  try { DF.season.applyMode(DF.season.loadMode()); } catch (e) { console.error('season.applyMode:', e); }

  console.log('[DF] main.js done');
})();
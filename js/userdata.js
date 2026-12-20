window.DF = window.DF || {};

(function() {
  const C = DF.config, U = DF.utils;

  function normType(t) {
    if (t === 'series') return 'tv_shows';
    if (t === 'movie')  return 'movies';
    return t;
  }

  function normalizeUserData(obj) {
    const newStatus = {}, newWatched = {}, newWatchCount = {}, newWatchDates = {}, newActiveCycle = {};

    for (const [id, st] of Object.entries(obj.status || {})) {
      if (typeof st === 'string') {
        newStatus[id] = { state: st, date: null };
        if (st === 'watched') {
          newWatchCount[id] = 1;
          newWatchDates[id] = [U.localDateStr()];
        }
      } else {
        newStatus[id] = { state: st.state, date: st.date || null };
        if (st.state === 'watched') {
          newWatchCount[id] = obj.watchCount?.[id] || 1;
          newWatchDates[id] = (st.date ? [st.date] : [U.localDateStr()]);
        }
      }
    }

    for (const [id, seasons] of Object.entries(obj.watched || {})) {
      newWatched[id] = { cycle1: {}, cycle2: {} };
      let isV1Data = false;
      for (const [s, eps] of Object.entries(seasons)) {
        if (Array.isArray(eps)) {
          isV1Data = true;
          newWatched[id].cycle1[s] = {};
          eps.forEach(e => { newWatched[id].cycle1[s][e] = { date: null }; });
        } else {
          newWatched[id] = seasons;
          break;
        }
      }
      if (isV1Data && !newWatchCount[id]) newWatchCount[id] = 1;
    }

    if (obj.watchCount) Object.assign(newWatchCount, obj.watchCount);
    if (obj.watchDates) Object.assign(newWatchDates, obj.watchDates);
    if (obj.activeCycle) Object.assign(newActiveCycle, obj.activeCycle);

    // Миграция типов в истории и сборниках: series → tv_shows, movie → movies
    const newHistory = (Array.isArray(obj.history) ? obj.history : []).map(h => ({
      ...h,
      type: normType(h.type)
    }));

    const newCollections = (Array.isArray(obj.collections) ? obj.collections : [])
      .filter(c => c && c.id)
      .map(c => ({
        ...c,
        items: (Array.isArray(c.items) ? c.items : []).map(it => ({
          ...it,
          type: normType(it.type)
        }))
      }));

    return {
      version: 2,
      history: newHistory,
      ratings: obj.ratings || {},
      reviews: obj.reviews || {},
      notes: obj.notes || {},
      watched: newWatched,
      collections: newCollections,
      status: newStatus,
      watchCount: newWatchCount,
      watchDates: newWatchDates,
      activeCycle: newActiveCycle,
      updatedAt: obj.updatedAt || 0
    };
  }

  function loadUserDataFromLocal() {
    try { const raw = localStorage.getItem(C.USER_KEY); return raw ? normalizeUserData(JSON.parse(raw)) : null; } catch { return null; }
  }
  function saveUserDataToLocal() {
    try { localStorage.setItem(C.USER_KEY, JSON.stringify(DF.state.userData)); } catch {}
  }
  async function saveUserData() {
    DF.state.userData.updatedAt = Date.now();
    saveUserDataToLocal();
    if (DF.sync && DF.sync.schedulePush) DF.sync.schedulePush();
  }

  DF.userdata = { normalizeUserData, loadUserDataFromLocal, saveUserDataToLocal, saveUserData, normType };
})();
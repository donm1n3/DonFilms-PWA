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

  // --- Профиль ---
  const PROFILE_CACHE = { data: null, srcKey: null, ts: 0 };

  function getProfileSource() {
    const sources = (DF.state && DF.state.sources) || [];
    const saveSrc = sources.find(s => s && s.saveSaves && s.owner && s.repo);
    return saveSrc || null;
  }

  async function fetchApiJson(url, headers) {
    const res = await fetch(url + `&t=${Date.now()}`, { headers, cache: 'no-store' });
    if (!res.ok) throw new Error('API ' + res.status);
    const meta = await res.json();
    return JSON.parse(atob(meta.content.replace(/\n/g, '')));
  }

  async function fetchApiImage(url, headers) {
    const res = await fetch(url + `&t=${Date.now()}`, { headers, cache: 'no-store' });
    if (!res.ok) throw new Error('API img ' + res.status);
    const meta = await res.json();
    const mime = (meta.name && /\.png$/i.test(meta.name)) ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${meta.content.replace(/\n/g, '')}`;
  }

  async function fetchProfile() {
    const src = getProfileSource();
    if (!src) return null;

    const cacheKey = `${src.owner}/${src.repo}/${src.branch}`;
    if (PROFILE_CACHE.srcKey === cacheKey && Date.now() - PROFILE_CACHE.ts < 60_000) {
      return PROFILE_CACHE.data;
    }

    const token = DF.sources.getTokenFor(src);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    let profile = null;
    let avatarData = '';

    try {
      profile = await fetchApiJson(DF.github.getUserDataApiUrl(src), headers);
    } catch (e) {
      console.warn('[profile] API json failed:', e);
    }

    if (!profile) {
      try {
        const res = await fetch(`${DF.github.getUserDataUrl(src)}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error('raw ' + res.status);
        profile = await res.json();
      } catch (e) {
        console.warn('[profile] raw json failed:', e);
      }
    }

    if (!profile) return null;

    try {
      avatarData = await fetchApiImage(DF.github.getProfilePictureApiUrl(src), headers);
    } catch (e) {
      console.warn('[profile] API avatar failed:', e);
    }

    if (!avatarData) avatarData = DF.github.getProfilePictureUrl(src);

    profile.avatar = avatarData;

    PROFILE_CACHE.data = profile;
    PROFILE_CACHE.srcKey = cacheKey;
    PROFILE_CACHE.ts = Date.now();
    return profile;
  }

  function countWatched() {
    const ud = (DF.state && DF.state.userData) || {};
    const status = ud.status || {};
    const db = (DF.state && DF.state.dbCache) || null;

    let movies = 0, series = 0;

    for (const [id, st] of Object.entries(status)) {
      const state = typeof st === 'string' ? st : st?.state;
      if (state !== 'watched') continue;

      let type = null;
      if (db && db.items) {
        const item = db.items[id] || (Array.isArray(db.items) ? db.items.find(x => x && x.id === id) : null);
        if (item) type = item.type;
      }
      if (!type) type = ud.watched && ud.watched[id] ? 'tv_shows' : 'movies';

      if (type === 'tv_shows' || type === 'series') series++;
      else movies++;
    }

    // если сериалы отмечены через watched, но status не проставлен
    if (ud.watched) {
      for (const id of Object.keys(ud.watched)) {
        const st = status[id];
        const state = typeof st === 'string' ? st : st?.state;
        if (state === 'watched') continue;
        series++;
      }
    }

    return { movies, series, total: movies + series };
  }

  function renderProfile(profile) {
    const btn = document.getElementById('profileBtn');
    const empty = document.getElementById('profileEmpty');
    const content = document.getElementById('profileContent');
    if (!btn || !empty || !content) return;

    if (!profile) {
      btn.innerHTML = '';
      btn.classList.remove('is-ready');
      btn.title = 'Профиль не подключён';
      empty.hidden = false;
      content.hidden = true;
      return;
    }

    btn.innerHTML = `<img src="${profile.avatar}" alt="">`;
    btn.classList.add('is-ready');
    btn.title = profile.user || profile.name || profile.username || 'Профиль';

    empty.hidden = true;
    content.hidden = false;

    document.getElementById('profileAvatar').src = profile.avatar;

    const displayName = profile.user || profile.name || profile.username || '—';
    document.getElementById('profileName').textContent = displayName;
    document.getElementById('profileUser').textContent = profile.username ? '@' + profile.username : '';

    const descEl = document.getElementById('profileDesc');
    if (profile.description) {
      descEl.textContent = profile.description;
      descEl.hidden = false;
    } else {
      descEl.hidden = true;
    }

    const c = countWatched();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('profileMovies', c.movies);
    set('profileSeries', c.series);
    set('profileTotal', c.total);
  }

  async function refreshProfile() {
    const profile = await fetchProfile();
    renderProfile(profile);
    return profile;
  }

  function initProfileUI() {
    const btn = document.getElementById('profileBtn');
    const modal = document.getElementById('profileModal');
    const close = document.getElementById('profileCloseBtn');
    if (!btn || !modal) return;

    btn.addEventListener('click', async () => {
      modal.hidden = false;
      await refreshProfile();
    });

    close.addEventListener('click', () => { modal.hidden = true; });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.hidden = true;
    });

    setTimeout(refreshProfile, 300);
  }

  DF.userdata = {
    normalizeUserData, loadUserDataFromLocal, saveUserDataToLocal, saveUserData, normType,
    refreshProfile, initProfileUI, countWatched
  };
})();
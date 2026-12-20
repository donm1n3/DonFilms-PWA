window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, C = DF.config, U = DF.utils, G = DF.github;

  function updateSyncUI() {
    const b = els.syncBtn;
    if (!b) return;
    b.className = 'sync-btn';
    if (st.sync.status === 'syncing') b.classList.add('is-syncing');
    else if (st.sync.status === 'ready') b.classList.add('is-ready');
    else if (st.sync.status === 'error') b.classList.add('is-error');
    renderSourcesList();
  }

  async function pullFromGitHub() {
    const src = DF.sources.getSavesSource();
    const token = src && DF.sources.getTokenFor(src);
    if (!src || !token || st.sync.busy) return;
    st.sync.busy = true; st.sync.status = 'syncing'; st.sync.error = ''; updateSyncUI();
    try {
      const r = await fetch(G.getSavesApiUrl(src), {
        headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' },
        cache: 'no-cache'
      });
      if (r.status === 404) { st.sync.busy = false; return pushToGitHub({ force: true }); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      st.sync.remoteSha = data.sha;
      const remote = DF.userdata.normalizeUserData(JSON.parse(U.fromBase64(data.content)));
      const localTime = st.userData.updatedAt || 0;
      const remoteTime = remote.updatedAt || 0;
      const diff = Math.abs(localTime - remoteTime);
      if (diff > 2000 && localTime > 0 && remoteTime > 0) {
        st.sync.pendingRemoteData = remote;
        if (els.syncLocalTime) els.syncLocalTime.textContent = 'Обновлено: ' + new Date(localTime).toLocaleString();
        if (els.syncRemoteTime) els.syncRemoteTime.textContent = 'Обновлено: ' + new Date(remoteTime).toLocaleString();
        if (els.syncConflictModal) els.syncConflictModal.hidden = false;
        st.sync.status = 'error';
        st.sync.error = 'Выберите данные для синхронизации';
        return;
      }
      if (localTime === 0 && remoteTime > 0) {
        st.userData = remote; DF.userdata.saveUserDataToLocal(); DF.render.renderHistory();
        if (!els.library.hidden) DF.render.renderLibrary();
        if (!els.collections.hidden) DF.render.renderCollections();
      } else if (remoteTime === 0 && localTime > 0) {
        st.sync.busy = false; return pushToGitHub({ force: true });
      }
      st.sync.status = 'ready';
    } catch (e) { st.sync.status = 'error'; st.sync.error = e.message; }
    finally { st.sync.busy = false; updateSyncUI(); }
  }

  async function pushToGitHub(opts = {}) {
    const src = DF.sources.getSavesSource();
    const token = src && DF.sources.getTokenFor(src);
    if (!src || !token) return;
    if (st.sync.busy) { st.sync.pendingSync = true; return; }
    st.sync.busy = true; st.sync.pendingSync = false; st.sync.status = 'syncing'; st.sync.error = ''; updateSyncUI();
    try {
      if (!st.sync.remoteSha && !opts.force) {
        const r = await fetch(G.getSavesApiUrl(src), {
          headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' }
        });
        if (r.ok) st.sync.remoteSha = (await r.json()).sha;
        else if (r.status !== 404) throw new Error('HTTP ' + r.status);
      }
      const body = { message: 'sync', content: U.toBase64(JSON.stringify(st.userData, null, 2)), branch: src.branch };
      if (st.sync.remoteSha) body.sha = st.sync.remoteSha;
      const res = await fetch(G.getSavesApiUrl(src), {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      if (res.status === 409) { st.sync.remoteSha = null; st.sync.pendingSync = true; return; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      st.sync.remoteSha = (await res.json())?.content?.sha || st.sync.remoteSha;
      st.sync.status = 'ready';
    } catch (e) { st.sync.status = 'error'; st.sync.error = e.message; }
    finally {
      st.sync.busy = false; updateSyncUI();
      if (st.sync.pendingSync) setTimeout(() => pushToGitHub({ force: true }), 300);
    }
  }

  function schedulePush() {
    const src = DF.sources.getSavesSource();
    if (!src || !DF.sources.getTokenFor(src)) return;
    clearTimeout(st.sync.timer);
    st.sync.timer = setTimeout(() => pushToGitHub(), 1200);
  }

  function renderSourcesList() {
    const sources = st.sources;
    const list = document.getElementById('sourcesList');
    const empty = document.getElementById('sourcesEmpty');
    if (!list) return;
    const readSrcs = sources.filter(s => s.readMovies);
    const failed = readSrcs.filter(s => s._lastError);
    if (readSrcs.length && failed.length === readSrcs.length) {
      console.warn('Все источники фильмов недоступны:', failed.map(s => `${s.name}: ${s._lastError}`).join('; '));
    }
    list.innerHTML = '';
    if (empty) empty.hidden = sources.length > 0;
    sources.forEach(src => {
      const card = document.createElement('div');
      card.style.cssText = 'display:flex; flex-direction:column; gap:6px; padding:10px 12px; border:1px solid var(--border); border-radius:12px; background:rgba(255,255,255,.03);';
      const hasToken = !!DF.sources.getTokenFor(src);
      const err = src._lastError;
      const badges = [];
      if (src.readMovies) badges.push('<span style="font-size:10px; padding:2px 7px; border-radius:6px; background:rgba(90,140,255,.15); color:#9ab7ff; font-weight:700; letter-spacing:.06em;">ФИЛЬМЫ</span>');
      if (src.saveSaves)  badges.push('<span style="font-size:10px; padding:2px 7px; border-radius:6px; background:rgba(255,55,95,.18); color:#ff8aa3; font-weight:700; letter-spacing:.06em;">СЕЙВЫ</span>');
      if (hasToken)       badges.push('<span style="font-size:10px; padding:2px 7px; border-radius:6px; background:rgba(154,183,255,.15); color:#9ab7ff; font-weight:700; letter-spacing:.06em;">ТОКЕН</span>');
      if (err)            badges.push(`<span style="font-size:10px; padding:2px 7px; border-radius:6px; background:rgba(255,120,100,.15); color:#ff8a80; font-weight:700; letter-spacing:.06em;" title="${U.escapeHtml(err)}">ОШИБКА</span>`);
      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <div style="flex:1; min-width:0;">
            <div style="font-size:13.5px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${U.escapeHtml(src.name)}</div>
            <div style="font-size:11.5px; color:var(--muted); font-family:ui-monospace,monospace; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${U.escapeHtml(src.owner)}/${U.escapeHtml(src.repo)} · ${U.escapeHtml(src.path)} · ${U.escapeHtml(src.branch)}</div>
          </div>
          <button class="icon-btn icon-btn--danger" data-act="del" title="Удалить">✕</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:4px;">${badges.join('')}</div>
        <div style="display:flex; gap:16px; align-items:center;">
          <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
            <input type="checkbox" data-flag="readMovies" ${src.readMovies ? 'checked' : ''} style="accent-color:var(--accent);" /> фильмы
          </label>
          <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
            <input type="checkbox" data-flag="saveSaves" ${src.saveSaves ? 'checked' : ''} style="accent-color:var(--accent);" /> сейвы
          </label>
        </div>
      `;
      const delBtn = card.querySelector('[data-act="del"]');
      if (delBtn) delBtn.onclick = () => {
        if (!confirm(`Удалить источник «${src.name}»?`)) return;
        st.sources = st.sources.filter(s => s.id !== src.id);
        const t = DF.sources.loadSourceTokens(); delete t[src.id]; DF.sources.saveSourceTokens(t); st.sourceTokens = t;
        DF.sources.saveSources();
        st.dbCache = null;
        try { localStorage.removeItem(C.DB_CACHE_KEY); } catch {}
        updateSyncUI();
      };
      card.querySelectorAll('input[type="checkbox"][data-flag]').forEach(cb => {
        cb.onchange = () => {
          const flag = cb.dataset.flag;
          if (flag === 'saveSaves' && cb.checked) {
            st.sources.forEach(s => s.saveSaves = false);
            src.saveSaves = true;
          } else {
            src[flag] = cb.checked;
          }
          DF.sources.saveSources();
          st.dbCache = null;
          try { localStorage.removeItem(C.DB_CACHE_KEY); } catch {}
          updateSyncUI();
          if (flag === 'saveSaves' && src.saveSaves) {
            const t = DF.sources.getTokenFor(src);
            if (t) pullFromGitHub();
          }
        };
      });
      list.appendChild(card);
    });
    const diag = document.getElementById('sourcesDiag');
    if (diag) {
      const readSrcs2 = sources.filter(s => s.readMovies);
      const okCount = readSrcs2.filter(s => !s._lastError).length;
      const mCount = Object.keys(st.dbCache?.movies || {}).length;
      const sCount = Object.keys(st.dbCache?.series || {}).length;
      diag.textContent = readSrcs2.length
        ? `Источников фильмов: ${readSrcs2.length}, ок: ${okCount}. В базе: ${mCount} фильмов, ${sCount} сериалов.`
        : 'Нет источников с галочкой «Читать фильмы» — база будет пустой.';
      const lastErr = readSrcs2.map(s => s._lastError).filter(Boolean)[0];
      if (lastErr) diag.textContent += ' ⚠ ' + lastErr;
    }
  }

  function showSrcError(msg) {
    const e = document.getElementById('srcError');
    if (!e) return;
    if (!msg) { e.style.display = 'none'; e.textContent = ''; return; }
    e.style.display = 'block'; e.textContent = msg;
  }

  function init() {
    if (els.syncBtn) els.syncBtn.onclick = () => { els.syncModal.hidden = false; updateSyncUI(); };
    if (els.syncCloseBtn) els.syncCloseBtn.onclick = () => { if (els.syncModal) els.syncModal.hidden = true; };

    const srcAddBtn = document.getElementById('srcAddBtn');
    if (srcAddBtn) srcAddBtn.onclick = () => {
      showSrcError('');
      const nameEl = document.getElementById('srcName');
      const urlEl = document.getElementById('srcUrl');
      const tokEl = document.getElementById('srcToken');
      const readEl = document.getElementById('srcReadMovies');
      const saveEl = document.getElementById('srcSaveSaves');
      const name = nameEl ? nameEl.value.trim() : '';
      const url  = urlEl ? urlEl.value.trim() : '';
      const tok  = tokEl ? tokEl.value.trim() : '';
      const readMovies = readEl ? readEl.checked : false;
      const saveSaves  = saveEl ? saveEl.checked : false;
      if (!url) return showSrcError('Укажите ссылку на репозиторий.');
      if (!readMovies && !saveSaves) return showSrcError('Отметьте хотя бы одно: «Читать фильмы» или «Сохранять сейвы».');
      const parsed = G.parseGithubUrl(url);
      if (!parsed) return showSrcError('Не удалось разобрать ссылку. Пример: https://github.com/user/repo');
      const id = 'src_' + Date.now().toString(36);
      const src = { id, name: name || `${parsed.owner}/${parsed.repo}`, url, readMovies, saveSaves, ...parsed };
      if (saveSaves) st.sources.forEach(s => s.saveSaves = false);
      st.sources.push(src);
      DF.sources.saveSources();
      if (tok) {
        const t = DF.sources.loadSourceTokens(); t[id] = tok; DF.sources.saveSourceTokens(t); st.sourceTokens = t;
      }
      if (nameEl) nameEl.value = '';
      if (urlEl) urlEl.value = '';
      if (tokEl) tokEl.value = '';
      if (readEl) readEl.checked = true;
      if (saveEl) saveEl.checked = false;
      st.dbCache = null;
      try { localStorage.removeItem(C.DB_CACHE_KEY); } catch {}
      updateSyncUI();
      if (readMovies) DF.db.loadDatabase(true).then(() => {
        if (!els.catalog.hidden) DF.render.renderCatalog();
        if (!els.library.hidden) DF.render.renderLibrary();
      }).catch(() => {});
      if (saveSaves && tok) pullFromGitHub();
    };

    if (els.syncRefreshDbBtn) els.syncRefreshDbBtn.onclick = async () => {
      st.dbCache = null;
      const btn = els.syncRefreshDbBtn;
      const oldText = btn.textContent;
      try {
        btn.textContent = 'Загрузка...';
        btn.disabled = true;
        await DF.db.loadDatabase(true);
        if (!els.catalog.hidden) DF.render.renderCatalog();
        if (!els.library.hidden) DF.render.renderLibrary();
        renderSourcesList();
      } catch (e) { alert('Ошибка: ' + e.message); }
      finally { btn.textContent = oldText; btn.disabled = false; }
    };

    if (els.syncKeepLocal) els.syncKeepLocal.onclick = async () => {
      if (els.syncConflictModal) els.syncConflictModal.hidden = true;
      st.sync.pendingRemoteData = null;
      st.sync.status = 'syncing'; updateSyncUI();
      await pushToGitHub({ force: true });
    };

    if (els.syncKeepRemote) els.syncKeepRemote.onclick = () => {
      if (!st.sync.pendingRemoteData) return;
      st.userData = st.sync.pendingRemoteData;
      DF.userdata.saveUserDataToLocal();
      if (els.syncConflictModal) els.syncConflictModal.hidden = true;
      st.sync.pendingRemoteData = null;
      st.sync.status = 'ready'; updateSyncUI();
      DF.render.renderHistory();
      if(!els.library.hidden) DF.render.renderLibrary();
      if(!els.collections.hidden) DF.render.renderCollections();
      if(!els.catalog.hidden) DF.render.renderCatalog();
    };
  }

  DF.sync = { pullFromGitHub, pushToGitHub, schedulePush, updateSyncUI, renderSourcesList, showSrcError, init };
})();
window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, C = DF.config, U = DF.utils, P = DF.progress;

  const CAT_LABEL = {
    movies: 'Фильм',
    tv_shows: 'Сериал',
    series: 'Сериал',
    movie: 'Фильм',
    cartoons: 'Мультфильм',
    cartoon_series: 'Мультсериал',
    anime: 'Аниме',
    anime_series: 'Аниме-сериал'
  };

  function normCat(cat) {
    if (cat === 'series') return 'tv_shows';
    if (cat === 'movie')  return 'movies';
    return cat || 'movies';
  }
  function catLabel(cat) {
    const c = normCat(cat);
    return CAT_LABEL[c] || c || 'Фильм';
  }
  function categoryFor(id, fallbackType) {
    const fromDb = DF.db.categoryOf(st.dbCache, id);
    const item = DF.db.getItem(st.dbCache, id);
    return normCat(fromDb || fallbackType || (item?.seasons ? 'tv_shows' : 'movies'));
  }

  function buildRightHtml(id, year, type, extra = '') {
    const r = Number(st.userData.ratings[id]);
    const rText = r > 0 ? (Number.isInteger(r)?r.toFixed(0):r.toFixed(1)) : null;
    const yHtml = (year && !st.hideYear) ? `<span class="result-year">${U.escapeHtml(String(year))}</span>` : '';
    const rHtml = rText ? `<span class="rating-chip">${rText} ★</span>` : '';
    const tHtml = `<span class="result-badge">${U.escapeHtml(catLabel(type))}</span>`;
    return `<span class="result-right">${extra}${rHtml}${yHtml}${tHtml}<span class="result-arrow">▶</span></span>`;
  }

  function setState(name, opts={}) {
    if(name!=='player') els.frame.src='about:blank';
    for(const k in st.STATES) st.STATES[k].hidden = (k!==name);
    const showExtras = name==='player';
    els.caption.hidden = !showExtras; els.extras.hidden = !showExtras;
    if(!showExtras){ els.rating.hidden=true; els.statusWrap.hidden=true; els.seriesNav.hidden=true; }
    if(name==='error') els.errorText.textContent = opts.message||'';
    if(name==='results') renderResults(opts.matches);
    if(name==='history') renderHistory();
    if(name==='library') renderLibrary();
    if(name==='activity') DF.activity.renderActivity();
    if(name==='collections') renderCollections();
    if(name==='collectionDetail') renderCollectionDetail();
    if(name==='catalog') renderCatalog();
  }

  function renderResults(matches) {
    els.resultsList.innerHTML = '';
    matches.forEach(m => {
      const cat = categoryFor(m.id, m.category || m.type);
      const btn = document.createElement('button');
      btn.className = 'result-item'; btn.type = 'button'; btn.dataset.type = cat;
      btn.innerHTML = `<span class="result-title">${U.escapeHtml(m.title)}</span>${buildRightHtml(m.id, m.year, cat)}`;
      btn.onclick = () => DF.player.playItem(m); els.resultsList.appendChild(btn);
    });
  }

  async function renderHistory() {
    if(!st.dbCache) try { await DF.db.loadDatabase(); } catch{}
    els.historyList.innerHTML=''; els.historyEmpty.hidden = st.userData.history.length>0;
    st.userData.history.forEach(e => {
      const item = DF.db.getItem(st.dbCache, e.id);
      const cat = categoryFor(e.id, e.type);
      const year = e.year || item?.year || '';
      const btn = document.createElement('button');
      btn.className='result-item'; btn.type='button'; btn.dataset.type=cat;
      const hasSeasons = !!(item?.seasons);
      const donut = hasSeasons ? P.donutHtml(P.getProgress(e.id)) : '';
      btn.innerHTML = `
        ${donut}
        <span class="history-info">
          <div class="history-title-row"><span class="history-title">${U.escapeHtml(e.title)}</span></div>
          <span class="history-time">${U.timeAgo(e.ts)}</span>
        </span>
        ${buildRightHtml(e.id, year, cat)}
      `;
      btn.onclick = () => DF.player.playItem(e, true); els.historyList.appendChild(btn);
    });
  }

  async function renderLibrary() {
    if(!st.dbCache) try { await DF.db.loadDatabase(); } catch{}
    const items = [];
    DF.db.allItems(st.dbCache).forEach(({ id, category, item }) => {
      const stat = st.userData.status[id]?.state;
      if(stat==='planned') return;
      const hasSeasons = !!item.seasons;
      if (hasSeasons) {
        if(P.getProgress(id)>0 || stat==='abandoned') {
          items.push({ id, type: category, category, title: item.title, year: item.year||'', embed: item.embed, seasons: item.seasons, st: stat });
        }
      } else {
        if(stat==='watched' || Number(st.userData.ratings[id])>0) {
          items.push({ id, type: category, category, title: item.title, year: item.year||'', embed: item.embed, st: stat });
        }
      }
    });
    items.sort((a,b)=>(Number(st.userData.ratings[b.id])||0)-(Number(st.userData.ratings[a.id])||0)||a.title.localeCompare(b.title,'ru'));
    els.libraryList.innerHTML=''; els.libraryEmpty.hidden = items.length>0;
    items.forEach(it => {
      const donut = it.seasons ? P.donutHtml(P.getProgress(it.id)) : '';
      let c = st.userData.watchCount[it.id]||1;
      if (!it.seasons) c = (st.userData.watchDates[it.id]||[]).length || 1;
      const countHtml = (c>1 && !st.hideCount) ? `<span class="count-badge">x${c}</span>` : '';
      const btn = document.createElement('div');
      btn.className='result-item'; btn.dataset.type=normCat(it.type); btn.setAttribute('role','button');
      btn.innerHTML = `
        ${donut}
        <span class="result-title">${U.escapeHtml(it.title)}</span>
        ${buildRightHtml(it.id, it.year, it.type, countHtml)}
      `;
      btn.onclick = () => DF.player.playItem(it);
      els.libraryList.appendChild(btn);
    });
  }

  function renderCollections() {
    els.collectionsList.innerHTML=''; els.collectionsEmpty.hidden = st.userData.collections.length>0;
    st.userData.collections.forEach(col => {
      const row = document.createElement('div');
      row.className='result-item';
      row.innerHTML = `<span class="drag-handle" draggable="true">⠿</span><span class="result-title">${U.escapeHtml(col.name)}</span><span class="result-right"><span class="result-badge">${col.items.length} эл.</span><span class="result-arrow">▶</span></span>`;
      const handle = row.querySelector('.drag-handle');
      handle.ondragstart = e => { e.dataTransfer.setData('text', col.id); row.classList.add('is-dragging'); };
      handle.ondragend = () => { row.classList.remove('is-dragging'); };
      row.ondragover = e => { e.preventDefault(); row.classList.add('is-drag-over'); };
      row.ondragleave = () => row.classList.remove('is-drag-over');
      row.ondrop = async e => {
        e.preventDefault(); row.classList.remove('is-drag-over');
        const srcId = e.dataTransfer.getData('text');
        if(!srcId || srcId===col.id) return;
        const fi = st.userData.collections.findIndex(x=>x.id===srcId), ti = st.userData.collections.findIndex(x=>x.id===col.id);
        if(fi>-1&&ti>-1){ const [m]=st.userData.collections.splice(fi,1); st.userData.collections.splice(ti,0,m); await DF.userdata.saveUserData(); renderCollections(); }
      };
      row.onclick = (e) => {
        if (e.target.closest('.drag-handle')) return;
        openCollection(col.id);
      };
      els.collectionsList.appendChild(row);
    });
  }

  function openCollection(id) {
    st.currentCollectionId = id;
    st.collectionSearchMode = false;
    els.collectionSearch.hidden = true;
    els.collectionSearch.value = '';
    els.collectionAddBtn.textContent = 'Добавить';
    setState('collectionDetail');
  }

  function isMarkedItem(id) {
    if (Number(st.userData.ratings[id]) > 0) return true;
    if (st.userData.status[id]?.state) return true;
    const w = st.userData.watched[id];
    if (w && Object.values(w).some(cycle =>
      cycle && Object.values(cycle).some(season => season && Object.keys(season).length > 0)
    )) return true;
    return false;
  }

  async function renderCollectionDetail() {
    const col = st.userData.collections.find(c => c.id === st.currentCollectionId);
    if (!col) return setState('collections');
    els.collectionDetailTitle.textContent = col.name;
    if (!st.dbCache) try { await DF.db.loadDatabase(); } catch {}
    els.collectionYearBtn.hidden = st.collectionSearchMode;
    els.collectionFilterBtn.hidden = st.collectionSearchMode || col.id === C.PLANNED_COL_ID;
    els.collectionItemsList.innerHTML = '';
    if (st.collectionSearchMode) {
      const q = els.collectionSearch.value.trim();
      if (!q) return;
      const matches = DF.search.findMatches(st.dbCache || { cats: {} }, q);
      if (!matches.length) {
        els.collectionItemsList.innerHTML = '<p class="collection-empty">Ничего нет.</p>';
        return;
      }
      matches.forEach(m => {
        const inCol = col.items.some(x => x.id === m.id);
        const btn = document.createElement('button');
        btn.className = 'result-item';
        btn.type = 'button';
        btn.innerHTML = `<span class="result-title">${U.escapeHtml(m.title)}</span>` +
          `<span class="result-right">${buildRightHtml(m.id, m.year, m.type)}` +
          `<span style="color:#fff;margin-left:8px">${inCol ? '✓' : '+'}</span></span>`;
        btn.onclick = () => toggleCollectionItem(col, m);
        els.collectionItemsList.appendChild(btn);
      });
      return;
    }
    if(!col.items.length) { els.collectionItemsList.innerHTML = '<p class="collection-empty">Пусто.</p>'; return; }
    const visibleItems = st.collectionFilterHideMarked
      ? col.items.filter(it => !isMarkedItem(it.id))
      : col.items;
    if (!visibleItems.length) {
      els.collectionItemsList.innerHTML = '<p class="collection-empty">Пусто.</p>';
      return;
    }
    visibleItems.forEach(it => {
      const full = DF.db.getItem(st.dbCache, it.id, it.type);
      if(!full) return;
      const cat = categoryFor(it.id, it.type || (full.seasons ? 'tv_shows' : 'movies'));
      let c = st.userData.watchCount[it.id]||1;
      if (!full.seasons) c = (st.userData.watchDates[it.id]||[]).length || 1;
      const countHtml = (c>1 && !st.hideCount) ? `<span class="count-badge">x${c}</span>` : '';
      const row = document.createElement('div');
      row.className='result-item';
      row.innerHTML = `<span class="drag-handle" draggable="true">⠿</span><span class="result-title">${U.escapeHtml(full.title)}</span>${buildRightHtml(it.id,full.year,cat,countHtml)}`;
      const handle = row.querySelector('.drag-handle');
      handle.ondragstart = e => { e.dataTransfer.setData('text',it.id+'|'+cat); row.classList.add('is-dragging'); };
      handle.ondragend = () => { row.classList.remove('is-dragging'); };
      row.ondragover = e => { e.preventDefault(); row.classList.add('is-drag-over'); };
      row.ondragleave = () => row.classList.remove('is-drag-over');
      row.ondrop = async e => {
        e.preventDefault(); row.classList.remove('is-drag-over');
        const src = e.dataTransfer.getData('text').split('|');
        if(src[0]===it.id && src[1]===cat) return;
        const fi = col.items.findIndex(x=>x.id===src[0]&&x.type===src[1]), ti = col.items.findIndex(x=>x.id===it.id&&x.type===cat);
        if(fi>-1&&ti>-1){ const [m]=col.items.splice(fi,1); col.items.splice(ti,0,m); await DF.userdata.saveUserData(); renderCollectionDetail(); }
      };
      row.onclick = e => {
        if (e.target.closest('.drag-handle')) return;
        if(e.target.closest('[data-del]')) { removeFromCollection(col,it); return; }
        DF.player.playItem({id:it.id,type:cat,category:cat,title:full.title,year:full.year,embed:full.embed,seasons:full.seasons});
      };
      row.querySelector('.result-right').insertAdjacentHTML('afterbegin', `<button class="icon-btn icon-btn--danger" data-del style="margin-right:6px;">✕</button>`);
      els.collectionItemsList.appendChild(row);
    });
  }

  async function toggleCollectionItem(col, m) {
    const i = col.items.findIndex(x=>x.id===m.id); if(i>-1) col.items.splice(i,1); else col.items.push({id:m.id,type:normCat(m.type)});
    await DF.userdata.saveUserData(); renderCollectionDetail();
  }
  async function removeFromCollection(col, it) {
    col.items = col.items.filter(x=>x.id!==it.id); await DF.userdata.saveUserData(); renderCollectionDetail();
  }

  async function renderCatalog() {
    if(!st.dbCache) try { await DF.db.loadDatabase(); } catch{}

    if (els.catalogCategorySelect) {
      const cats = Object.keys(st.dbCache?.cats || {});
      const cur = st.catalogCategory || '';
      els.catalogCategorySelect.innerHTML =
        '<option value="">Все категории</option>' +
        cats.map(c => `<option value="${U.escapeHtml(c)}"${c===cur?' selected':''}>${U.escapeHtml(catLabel(c))}</option>`).join('');
      els.catalogCategorySelect.classList.toggle('is-active', !!cur);
    }

    if (els.catalogYearBtn) {
      els.catalogYearBtn.textContent = st.hideYear ? 'Показать год' : 'Скрыть год';
      els.catalogYearBtn.classList.toggle('is-active', !!st.hideYear);
    }

    let items = DF.db.allItems(st.dbCache).map(({ id, category, item }) => ({
      id, type: category, category,
      title: item.title, year: item.year || '', embed: item.embed, seasons: item.seasons
    }));

    if (st.catalogCategory) items = items.filter(it => it.category === st.catalogCategory);

    if(st.catalogFilterHideMarked) items = items.filter(it => !isMarkedItem(it.id));

    if(st.catalogSort==='rating-desc') items.sort((a,b)=>(Number(st.userData.ratings[b.id])||0)-(Number(st.userData.ratings[a.id])||0)||(a.title||'').localeCompare(b.title||'','ru'));
    else if(st.catalogSort==='year-desc') items.sort((a,b)=>(Number(b.year)||0)-(Number(a.year)||0)||(a.title||'').localeCompare(b.title||'','ru'));
    else if(st.catalogSort==='year-asc') items.sort((a,b)=>(Number(a.year)||0)-(Number(b.year)||0)||(a.title||'').localeCompare(b.title||'','ru'));
    else items.sort((a,b)=>(a.title||'').localeCompare(b.title||'','ru'));

    els.catalogList.innerHTML=''; els.catalogEmpty.hidden = items.length>0;
    items.forEach(it => {
      const btn = document.createElement('button');
      btn.className='result-item'; btn.dataset.type=normCat(it.type);
      let c = st.userData.watchCount[it.id]||1;
      if (!it.seasons) c = (st.userData.watchDates[it.id]||[]).length || 1;
      const countHtml = (c>1 && !st.hideCount) ? `<span class="count-badge">x${c}</span>` : '';
      btn.innerHTML = `<span class="result-title">${U.escapeHtml(it.title)}</span>${buildRightHtml(it.id,it.year,it.type,countHtml)}`;
      btn.onclick = ()=>DF.player.playItem(it); els.catalogList.appendChild(btn);
    });
  }

  DF.render = { setState, renderResults, renderHistory, renderLibrary, renderCollections, openCollection, renderCollectionDetail, renderCatalog, buildRightHtml, catLabel, normCat, categoryFor };
})();
window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, U = DF.utils, C = DF.config, P = DF.progress;

  function paintStars(v) {
    els.stars.innerHTML = '';
    for(let i=0; i<5; i++) {
      const f = Math.max(0, Math.min(1, v-i))*100;
      const s = document.createElement('span'); s.className = 'star'; s.dataset.index = i;
      s.innerHTML = `<svg class="star-bg" viewBox="0 0 24 24"><path d="${C.STAR_PATH}"/></svg><span class="star-fill" style="width:${f}%"><svg viewBox="0 0 24 24"><path d="${C.STAR_PATH}"/></svg></span>`;
      els.stars.appendChild(s);
    }
  }
  function getRating(e, s) { const i=Number(s.dataset.index), r=s.getBoundingClientRect(); return (e.clientX-r.left)<r.width/2 ? i+0.5 : i+1; }

  function initStarHandlers() {
    els.stars.onmousemove = e => { const s=e.target.closest('.star'); if(s && st.currentItem){ const v=getRating(e,s); paintStars(v); els.ratingValue.textContent=v; } };
    els.stars.onmouseleave = () => { if(st.currentItem){ paintStars(st.currentRating); els.ratingValue.textContent=st.currentRating||'—'; } };
    els.stars.onclick = async e => {
      const s=e.target.closest('.star'); if(!s||!st.currentItem) return;
      const v=getRating(e,s); st.currentRating = (st.currentRating===v)?0:v; st.userData.ratings[st.currentItem.id] = st.currentRating;
      if(!st.currentItem.seasons && st.currentRating>0) {
        if(st.userData.status[st.currentItem.id]?.state !== 'watched') {
          st.userData.status[st.currentItem.id] = { state: 'watched', date: U.localDateStr() };
          st.userData.watchDates[st.currentItem.id] = [U.localDateStr()];
        }
      }
      paintStars(st.currentRating); els.ratingValue.textContent=st.currentRating||'—';
      await DF.userdata.saveUserData(); renderStatusAndCounter(st.currentItem);
    };
  }

  function renderStatusAndCounter(item) {
    els.statusWrap.hidden = false;
    const stt = st.userData.status[item.id] || {};
    let count = st.userData.watchCount[item.id] || 1;
    const isSeries = !!item.seasons;
    if (!isSeries) count = (st.userData.watchDates[item.id] || []).length || 1;

    if(isSeries) {
      let anyProgress = false;
      for (let c = 1; c <= 10; c++) {
        const w = (st.userData.watched[item.id] || {})[`cycle${c}`] || {};
        if (Object.keys(w).length > 0) anyProgress = true;
      }
      if(anyProgress || stt.state === 'abandoned' || count > 1) {
        els.cycleToggle.hidden = false;
        const cyc = st.userData.activeCycle[item.id] || 1;
        els.cycleVal.textContent = cyc;
        els.cyclePrev.onclick = () => { st.userData.activeCycle[item.id] = Math.max(1, cyc - 1); DF.userdata.saveUserData(); renderStatusAndCounter(item); renderSeriesNav(item); };
        els.cycleNext.onclick = () => { st.userData.activeCycle[item.id] = cyc + 1; DF.userdata.saveUserData(); renderStatusAndCounter(item); renderSeriesNav(item); };
      } else els.cycleToggle.hidden = true;
    } else els.cycleToggle.hidden = true;

    els.statusActions.innerHTML = '';
    const opts = isSeries
      ? [{v:'abandoned',l:'Забросил'}, {v:'planned',l:'Планирую'}]
      : [{v:'watched',l:'Посмотрел'}, {v:'planned',l:'Планирую'}];
    opts.forEach(o => {
      const b = document.createElement('button');
      b.className = 'status-btn' + (stt.state === o.v ? ' is-active' : ''); b.dataset.status = o.v; b.textContent = o.l;
      if(o.v === 'watched' || o.v === 'abandoned') {
        DF.activity.attachDateHover(b, () => stt.date, async (nd) => {
          st.userData.status[item.id] = { state: o.v, date: nd }; await DF.userdata.saveUserData();
        });
      }
      b.onclick = async () => {
        if(stt.state === o.v) {
          delete st.userData.status[item.id];
          if (!isSeries) delete st.userData.watchDates[item.id];
        } else {
          st.userData.status[item.id] = { state: o.v, date: U.localDateStr() };
          if (!isSeries && o.v === 'watched') st.userData.watchDates[item.id] = [U.localDateStr()];
        }
        let col = st.userData.collections.find(c=>c.id===C.PLANNED_COL_ID);
        if(o.v === 'planned' && stt.state !== 'planned') {
          if(!col) { col = {id:C.PLANNED_COL_ID, name:'Планирую посмотреть', items:[]}; st.userData.collections.push(col); }
          if(!col.items.some(x=>x.id===item.id)) col.items.push({id:item.id, type:item.type||item.category||'movies'});
        } else if (stt.state === 'planned') {
          if(col) col.items = col.items.filter(x=>x.id!==item.id);
        }
        await DF.userdata.saveUserData(); renderStatusAndCounter(item);
      };
      els.statusActions.appendChild(b);
    });
    els.statusActions.hidden = false;

    if(stt.state === 'watched' || stt.state === 'abandoned') {
      els.counterWrap.hidden = false; els.countVal.textContent = count;
      if (!isSeries) {
        els.countUp.onclick = async () => {
          if(!st.userData.watchDates[item.id]) st.userData.watchDates[item.id] = [stt.date || U.localDateStr()];
          st.userData.watchDates[item.id].push(U.localDateStr());
          st.userData.watchCount[item.id] = st.userData.watchDates[item.id].length;
          await DF.userdata.saveUserData(); renderStatusAndCounter(item);
        };
        els.countDown.onclick = async () => {
          if(st.userData.watchDates[item.id] && st.userData.watchDates[item.id].length > 1) {
            st.userData.watchDates[item.id].pop();
            st.userData.watchCount[item.id] = st.userData.watchDates[item.id].length;
            await DF.userdata.saveUserData(); renderStatusAndCounter(item);
          }
        };
      } else {
        els.countUp.onclick = async () => { st.userData.watchCount[item.id] = (st.userData.watchCount[item.id]||1) + 1; await DF.userdata.saveUserData(); renderStatusAndCounter(item); };
        els.countDown.onclick = async () => { if(count>1) { st.userData.watchCount[item.id] = count - 1; await DF.userdata.saveUserData(); renderStatusAndCounter(item); } };
      }
    } else els.counterWrap.hidden = true;
  }

  function renderSeriesNav(item) {
    if (!item.seasons || !Object.keys(item.seasons).length) {
      if (st.dbCache && item?.id && DF.db && DF.db.getItem) {
        const full = DF.db.getItem(st.dbCache, item.id, item.category || item.type);
        if (full && full.seasons) {
          item.seasons = full.seasons;
          if (st.currentItem && st.currentItem.id === item.id) st.currentItem.seasons = full.seasons;
        }
      }
    }

    if (!item.seasons || !Object.keys(item.seasons).length) { els.seriesNav.hidden = true; return; }
    els.seriesNav.hidden = false;
    const seasons = Object.keys(item.seasons).map(Number).sort((a,b)=>a-b);
    const cyc = st.userData.activeCycle[item.id] || 1;
    const w = (st.userData.watched[item.id] || {})[`cycle${cyc}`] || {};
    let active = seasons[0];
    for(const s of seasons) if(w[s] && Object.keys(w[s]).length) active = s;
    const renderS = (act) => {
      els.seasonsRow.innerHTML = '';
      seasons.forEach(s => {
        const b = document.createElement('button'); b.className = 'season-btn' + (s===act ? ' is-active' : ''); b.textContent = `Сезон ${s}`; b.onclick = () => renderS(s);
        els.seasonsRow.appendChild(b);
      });
      renderE(act);
    };
    const renderE = (sNum) => {
      st.currentSeason = sNum;
      const total = Number(item.seasons[sNum]) || 0;
      const eps = w[sNum] || {};
      const allW = Object.keys(eps).length >= total;
      els.seasonToggleBtn.textContent = allW ? 'Снять весь сезон' : 'Выделить весь сезон';
      els.seasonToggleBtn.classList.toggle('is-active', allW);
      els.episodesRow.innerHTML = '';
      for(let i=1; i<=total; i++) {
        const has = !!eps[i];
        const b = document.createElement('button'); b.className = 'ep-btn' + (has ? ' is-watched' : ''); b.textContent = i;
        if(has) {
          DF.activity.attachDateHover(b, () => eps[i].date, async (nd) => {
            st.userData.watched[item.id][`cycle${cyc}`][sNum][i].date = nd; await DF.userdata.saveUserData();
          });
        }
        b.onclick = async () => {
          if(!st.userData.watched[item.id]) st.userData.watched[item.id] = {};
          if(!st.userData.watched[item.id][`cycle${cyc}`]) st.userData.watched[item.id][`cycle${cyc}`] = {};
          if(!st.userData.watched[item.id][`cycle${cyc}`][sNum]) st.userData.watched[item.id][`cycle${cyc}`][sNum] = {};
          if(has) delete st.userData.watched[item.id][`cycle${cyc}`][sNum][i];
          else st.userData.watched[item.id][`cycle${cyc}`][sNum][i] = { date: U.localDateStr() };
          P.recalcSeriesWatchCount(item.id);
          await DF.userdata.saveUserData(); renderE(sNum); renderStatusAndCounter(item);
        };
        els.episodesRow.appendChild(b);
      }
    };
    renderS(active);
    els.seasonToggleBtn.onclick = async () => {
      const total = Number(item.seasons[st.currentSeason]) || 0;
      if(!st.userData.watched[item.id]) st.userData.watched[item.id] = {};
      if(!st.userData.watched[item.id][`cycle${cyc}`]) st.userData.watched[item.id][`cycle${cyc}`] = {};
      if(Object.keys(w[st.currentSeason]||{}).length >= total) {
        st.userData.watched[item.id][`cycle${cyc}`][st.currentSeason] = {};
      } else {
        const d = U.localDateStr();
        st.userData.watched[item.id][`cycle${cyc}`][st.currentSeason] = {};
        for(let i=1; i<=total; i++) st.userData.watched[item.id][`cycle${cyc}`][st.currentSeason][i] = { date: d };
      }
      P.recalcSeriesWatchCount(item.id);
      await DF.userdata.saveUserData(); renderE(st.currentSeason); renderStatusAndCounter(item);
    };
  }

  async function playItem(item, fromHistory = false) {
    try {
      if (screen.orientation && screen.orientation.unlock) {
        const p = screen.orientation.unlock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch {}

    if(!st.dbCache) try { await DF.db.loadDatabase(); } catch{}

    // Догружаем полную запись из БД (по id), если чего-то не хватает
    if (item?.id && st.dbCache) {
      const full = DF.db.getItem(st.dbCache, item.id, item.category || item.type);
      if (full) {
        const cat = item.category || item.type || DF.db.categoryOf(st.dbCache, item.id) || (full.seasons ? 'tv_shows' : 'movies');
        item = { ...full, id: item.id, type: cat, category: cat };
      }
    }

    if(!item?.embed) return DF.render.setState('error', {message:'Нет ссылки'});
    st.currentItem = item;
    els.frame.src = item.embed;
    DF.render.setState('player');
    els.captionTitle.textContent = item.title;
    els.captionYear.textContent = item.year || '';
    els.captionYear.hidden = !item.year;
    st.currentRating = Number(st.userData.ratings[item.id]) || 0;
    paintStars(st.currentRating); els.ratingValue.textContent = st.currentRating || '—';
    els.rating.hidden = false;
    renderStatusAndCounter(item);
    if(item.seasons) renderSeriesNav(item); else els.seriesNav.hidden = true;
    els.extras.hidden = false;
    const notes = st.userData.notes[item.id] || {}, rev = st.userData.reviews[item.id] || '';
    els.noteBody.textContent = notes.text || ''; els.noteBody.hidden = !notes.text; els.noteEditBtn.textContent = notes.text ? 'Ред.' : 'Добавить'; els.noteEditor.hidden = true;
    els.dictBody.innerHTML = notes.dict ? DF.extras.formatDict(notes.dict) : ''; els.dictBody.hidden = !notes.dict; els.dictEditBtn.textContent = notes.dict ? 'Ред.' : 'Добавить'; els.dictEditor.hidden = true;
    els.reviewBody.textContent = rev; els.reviewBody.hidden = !rev; els.reviewEditBtn.textContent = rev ? 'Ред.' : 'Добавить'; els.reviewEditor.hidden = true;
    let cat = item.category || item.type || DF.db.categoryOf(st.dbCache, item.id) || (item.seasons ? 'tv_shows' : 'movies');
    if (cat === 'series') cat = 'tv_shows';
    if (cat === 'movie')  cat = 'movies';
    const entry = { id: item.id, type: cat, title: item.title, year: item.year, embed: item.embed, ts: Date.now() };
    st.userData.history = [entry, ...st.userData.history.filter(x=>x.id!==item.id)].slice(0, 30);
    await DF.userdata.saveUserData();
  }

  DF.player = { playItem, renderStatusAndCounter, renderSeriesNav, paintStars, getRating, initStarHandlers };
})();
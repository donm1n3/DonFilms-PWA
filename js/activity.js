window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, U = DF.utils;

  function renderActivity() {
    els.heatmapGrid.innerHTML=''; els.heatmapMonths.innerHTML='';
    const today = new Date(); today.setHours(0,0,0,0);
    const dataMap = {};
    const ensure = d => dataMap[d] || (dataMap[d] = {visited:false, movies:[], eps:0, titles:[]});
    st.userData.history.forEach(h => { ensure(U.localDateStr(new Date(h.ts))).visited = true; });
    for (const [id, dates] of Object.entries(st.userData.watchDates || {})) {
      const item = st.dbCache?.movies?.[id] || st.dbCache?.series?.[id];
      if (item && Array.isArray(dates)) {
        dates.forEach(d => {
          if (d) {
            const e = ensure(d);
            e.movies.push(item.title);
            if (!e.titles.includes(item.title)) e.titles.push(item.title);
          }
        });
      }
    }
    for(const [id, cycles] of Object.entries(st.userData.watched)) {
      const series = st.dbCache?.series?.[id]; if(!series) continue;
      for(const [cName, seasons] of Object.entries(cycles)) {
        for(const [sNum, eps] of Object.entries(seasons)) {
          for(const [eNum, obj] of Object.entries(eps)) {
            if(obj.date) {
              const d = obj.date.length===7 ? obj.date+'-01' : obj.date;
              const e = ensure(d); e.eps++;
              if(!e.titles.includes(series.title)) e.titles.push(series.title);
            }
          }
        }
      }
    }
    const start = new Date(today);
    start.setDate(start.getDate() - (start.getDay() || 7) + 1 - 51*7);
    let currentMonth = -1;
    for(let w = 0; w < 52; w++) {
      const dMon = new Date(start); dMon.setDate(dMon.getDate() + w * 7);
      const mDiv = document.createElement('div'); mDiv.className = 'heatmap-month-label';
      if (dMon.getMonth() !== currentMonth && dMon.getDate() <= 7) {
        currentMonth = dMon.getMonth(); mDiv.textContent = dMon.toLocaleString('ru', {month:'short'});
      }
      els.heatmapMonths.appendChild(mDiv);
    }
    for(let i=0; i<52*7; i++) {
      const d = new Date(start); d.setDate(d.getDate() + i);
      if(d > today) break;
      const dStr = U.localDateStr(d);
      const data = dataMap[dStr];
      const cell = document.createElement('div'); cell.className = 'heatmap-cell';
      let lvl = 0, tooltip = dStr;
      if(data) {
        if(data.movies.length > 0 && data.eps > 0) lvl = 3;
        else if(data.movies.length > 1 || data.eps > 2) lvl = 3;
        else if(data.movies.length === 1 || data.eps > 0) lvl = 2;
        else if(data.visited) lvl = 1;
        let acts = [];
        if(data.movies.length) acts.push(data.movies.join(', '));
        if(data.eps) acts.push(`Серии: ${data.eps}`);
        if(!acts.length && data.visited) acts.push('Заходил на страницу');
        if(acts.length) tooltip += ': ' + acts.join('; ');
      }
      cell.dataset.lvl = lvl; cell.title = tooltip;
      els.heatmapGrid.appendChild(cell);
    }
  }

  function showDateTooltip(el, dateStr, onSave) {
    const tt = document.createElement('div'); tt.className = 'date-tooltip';
    const renderView = () => {
      tt.innerHTML = `<div class="date-tooltip-view"><span>Дата просмотра:</span><span class="date-tooltip-val">${U.formatDate(dateStr)}</span></div><div class="date-tooltip-actions"><button class="btn-tiny-tt" id="ttEdit">Изменить</button></div>`;
      tt.querySelector('#ttEdit').onclick = (e) => { e.stopPropagation(); renderEdit(); };
    };
    const renderEdit = () => {
      tt.innerHTML = `<div style="font-size:11px; color:var(--muted); margin-bottom:4px;">Формат: YYYY-MM-DD или YYYY-MM</div><input type="text" id="ttInput" value="${dateStr||''}" placeholder="2026-10 или 2026-10-15"><div class="date-tooltip-actions"><button class="btn-tiny-tt" id="ttClear" style="color:var(--red); margin-right:auto;">Стереть</button><button class="btn-tiny-tt" id="ttCancel">Отмена</button><button class="btn-tiny-tt" id="ttSave" style="background:var(--accent)">ОК</button></div>`;
      const inp = tt.querySelector('#ttInput'); inp.focus();
      tt.querySelector('#ttCancel').onclick = (e) => { e.stopPropagation(); renderView(); };
      tt.querySelector('#ttClear').onclick = (e) => { e.stopPropagation(); onSave(null); close(); };
      tt.querySelector('#ttSave').onclick = (e) => {
        e.stopPropagation();
        let v = inp.value.trim();
        if (!v) v = null;
        else {
          if (!(/^\d{4}-\d{2}$/.test(v) || /^\d{4}-\d{2}-\d{2}$/.test(v)) || isNaN(new Date(v).getTime())) {
            alert('Неверный формат или несуществующая дата.');
            return;
          }
        }
        onSave(v); close();
      };
    };
    const close = () => { tt.remove(); document.removeEventListener('click', outside); };
    const outside = (e) => { if(!tt.contains(e.target)) close(); };
    renderView();
    document.body.appendChild(tt);
    const r = el.getBoundingClientRect();
    tt.style.left = Math.min(r.left, window.innerWidth - 250) + 'px';
    tt.style.top = (r.bottom + window.scrollY + 8) + 'px';
    setTimeout(() => document.addEventListener('click', outside), 10);
  }

  let dateHoverTimer;
  function attachDateHover(el, getDateFn, saveDateFn) {
    el.addEventListener('mouseenter', () => {
      dateHoverTimer = setTimeout(() => { showDateTooltip(el, getDateFn(), saveDateFn); }, 2000);
    });
    el.addEventListener('mouseleave', () => clearTimeout(dateHoverTimer));
  }

  DF.activity = { renderActivity, showDateTooltip, attachDateHover };
})();
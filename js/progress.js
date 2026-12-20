window.DF = window.DF || {};

(function() {
  function findSeriesById(id) {
    const db = DF.state.dbCache;
    if (!db || !db.cats) return null;
    for (const [cat, dict] of Object.entries(db.cats)) {
      if (dict && dict[id]) {
        const item = dict[id];
        if (item && item.seasons) return item;
      }
    }
    return null;
  }

  function recalcSeriesWatchCount(id) {
    const s = findSeriesById(id);
    if (!s || !s.seasons) return;
    let maxFull = 1;
    const watched = DF.state.userData.watched[id] || {};
    const st = DF.state.userData.status[id] || {};

    for (let c = 1; c <= 10; c++) {
      const w = watched[`cycle${c}`]; if (!w) continue;
      let total = 0, done = 0;
      for (const [sn, cnt] of Object.entries(s.seasons)) {
        const count = Number(cnt) || 0; total += count;
        const eps = w[sn] || {};
        done += Object.keys(eps).filter(e => Number(e) <= count).length;
      }
      if (total > 0 && done >= total) maxFull = Math.max(maxFull, c);
    }

    if (st.state === 'abandoned') {
      const w1 = watched['cycle1'] || {};
      let c1Count = 0;
      for (const sn in w1) { c1Count += Object.keys(w1[sn]).length; }
      if (c1Count > 0) {
        const w2 = watched['cycle2'] || {};
        let c2Count = 0;
        for (const sn in w2) { c2Count += Object.keys(w2[sn]).length; }
        if (c2Count >= c1Count) maxFull = Math.max(maxFull, 2);
      }
    }

    DF.state.userData.watchCount[id] = maxFull;
  }

  function getProgress(seriesId) {
    const s = findSeriesById(seriesId);
    if (!s || !s.seasons) return 0;
    const cycles = DF.state.userData.watched[seriesId] || {};
    const cycleKeys = Object.keys(cycles).filter(k => /^cycle\d+$/.test(k));
    const activeCyc = DF.state.userData.activeCycle[seriesId] || 1;
    if (!cycleKeys.includes(`cycle${activeCyc}`)) cycleKeys.push(`cycle${activeCyc}`);
    let maxProgress = 0;
    for (const ck of cycleKeys) {
      const w = cycles[ck] || {};
      let total = 0, done = 0;
      for (const [sn, count] of Object.entries(s.seasons)) {
        const c = Number(count) || 0; total += c;
        const eps = w[sn] || {};
        done += Object.keys(eps).filter(e => Number(e) <= c).length;
      }
      if (total > 0) {
        const p = done / total;
        if (p > maxProgress) maxProgress = p;
      }
    }
    return maxProgress;
  }

  function donutHtml(pct) {
    const r = 16, c = 2 * Math.PI * r; const label = Math.round(pct * 100) + '%';
    let fill = '';
    if (pct > 0) fill = `<circle cx="20" cy="20" r="${r}" class="donut-fill" stroke-dasharray="${(pct*c).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 20 20)"/>`;
    return `<svg class="donut" viewBox="0 0 40 40"><circle cx="20" cy="20" r="${r}" class="donut-bg"/>${fill}<text x="20" y="20" class="donut-text">${label}</text></svg>`;
  }

  DF.progress = { recalcSeriesWatchCount, getProgress, donutHtml };
})();
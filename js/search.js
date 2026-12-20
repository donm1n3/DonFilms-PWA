window.DF = window.DF || {};

(function() {
  function toResult({ id, category, item }) {
    return {
      id, type: category, category,
      title: item.title, year: item.year, embed: item.embed, seasons: item.seasons
    };
  }

  function findMatches(db, query) {
    const q = String(query || '').toLowerCase().trim();
    if (!q) return [];
    const all = DF.db.allItems(db).map(toResult);
    const exact = all.filter(it => (it.title || '').toLowerCase() === q);
    if (exact.length === 1) return exact;
    if (/^\d{4}$/.test(q)) {
      const byYear = all.filter(it => String(it.year) === q);
      if (byYear.length) return byYear;
    }
    return all.filter(it => (it.title || '').toLowerCase().includes(q));
  }

  function findByYear(db, year) {
    return DF.db.allItems(db).map(toResult).filter(it => String(it.year) === String(year));
  }

  async function handleSearch(e) {
    e.preventDefault();
    const els = DF.state.els;
    const q = els.input.value.trim();
    if (!q) return;
    DF.render.setState('loading');
    try {
      const db = await DF.db.loadDatabase();
      const allItemsArr = DF.db.allItems(db).map(({ item }) => item);
      const hasExactTitle = allItemsArr.some(it => (it.title || '').toLowerCase() === q.toLowerCase());
      let matches = [];
      if (hasExactTitle) {
        matches = findMatches(db, q);
      } else if (/^\d{4}$/.test(q)) {
        matches = findByYear(db, q);
        if (!matches.length) matches = findMatches(db, q);
      } else {
        matches = findMatches(db, q);
      }
      if (!matches.length) {
        DF.render.setState('error', { message: `Ничего не найдено.` });
      } else if (matches.length === 1) {
        DF.player.playItem(matches[0]);
      } else {
        DF.render.setState('results', { matches });
      }
    } catch (err) {
      DF.render.setState('error', { message: 'Ошибка загрузки базы' });
    }
  }

  DF.search = { findMatches, findByYear, handleSearch };
})();
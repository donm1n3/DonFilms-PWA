window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, C = DF.config;

  function goHome() { els.input.value=''; st.currentItem=null; DF.render.setState('idle'); }

  function refreshCurrent() {
    if (!els.library.hidden) DF.render.renderLibrary();
    if (!els.collectionDetail.hidden) DF.render.renderCollectionDetail();
    if (!els.catalog.hidden) DF.render.renderCatalog();
  }

  function updateToggles() {
    [els.libraryYearBtn, els.collectionYearBtn, els.catalogYearBtn].forEach(b => {
      if(b) { b.textContent = st.hideYear?'Показать год':'Скрыть год'; b.classList.toggle('is-active', st.hideYear); }
    });
    [els.libraryCountBtn].forEach(b => {
      if(b) { b.textContent = st.hideCount?'Показать кол-во':'Скрыть кол-во'; b.classList.toggle('is-active', st.hideCount); }
    });
    if (els.collectionFilterBtn) els.collectionFilterBtn.classList.toggle('is-active', st.collectionFilterHideMarked);
    if (els.catalogFilterBtn) els.catalogFilterBtn.classList.toggle('is-active', st.catalogFilterHideMarked);
  }
  function toggleYear() {
    st.hideYear = !st.hideYear;
    localStorage.setItem(C.HIDE_YEAR_KEY, st.hideYear?'1':'0');
    updateToggles();
    refreshCurrent();
  }
  function toggleCount() {
    st.hideCount = !st.hideCount;
    localStorage.setItem(C.HIDE_COUNT_KEY, st.hideCount?'1':'0');
    updateToggles();
    refreshCurrent();
  }
  function cycleSort() {
    const idx = C.CATALOG_SORTS.findIndex(s=>s.id===st.catalogSort);
    st.catalogSort = C.CATALOG_SORTS[(idx+1)%C.CATALOG_SORTS.length].id;
    els.catalogSortBtn.textContent = C.CATALOG_SORTS.find(s=>s.id===st.catalogSort).label;
    DF.render.renderCatalog();
  }

  function init() {
    els.form.onsubmit = DF.search.handleSearch;
    els.brand.onclick = goHome;
    els.historyBtn.onclick = () => DF.render.setState('history');
    els.historyBack.onclick = goHome;
    els.libraryBtn.onclick = () => DF.render.setState('library');
    els.libraryBack.onclick = goHome;
    els.activityBtn.onclick = () => DF.render.setState('activity');
    els.activityBackBtn.onclick = () => DF.render.setState('library');
    els.collectionsBtn.onclick = () => DF.render.setState('collections');
    els.collectionsBack.onclick = goHome;
    els.catalogBtn.onclick = () => DF.render.setState('catalog');
    els.catalogBack.onclick = goHome;

    els.libraryYearBtn.onclick = toggleYear;
    els.collectionYearBtn.onclick = toggleYear;
    if (els.catalogYearBtn) els.catalogYearBtn.onclick = toggleYear;
    els.libraryCountBtn.onclick = toggleCount;
    els.catalogSortBtn.onclick = cycleSort;

    if (els.collectionFilterBtn) {
      els.collectionFilterBtn.onclick = () => {
        st.collectionFilterHideMarked = !st.collectionFilterHideMarked;
        els.collectionFilterBtn.classList.toggle('is-active', st.collectionFilterHideMarked);
        DF.render.renderCollectionDetail();
      };
    }

    if (els.catalogCategorySelect) {
      els.catalogCategorySelect.onchange = () => {
        st.catalogCategory = els.catalogCategorySelect.value || null;
        DF.render.renderCatalog();
      };
    }

    els.catalogFilterBtn.onclick = () => {
      st.catalogFilterHideMarked = !st.catalogFilterHideMarked;
      els.catalogFilterBtn.classList.toggle('is-active', st.catalogFilterHideMarked);
      DF.render.renderCatalog();
    };

    els.collectionsCreate.onclick = async () => {
      const n = prompt('Название сборника:'); if(!n?.trim()) return;
      st.userData.collections.push({id:'col_'+Date.now(), name:n.trim(), items:[]});
      await DF.userdata.saveUserData(); DF.render.renderCollections();
    };
    els.collectionDetailBack.onclick = () => { st.currentCollectionId=null; DF.render.setState('collections'); };
    els.collectionDelete.onclick = async () => {
      if(!confirm('Удалить?')) return;
      st.userData.collections = st.userData.collections.filter(c=>c.id!==st.currentCollectionId);
      await DF.userdata.saveUserData(); DF.render.setState('collections');
    };
    els.collectionAddBtn.onclick = () => {
      st.collectionSearchMode = !st.collectionSearchMode;
      els.collectionSearch.hidden = !st.collectionSearchMode;
      els.collectionSearch.value = ''; els.collectionAddBtn.textContent = st.collectionSearchMode?'Готово':'Добавить';
      if(st.collectionSearchMode) els.collectionSearch.focus();
      DF.render.renderCollectionDetail();
    };
    let cSearchTimer;
    els.collectionSearch.oninput = () => { clearTimeout(cSearchTimer); cSearchTimer=setTimeout(DF.render.renderCollectionDetail, 200); };

    els.historyExport.onclick = () => {
      const b = new Blob([JSON.stringify(st.userData, null, 2)], {type:'application/json'});
      const a = document.createElement('a'); a.href=URL.createObjectURL(b); a.download='donfilms-user.json'; a.click();
    };
    els.historyImport.onclick = () => els.importFile.click();
    els.importFile.onchange = async e => {
      const f = e.target.files?.[0]; if(!f) return;
      try {
        const p = JSON.parse(await f.text());
        if(confirm('Заменить данные?')) {
          st.userData = DF.userdata.normalizeUserData(p);
          await DF.userdata.saveUserData();
          goHome();
        }
      } catch(err) { alert('Ошибка'); }
      e.target.value = '';
    };
    els.historyClear.onclick = async () => {
      if(!confirm('Очистить историю?')) return;
      st.userData.history=[];
      await DF.userdata.saveUserData();
      DF.render.renderHistory();
    };

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
          document.activeElement.blur();
          return;
        }
        goHome();
      }
    });
  }

  DF.nav = { goHome, toggleYear, toggleCount, cycleSort, updateToggles, refreshCurrent, init };
})();
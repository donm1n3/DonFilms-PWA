window.DF = window.DF || {};

DF.state = {
  els: {},
  STATES: {},
  userData: { version:2, history:[], ratings:{}, reviews:{}, notes:{}, watched:{}, collections:[], status:{}, watchCount:{}, watchDates:{}, activeCycle:{}, updatedAt:0 },
  currentItem: null,
  currentRating: 0,
  currentCollectionId: null,
  collectionSearchMode: false,
  collectionFilterHideMarked: false,
  currentSeason: null,
  catalogFilterHideMarked: false,
  catalogSort: 'rating-desc',
  catalogCategory: null,
  hideYear: localStorage.getItem('donfilms_hide_year') === '1',
  hideCount: localStorage.getItem('donfilms_hide_count') === '1',
  dbCache: null,
  sources: [],
  sourceTokens: {},
  currentMode: null,
  sync: { status: 'off', error: '', remoteSha: null, timer: null, busy: false, pendingSync: false, pendingRemoteData: null }
};

(function initState() {
  const els = DF.state.els;
  els.brand = document.getElementById('brandBtn');
  els.form = document.getElementById('searchForm');
  els.input = document.getElementById('queryInput');
  els.btn = document.getElementById('submitBtn');
  els.idle = document.getElementById('stateIdle');
  els.loading = document.getElementById('stateLoading');
  els.error = document.getElementById('stateError');
  els.results = document.getElementById('stateResults');
  els.resultsList = document.getElementById('resultsList');
  els.history = document.getElementById('stateHistory');
  els.historyList = document.getElementById('historyList');
  els.historyEmpty = document.getElementById('historyEmpty');
  els.historyBtn = document.getElementById('historyBtn');
  els.historyBack = document.getElementById('historyBackBtn');
  els.historyClear = document.getElementById('historyClearBtn');
  els.historyImport = document.getElementById('historyImportBtn');
  els.historyExport = document.getElementById('historyExportBtn');
  els.library = document.getElementById('stateLibrary');
  els.libraryList = document.getElementById('libraryList');
  els.libraryEmpty = document.getElementById('libraryEmpty');
  els.libraryBtn = document.getElementById('libraryBtn');
  els.libraryBack = document.getElementById('libraryBackBtn');
  els.libraryYearBtn = document.getElementById('libraryYearBtn');
  els.libraryCountBtn = document.getElementById('libraryCountBtn');
  els.activityBtn = document.getElementById('activityBtn');
  els.activity = document.getElementById('stateActivity');
  els.activityBackBtn = document.getElementById('activityBackBtn');
  els.heatmapGrid = document.getElementById('heatmapGrid');
  els.heatmapMonths = document.getElementById('heatmapMonths');
  els.collections = document.getElementById('stateCollections');
  els.collectionsList = document.getElementById('collectionsList');
  els.collectionsEmpty = document.getElementById('collectionsEmpty');
  els.collectionsBtn = document.getElementById('collectionsBtn');
  els.collectionsBack = document.getElementById('collectionsBackBtn');
  els.collectionsCreate = document.getElementById('collectionsCreateBtn');
  els.collectionDetail = document.getElementById('stateCollectionDetail');
  els.collectionDetailTitle = document.getElementById('collectionDetailTitle');
  els.collectionSearch = document.getElementById('collectionSearch');
  els.collectionItemsList = document.getElementById('collectionItemsList');
  els.collectionDetailBack = document.getElementById('collectionDetailBackBtn');
  els.collectionAddBtn = document.getElementById('collectionAddBtn');
  els.collectionDelete = document.getElementById('collectionDeleteBtn');
  els.collectionYearBtn = document.getElementById('collectionYearBtn');
  els.collectionFilterBtn = document.getElementById('collectionFilterBtn');
  els.catalog = document.getElementById('stateCatalog');
  els.catalogList = document.getElementById('catalogList');
  els.catalogEmpty = document.getElementById('catalogEmpty');
  els.catalogBtn = document.getElementById('catalogBtn');
  els.catalogBack = document.getElementById('catalogBackBtn');
  els.catalogFilterBtn = document.getElementById('catalogFilterBtn');
  els.catalogYearBtn = document.getElementById('catalogYearBtn');
  els.catalogSortBtn = document.getElementById('catalogSortBtn');
  els.catalogCategorySelect = document.getElementById('catalogCategorySelect');
  els.errorText = document.getElementById('errorText');
  els.frame = document.getElementById('playerFrame');
  els.caption = document.getElementById('caption');
  els.captionTitle = document.getElementById('captionTitle');
  els.captionYear = document.getElementById('captionYear');
  els.statusWrap = document.getElementById('statusWrap');
  els.statusActions = document.getElementById('statusActions');
  els.counterWrap = document.getElementById('counterWrap');
  els.countVal = document.getElementById('countVal');
  els.countUp = document.getElementById('countUp');
  els.countDown = document.getElementById('countDown');
  els.cycleToggle = document.getElementById('cycleToggle');
  els.cyclePrev = document.getElementById('cyclePrev');
  els.cycleNext = document.getElementById('cycleNext');
  els.cycleVal = document.getElementById('cycleVal');
  els.rating = document.getElementById('rating');
  els.stars = document.getElementById('stars');
  els.ratingValue = document.getElementById('ratingValue');
  els.seriesNav = document.getElementById('seriesNav');
  els.seasonsRow = document.getElementById('seasonsRow');
  els.episodesRow = document.getElementById('episodesRow');
  els.seasonToggleBtn = document.getElementById('seasonToggleBtn');
  els.extras = document.getElementById('extras');
  els.noteBody = document.getElementById('noteBody');
  els.noteEditor = document.getElementById('noteEditor');
  els.noteTextarea = document.getElementById('noteTextarea');
  els.noteEditBtn = document.getElementById('noteEditBtn');
  els.noteSaveBtn = document.getElementById('noteSaveBtn');
  els.noteCancelBtn = document.getElementById('noteCancelBtn');
  els.dictBody = document.getElementById('dictBody');
  els.dictEditor = document.getElementById('dictEditor');
  els.dictTextarea = document.getElementById('dictTextarea');
  els.dictEditBtn = document.getElementById('dictEditBtn');
  els.dictSaveBtn = document.getElementById('dictSaveBtn');
  els.dictCancelBtn = document.getElementById('dictCancelBtn');
  els.dictTranslateBtn = document.getElementById('dictTranslateBtn');
  els.reviewBody = document.getElementById('reviewBody');
  els.reviewEditor = document.getElementById('reviewEditor');
  els.reviewTextarea = document.getElementById('reviewTextarea');
  els.reviewEditBtn = document.getElementById('reviewEditBtn');
  els.reviewSaveBtn = document.getElementById('reviewSaveBtn');
  els.reviewCancelBtn = document.getElementById('reviewCancelBtn');
  els.importFile = document.getElementById('importFile');
  els.autumnBtn = document.getElementById('autumnBtn');
  els.autumnLayer = document.getElementById('autumnLayer');
  els.syncBtn = document.getElementById('syncBtn');
  els.modeMenu = document.getElementById('modeMenu');
  els.syncModal = document.getElementById('syncModal');
  els.syncCloseBtn = document.getElementById('syncCloseBtn');
  els.syncRefreshDbBtn = document.getElementById('syncRefreshDbBtn');
  els.syncConflictModal = document.getElementById('syncConflictModal');
  els.syncKeepLocal = document.getElementById('syncKeepLocal');
  els.syncKeepRemote = document.getElementById('syncKeepRemote');
  els.syncLocalTime = document.getElementById('syncLocalTime');
  els.syncRemoteTime = document.getElementById('syncRemoteTime');

  DF.state.STATES = {
    idle: els.idle, loading: els.loading, error: els.error, results: els.results,
    history: els.history, library: els.library, activity: els.activity, collections: els.collections,
    collectionDetail: els.collectionDetail, catalog: els.catalog, player: els.frame
  };
})();
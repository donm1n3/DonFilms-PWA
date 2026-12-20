window.DF = window.DF || {};

DF.config = {
  SOURCES_KEY: 'donfilms_sources_v1',
  SOURCE_TOKENS_KEY: 'donfilms_source_tokens_v1',
  DB_CACHE_KEY: 'donfilms_db_cache_v1',
  DB_CACHE_TTL: 24 * 60 * 60 * 1000,
  USER_KEY: 'donfilms_user_v1',
  HIDE_YEAR_KEY: 'donfilms_hide_year',
  HIDE_COUNT_KEY: 'donfilms_hide_count',
  PLANNED_COL_ID: 'col_planned',
  MODE_KEY: 'donfilms_season_mode',
  SEASON_MODES: {
    autumn: { bodyClass: 'autumn-mode', icon: '🍁', label: 'Осень' },
    winter: { bodyClass: 'winter-mode', icon: '❄️', label: 'Зима' },
    spring: { bodyClass: 'spring-mode', icon: '🌸', label: 'Весна' }
  },
  DEFAULT_SOURCE: {
    id: 'src_default', name: '', url: '', readMovies: false, saveSaves: false,
    owner: '', repo: '', branch: '', path: '', savesPath: ''
  },
  CATALOG_SORTS: [
    { id: 'rating-desc', label: 'Оценка ↓' },
    { id: 'year-desc',   label: 'Год ↓' },
    { id: 'year-asc',    label: 'Год ↑' },
    { id: 'title',       label: 'Алфавит' }
  ],
  STAR_PATH: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'
};
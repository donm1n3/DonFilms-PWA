window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, C = DF.config;

  function loadMode() { const v = localStorage.getItem(C.MODE_KEY); return C.SEASON_MODES[v] ? v : null; }

  function applyMode(mode) {
    Object.values(C.SEASON_MODES).forEach(m => document.body.classList.remove(m.bodyClass));
    els.autumnBtn.classList.remove('is-active', 'is-mode-autumn', 'is-mode-winter', 'is-mode-spring');
    if (mode && C.SEASON_MODES[mode]) {
      document.body.classList.add(C.SEASON_MODES[mode].bodyClass);
      els.autumnBtn.classList.add('is-active', 'is-mode-' + mode);
      els.autumnBtn.textContent = C.SEASON_MODES[mode].icon;
      els.autumnBtn.title = C.SEASON_MODES[mode].label + ' — нажмите, чтобы выключить';
    } else {
      els.autumnBtn.textContent = '';
      els.autumnBtn.title = 'Оформление';
    }
    els.modeMenu.querySelectorAll('.mode-menu-item').forEach(item => {
      item.classList.toggle('is-active', item.dataset.mode === mode);
    });
    spawnSeasonFx(mode);
    st.currentMode = mode;
    if (mode) localStorage.setItem(C.MODE_KEY, mode); else localStorage.removeItem(C.MODE_KEY);
  }

  function spawnSeasonFx(mode) {
    const layer = els.autumnLayer;
    if (!layer) return;
    layer.innerHTML = '';
    if (!mode) return;

    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    const count = isMobile ? 18 : 30;

    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      const size = mode === 'winter'
        ? 3 + Math.random() * 4
        : 8 + Math.random() * 10;

      if (mode === 'autumn') {
        el.className = 'autumn-item';
        el.textContent = ['🍁','🍂'][Math.floor(Math.random()*2)];
        el.style.fontSize = (14 + Math.random() * 14) + 'px';
      } else if (mode === 'winter') {
        if (Math.random() < 0.5) {
          el.className = 'winter-item';
          el.style.width = el.style.height = size + 'px';
        } else {
          el.className = 'winter-item--flake';
          el.style.fontSize = (10 + Math.random() * 10) + 'px';
          el.textContent = '❄';
        }
      } else if (mode === 'spring') {
        el.className = Math.random() < 0.5 ? 'spring-item' : 'spring-item--light';
        el.style.width = el.style.height = size + 'px';
      }

      el.style.left = Math.random() * 100 + 'vw';
      el.style.setProperty('--sway', (Math.random() * 120 - 60) + 'px');
      el.style.animationDuration = (6 + Math.random() * 8) + 's';
      el.style.animationDelay = (-Math.random() * 12) + 's';
      el.style.opacity = mode === 'autumn' ? (0.5 + Math.random() * 0.5) : (0.6 + Math.random() * 0.4);
      layer.appendChild(el);
    }
  }

  function toggleMode(mode) { applyMode(st.currentMode === mode ? null : mode); closeModeMenu(); }

  function openModeMenu() {
    const r = els.autumnBtn.getBoundingClientRect();
    els.modeMenu.hidden = false;
    els.modeMenu.style.left = Math.min(r.left, window.innerWidth - 180) + 'px';
    els.modeMenu.style.top  = (r.bottom + window.scrollY + 6) + 'px';
    els.autumnBtn.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDocClickForModeMenu, true);
    document.addEventListener('keydown', onKeyForModeMenu);
  }
  function closeModeMenu() {
    if (els.modeMenu.hidden) return;
    els.modeMenu.hidden = true;
    els.autumnBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClickForModeMenu, true);
    document.removeEventListener('keydown', onKeyForModeMenu);
  }
  function onDocClickForModeMenu(e) { if (!els.modeMenu.contains(e.target) && !els.autumnBtn.contains(e.target)) closeModeMenu(); }
  function onKeyForModeMenu(e) { if (e.key === 'Escape') closeModeMenu(); }

  function init() {
    els.autumnBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (els.modeMenu.hidden) openModeMenu(); else closeModeMenu();
    });
    els.modeMenu.querySelectorAll('.mode-menu-item').forEach(item => {
      item.addEventListener('click', (e) => { e.stopPropagation(); toggleMode(item.dataset.mode); });
    });
    // Старый ключ donfilms_autumn не используем — сезон берётся из MODE_KEY (main.js applyMode)
  }

  DF.season = { loadMode, applyMode, spawnSeasonFx, toggleMode, openModeMenu, closeModeMenu, init };
})();
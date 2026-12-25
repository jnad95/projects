(() => {
  const USERNAME = 'jnad95';
  const EXCLUDED_REPOS = new Set(['projects']);
  const STORAGE_KEY = 'projects-hub-live-cache-v1';
  const VIEW_KEY = 'projects-hub-view';
  const THEME_KEY = 'projects-hub-theme';

  const LANG_COLORS = {
    TypeScript: '#3178c6',
    JavaScript: '#f1e05a',
    Python: '#3572a5',
    HTML: '#e34c26',
    CSS: '#563d7c',
    Shell: '#89e051',
    Java: '#b07219',
    Kotlin: '#a97bff',
    Jekyll: '#cc0000',
    Markdown: '#083fa1',
    Static: '#94a3b8',
  };

  const ICONS = {
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    document: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    bricks: '<rect x="3" y="4" width="8" height="4" rx="1"/><rect x="13" y="4" width="8" height="4" rx="1"/><rect x="6" y="10" width="12" height="4" rx="1"/><rect x="7" y="18" width="10" height="2" rx="1"/><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/>',
    tetris: '<rect x="4" y="4" width="5" height="5" rx="0.8"/><rect x="9" y="4" width="5" height="5" rx="0.8"/><rect x="14" y="4" width="5" height="5" rx="0.8"/><rect x="9" y="9" width="5" height="5" rx="0.8"/><rect x="4" y="15" width="5" height="5" rx="0.8"/><rect x="14" y="15" width="5" height="5" rx="0.8"/>',
    pacman: '<path d="M12 3a9 9 0 1 0 7.7 13.7L12 12l7.7-4.7A9 9 0 0 0 12 3Z"/><circle cx="11.5" cy="7.8" r="1" fill="currentColor" stroke="none"/>',
    pinball: '<circle cx="12" cy="8" r="3"/><path d="M5 17l5 2M19 17l-5 2M4 12a8 8 0 0 1 16 0v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/>',
    snake: '<path d="M4 16c0-3 2-5 5-5h6c2 0 3-1 3-3s-1-3-3-3H8"/><circle cx="7" cy="5" r="1" fill="currentColor" stroke="none"/><path d="M16 18h4M18 16v4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    archive: '<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9M10 13h4"/>',
    default: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  };

  const state = {
    sites: [],
    overrides: {},
    excludedRepos: new Set(EXCLUDED_REPOS),
    category: 'All',
    query: '',
    sort: 'pushed',
    view: localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid',
    source: 'snapshot',
    generatedAt: null,
  };

  const el = {
    statTotal: document.getElementById('statTotal'),
    statOnline: document.getElementById('statOnline'),
    statCategories: document.getElementById('statCategories'),
    statUpdated: document.getElementById('statUpdated'),
    searchInput: document.getElementById('searchInput'),
    sortSelect: document.getElementById('sortSelect'),
    gridViewBtn: document.getElementById('gridViewBtn'),
    listViewBtn: document.getElementById('listViewBtn'),
    categoryChips: document.getElementById('categoryChips'),
    projectsContainer: document.getElementById('projectsContainer'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    syncBtn: document.getElementById('syncBtn'),
    syncStatus: document.getElementById('syncStatus'),
    themeBtn: document.getElementById('themeBtn'),
    dataSourceLabel: document.getElementById('dataSourceLabel'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[ch]);
  }

  function safeUrl(value, fallback = '#') {
    try {
      const parsed = new URL(String(value));
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch (_) {}
    return fallback;
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  function relativeTime(isoString) {
    if (!isoString) return 'Unknown';
    const time = new Date(isoString).getTime();
    if (Number.isNaN(time)) return 'Unknown';
    const diffSec = Math.round((Date.now() - time) / 1000);
    if (diffSec < 60) return 'just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay}d ago`;
    const diffMonth = Math.floor(diffDay / 30);
    if (diffMonth < 12) return `${diffMonth}mo ago`;
    const diffYear = Math.floor(diffMonth / 12);
    return `${diffYear}y ago`;
  }

  function formatShortDate(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function prettifyName(name) {
    return name
      .replace(/\.github\.io$/i, '.github.io')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function defaultPagesUrl(repoName) {
    if (repoName.toLowerCase() === `${USERNAME}.github.io`.toLowerCase()) {
      return `https://${USERNAME}.github.io/`;
    }
    return `https://${USERNAME}.github.io/${repoName}/`;
  }

  function inferCategory(repo) {
    const hay = `${repo.name} ${repo.description || ''}`.toLowerCase();
    if (/game|snake|tetris|pacman|pinball|brick|arcade|maze/.test(hay)) return 'Games';
    if (/\.github\.io$/.test(repo.name.toLowerCase())) return 'Sites';
    return 'Apps';
  }

  function getIconSvg(key) {
    const inner = ICONS[key] || ICONS.default;
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  }

  function renderStats() {
    const total = state.sites.length;
    const knownChecks = state.sites.filter((s) => typeof s.online === 'boolean');
    const onlineCount = knownChecks.filter((s) => s.online).length;
    const categories = new Set(state.sites.map((s) => s.category || 'Other'));

    el.statTotal.textContent = String(total);
    el.statOnline.textContent = knownChecks.length > 0 ? `${onlineCount}/${knownChecks.length}` : '—';
    el.statCategories.textContent = String(categories.size);
    el.statUpdated.textContent = state.generatedAt ? relativeTime(state.generatedAt) : '—';
    el.statUpdated.title = state.generatedAt ? formatShortDate(state.generatedAt) : '';

    const sourceNames = {
      snapshot: 'Committed snapshot',
      actions: 'GitHub Actions build',
      live: 'Live GitHub API sync',
      cache: 'Cached GitHub API sync',
    };
    el.dataSourceLabel.textContent = sourceNames[state.source] || 'GitHub Pages snapshot';
  }

  function renderCategoryChips() {
    const counts = new Map();
    for (const site of state.sites) {
      const cat = site.category || 'Other';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }

    const preferredOrder = ['Apps', 'Games', 'Sites'];
    const ordered = Array.from(counts.keys()).sort((a, b) => {
      const ia = preferredOrder.indexOf(a);
      const ib = preferredOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    const items = [['All', state.sites.length], ...ordered.map((cat) => [cat, counts.get(cat)])];
    el.categoryChips.innerHTML = items
      .map(([cat, count]) => {
        const active = state.category === cat ? 'active' : '';
        const selected = state.category === cat ? 'true' : 'false';
        return `<button type="button" role="tab" aria-selected="${selected}" class="chip ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}<span class="chip-count">${count}</span></button>`;
      })
      .join('');
  }

  function getFilteredSites() {
    const q = state.query.trim().toLowerCase();
    const list = state.sites.filter((site) => {
      if (state.category !== 'All' && (site.category || 'Other') !== state.category) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        site.name,
        site.title,
        site.page_title,
        site.description,
        site.category,
        site.language,
        site.pages_url,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      switch (state.sort) {
        case 'title':
          return (a.title || a.name).localeCompare(b.title || b.name);
        case 'category': {
          const catDiff = (a.category || '').localeCompare(b.category || '');
          if (catDiff !== 0) return catDiff;
          return (a.title || a.name).localeCompare(b.title || b.name);
        }
        case 'stars': {
          const starDiff = (b.stars || 0) - (a.stars || 0);
          if (starDiff !== 0) return starDiff;
          return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
        }
        case 'pushed':
        default:
          return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
      }
    });

    return list;
  }

  function buildStatusBadge(site) {
    if (site.online === false) {
      const label = site.http_status ? `Down · ${site.http_status}` : 'Unreachable';
      return `<span class="status-badge status-error"><span class="status-dot"></span>${escapeHtml(label)}</span>`;
    }
    if (site.legacy) {
      return `<span class="status-badge status-legacy"><span class="status-dot"></span>Legacy · ${escapeHtml(site.http_status || 200)}</span>`;
    }
    if (site.online === true) {
      const label = site.http_status ? `Live · ${site.http_status}` : 'Live';
      return `<span class="status-badge status-live"><span class="status-dot"></span>${escapeHtml(label)}</span>`;
    }
    return `<span class="status-badge status-unknown"><span class="status-dot"></span>Pages Enabled</span>`;
  }

  function renderProjects() {
    const sites = getFilteredSites();
    el.projectsContainer.className = state.view === 'list' ? 'projects-list' : 'projects-grid';
    el.gridViewBtn.classList.toggle('active', state.view === 'grid');
    el.gridViewBtn.setAttribute('aria-pressed', String(state.view === 'grid'));
    el.listViewBtn.classList.toggle('active', state.view === 'list');
    el.listViewBtn.setAttribute('aria-pressed', String(state.view === 'list'));

    if (sites.length === 0) {
      el.projectsContainer.innerHTML = '';
      el.emptyState.hidden = false;
      return;
    }

    el.emptyState.hidden = true;
    el.projectsContainer.innerHTML = sites
      .map((site) => {
        const accent = /^#[0-9a-fA-F]{3,8}$/.test(site.accent || '') ? site.accent : '#38bdf8';
        const lang = site.language || 'Static';
        const langColor = LANG_COLORS[lang] || '#94a3b8';
        const pagesUrl = safeUrl(site.pages_url || defaultPagesUrl(site.name));
        const repoUrl = safeUrl(site.repo_url || `https://github.com/${USERNAME}/${site.name}`);
        const pushedLabel = relativeTime(site.pushed_at);
        const stars = Number(site.stars) || 0;
        const starMarkup = stars > 0
          ? `<span class="meta-item" title="${stars} GitHub star${stars === 1 ? '' : 's'}">★ ${stars}</span>`
          : '';
        const newTag = site.discovered_live
          ? `<span class="tag-new">New</span>`
          : '';

        return `
          <article class="project-card" style="--card-accent: ${accent}">
            <div class="card-top">
              <div class="card-identity">
                <div class="card-icon">${getIconSvg(site.icon)}</div>
                <div class="card-titles">
                  <h2 class="card-title">${escapeHtml(site.title || prettifyName(site.name))}</h2>
                  <span class="card-repo">${escapeHtml(USERNAME)}/${escapeHtml(site.name)}</span>
                </div>
              </div>
              ${buildStatusBadge(site)}
            </div>

            <p class="card-desc">${escapeHtml(site.description || 'GitHub Pages site hosted from this repository.')}</p>

            <div class="card-meta">
              <span class="tag-category">${escapeHtml(site.category || 'Other')}</span>
              ${newTag}
              <span class="meta-item">
                <span class="lang-dot" style="background: ${langColor}"></span>
                ${escapeHtml(lang)}
              </span>
              ${starMarkup}
              <span class="meta-item" title="Last pushed ${escapeHtml(formatShortDate(site.pushed_at))}">${escapeHtml(pushedLabel)}</span>
            </div>

            <div class="card-actions">
              <a class="btn btn-primary" href="${escapeHtml(pagesUrl)}" target="_blank" rel="noopener noreferrer">
                Open Site
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </a>
              <a class="btn btn-secondary" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">Repo</a>
              <button class="btn btn-secondary btn-copy" type="button" data-copy="${escapeHtml(pagesUrl)}" title="Copy live URL" aria-label="Copy live URL for ${escapeHtml(site.title || site.name)}">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderStats();
    renderCategoryChips();
    renderProjects();
  }

  async function loadInitialData() {
    try {
      const metaRes = await fetch('./metadata.json', { cache: 'no-cache' });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        state.overrides = meta.overrides || {};
        if (Array.isArray(meta.excluded_repos)) {
          state.excludedRepos = new Set(meta.excluded_repos.map((n) => n.toLowerCase()));
        }
      }
    } catch (_) {}

    try {
      const res = await fetch('./pages-data.json', { cache: 'no-cache' });
      if (res.ok) {
        const data = await res.json();
        state.sites = Array.isArray(data.sites) ? data.sites : [];
        state.source = data.source || 'snapshot';
        state.generatedAt = data.generated_at || null;
      }
    } catch (err) {
      el.syncStatus.textContent = 'Could not load pages-data.json. Try Sync GitHub.';
    }

    renderAll();

    // Gently merge newer cached live sync if present
    try {
      const cachedRaw = localStorage.getItem(STORAGE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        const cachedTime = new Date(cached.generated_at || 0).getTime();
        const dataTime = new Date(state.generatedAt || 0).getTime();
        if (Array.isArray(cached.sites) && cachedTime > dataTime) {
          mergeSites(cached.sites, cached.generated_at, 'cache');
        }
      }
    } catch (_) {}
  }

  function mergeSites(incomingSites, timestamp, sourceLabel) {
    const existingByName = new Map(state.sites.map((s) => [s.name.toLowerCase(), s]));
    const merged = incomingSites.map((site) => {
      const prev = existingByName.get(site.name.toLowerCase());
      if (!prev) return site;
      return {
        ...prev,
        ...site,
        http_status: site.http_status ?? prev.http_status,
        online: typeof site.online === 'boolean' ? site.online : prev.online,
        page_title: site.page_title || prev.page_title,
        discovered_live: !existingByName.has(site.name.toLowerCase()),
      };
    });

    state.sites = merged;
    state.generatedAt = timestamp;
    state.source = sourceLabel;
    renderAll();
  }

  async function syncWithGitHub() {
    const icon = el.syncBtn.querySelector('.sync-icon');
    el.syncBtn.disabled = true;
    icon?.classList.add('spinning');
    el.syncStatus.textContent = 'Fetching repositories from GitHub API…';

    try {
      const repos = [];
      let page = 1;
      while (page <= 5) {
        const url = `https://api.github.com/users/${USERNAME}/repos?type=owner&per_page=100&sort=pushed&page=${page}`;
        const res = await fetch(url, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) {
          throw new Error(`GitHub API returned ${res.status}`);
        }
        const batch = await res.json();
        if (!Array.isArray(batch) || batch.length === 0) break;
        repos.push(...batch);
        if (batch.length < 100) break;
        page += 1;
      }

      const existingNames = new Set(state.sites.map((s) => s.name.toLowerCase()));
      const discovered = repos
        .filter((r) => r.has_pages && !r.private && !state.excludedRepos.has(r.name.toLowerCase()))
        .map((r) => {
          const ov = state.overrides[r.name] || {};
          const prev = state.sites.find((s) => s.name.toLowerCase() === r.name.toLowerCase()) || {};
          return {
            name: r.name,
            title: ov.title || prev.title || prettifyName(r.name),
            page_title: prev.page_title || '',
            category: ov.category || prev.category || inferCategory(r),
            description: ov.description || r.description || prev.description || 'GitHub Pages site hosted from this repository.',
            pages_url: prev.pages_url || defaultPagesUrl(r.name),
            repo_url: r.html_url,
            language: r.language || ov.language || (r.name.toLowerCase().endsWith('.github.io') ? 'Jekyll' : 'Static'),
            stars: r.stargazers_count || 0,
            default_branch: r.default_branch || 'main',
            build_type: prev.build_type || 'workflow',
            pushed_at: r.pushed_at,
            updated_at: r.updated_at,
            archived: Boolean(r.archived),
            http_status: prev.http_status ?? null,
            online: typeof prev.online === 'boolean' ? prev.online : null,
            icon: ov.icon || prev.icon || (inferCategory(r) === 'Games' ? 'bricks' : 'globe'),
            accent: ov.accent || prev.accent || (inferCategory(r) === 'Games' ? '#f97316' : '#38bdf8'),
            featured: Boolean(ov.featured),
            legacy: Boolean(ov.legacy),
            discovered_live: !existingNames.has(r.name.toLowerCase()),
          };
        });

      const now = new Date().toISOString();
      const newCount = discovered.filter((d) => !existingNames.has(d.name.toLowerCase())).length;

      state.sites = discovered;
      state.generatedAt = now;
      state.source = 'live';
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ generated_at: now, sites: discovered }));
      } catch (_) {}

      renderAll();
      const msg = newCount > 0
        ? `Synced ${discovered.length} sites (${newCount} newly discovered)`
        : `Synced ${discovered.length} GitHub Pages sites — up to date`;
      el.syncStatus.textContent = msg;
      showToast(msg);
    } catch (err) {
      el.syncStatus.textContent = `Sync failed: ${err.message}. Showing last saved data.`;
      showToast('GitHub sync failed — showing cached data');
    } finally {
      el.syncBtn.disabled = false;
      icon?.classList.remove('spinning');
    }
  }

  function bindEvents() {
    el.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderProjects();
    });

    el.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProjects();
    });

    el.gridViewBtn.addEventListener('click', () => {
      state.view = 'grid';
      try { localStorage.setItem(VIEW_KEY, 'grid'); } catch (_) {}
      renderProjects();
    });

    el.listViewBtn.addEventListener('click', () => {
      state.view = 'list';
      try { localStorage.setItem(VIEW_KEY, 'list'); } catch (_) {}
      renderProjects();
    });

    el.categoryChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.category = btn.dataset.category;
      renderCategoryChips();
      renderProjects();
    });

    el.projectsContainer.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (!copyBtn) return;
      const url = copyBtn.dataset.copy;
      try {
        await navigator.clipboard.writeText(url);
        showToast(`Copied ${url}`);
      } catch (_) {
        showToast('Copy failed — please copy manually');
      }
    });

    el.resetFiltersBtn.addEventListener('click', () => {
      state.query = '';
      state.category = 'All';
      el.searchInput.value = '';
      renderCategoryChips();
      renderProjects();
    });

    el.syncBtn.addEventListener('click', syncWithGitHub);

    el.themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== el.searchInput && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        el.searchInput.focus();
      } else if (e.key === 'Escape' && document.activeElement === el.searchInput) {
        if (el.searchInput.value) {
          el.searchInput.value = '';
          state.query = '';
          renderProjects();
        } else {
          el.searchInput.blur();
        }
      }
    });
  }

  bindEvents();
  loadInitialData();
})();

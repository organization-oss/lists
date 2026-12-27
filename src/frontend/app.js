const app = document.querySelector('#app');
const drawer = document.querySelector('#drawer');
let DATA = null;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const size = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MiB` : `${Math.ceil(n / 1024)} KiB`;
const nav = (hash) => { location.hash = hash; };

async function boot() {
  try {
    const res = await fetch('data/lists.json', { cache: 'no-store' });
    DATA = await res.json();
  } catch (err) {
    app.innerHTML = `<div class="notice">Could not load lists data: ${esc(err.message)}</div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

function route() {
  closeDrawer();
  const hash = location.hash.replace(/^#\/?/, '');
  const parts = hash.split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts.length) return renderHome();
  if (parts[0] === 'playlists') return parts[1] ? renderPlaylist(parts[1]) : renderPlaylists();
  if (parts[0] === 'bookmarks') return renderBookmarks();
  if (parts[0] === 'consumables') return renderConsumables();
  if (parts[0] === 'tasks') return renderTasks();
  if (parts[0] === 'issues') return renderIssues();
  renderHome();
}

function renderHome() {
  const p = DATA.playlists;
  const cards = [
    ['Playlists', 'Films, series, music, games, podcasts, audiobooks, sounds', '#/playlists', Object.values(p).reduce((n, x) => n + x.rows.length, 0) + ' rows'],
    ['Bookmarks', 'Browser bookmarks by folder', '#/bookmarks', DATA.bookmarks.rows.length + ' bookmarks'],
    ['Consumables', 'Supermarket and household lists', '#/consumables', Object.values(DATA.consumables).reduce((n, x) => n + x.rows.length, 0) + ' items'],
    ['Tasks', 'Recurring tasks and routines', '#/tasks', DATA.tasks.rows.length + ' tasks'],
    ['Issues', 'Public backlog for lists', '#/issues', 'GitHub issues'],
  ];
  app.innerHTML = `<h1>Lists</h1><p class="muted">Curated lists for everyday lookup.</p><div class="cards">${cards.map(([t, d, h, c]) => `<a class="card" href="${h}"><strong>${esc(t)}</strong><span>${esc(d)}</span><br><span>${esc(c)}</span></a>`).join('')}</div>`;
}

function renderPlaylists() {
  const p = DATA.playlists;
  const labels = { movies: 'Movies', series: 'Series', music: 'Music', games: 'Games', podcasts: 'Podcasts', audiobooks: 'Audiobooks', sounds: 'Sounds' };
  app.innerHTML = `<h1>Playlists</h1><div class="cards">${Object.keys(p).map((name) => `<a class="card" href="#/playlists/${name}"><strong>${esc(labels[name] || name)}</strong><span>${p[name].rows.length} rows</span></a>`).join('')}</div>`;
}

function renderPlaylist(name) {
  const p = DATA.playlists[name];
  if (!p) { app.innerHTML = '<div class="notice">Unknown playlist.</div>'; return; }
  app.innerHTML = `<h1>${esc(name[0].toUpperCase() + name.slice(1))}</h1><div id="view"></div>`;
  mountTable(document.querySelector('#view'), p.rows, p.columns, { key: `playlist-${name}`, linkColumn: null });
}

function renderBookmarks() {
  app.innerHTML = `<h1>Bookmarks</h1><div id="view"></div>`;
  const rows = DATA.bookmarks.rows;
  const cols = DATA.bookmarks.columns;
  mountTable(document.querySelector('#view'), rows, cols, {
    key: 'bookmarks',
    render: (row, col) => {
      if (col === 'url') return `<a href="${esc(row[col])}" target="_blank" rel="noopener">${esc(clean(row[col]).slice(0, 80))}</a>`;
      return esc(row[col] ?? '');
    }
  });
}

function renderConsumables() {
  const lists = Object.keys(DATA.consumables);
  let active = localStorage.getItem('lists-consumable-tab') || lists[0] || 'grocery';
  if (!DATA.consumables[active]) active = lists[0];
  const draw = () => {
    const current = DATA.consumables[active];
    const storeKey = `lists-check-${active}`;
    const checked = new Set(JSON.parse(localStorage.getItem(storeKey) || '[]'));
    const query = (document.querySelector('#cons-search')?.value || '').toLowerCase();
    const rows = current.rows.filter((r) => !query || JSON.stringify(r).toLowerCase().includes(query));
    const sections = [...new Set(rows.map((r) => r.section || 'other'))];
    const items = sections.map((section) => {
      const sectionRows = rows.filter((r) => (r.section || 'other') === section);
      return `<h3>${esc(section)}</h3>` + sectionRows.map((r) => {
        const id = r.name;
        return `<div class="check-row ${checked.has(id) ? 'done' : ''}"><input type="checkbox" id="c-${esc(active + '-' + id)}" data-id="${esc(id)}" ${checked.has(id) ? 'checked' : ''}><label for="c-${esc(active + '-' + id)}">${esc(id)}</label></div>`;
      }).join('');
    }).join('');
    document.querySelector('#cons-list').innerHTML = items || '<div class="empty">No items.</div>';
    document.querySelector('#cons-count').textContent = `${rows.length} items · ${rows.filter((r) => checked.has(r.name)).length} checked`;
    document.querySelectorAll('#cons-list input[type=checkbox]').forEach((box) => box.addEventListener('change', () => {
      const id = box.dataset.id;
      if (box.checked) checked.add(id); else checked.delete(id);
      localStorage.setItem(storeKey, JSON.stringify([...checked]));
      draw();
    }));
  };
  app.innerHTML = `<h1>Consumables</h1><div class="tabs">${lists.map((l) => `<button data-tab="${l}" class="${l === active ? 'active' : ''}">${esc(l)}</button>`).join('')}</div><div class="controls"><input id="cons-search" type="search" placeholder="Search items…"><span id="cons-count" class="count"></span><button id="cons-reset">Clear checks</button></div><div id="cons-list" class="checklist"></div>`;
  app.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { active = b.dataset.tab; localStorage.setItem('lists-consumable-tab', active); renderConsumables(); }));
  document.querySelector('#cons-search').addEventListener('input', draw);
  document.querySelector('#cons-reset').addEventListener('click', () => { localStorage.removeItem(`lists-check-${active}`); draw(); });
  draw();
}

function cadenceLabel(task) {
  const rec = (task.recurrence || '').toLowerCase();
  const n = Number(task.interval || 1);
  if (rec === 'days') return n === 1 ? 'daily' : `every ${n} days`;
  if (rec === 'weeks') return n === 1 ? 'weekly' : n === 2 ? 'biweekly' : `every ${n} weeks`;
  if (rec === 'months') return n === 1 ? 'monthly' : `every ${n} months`;
  if (rec === 'quarterly') return 'quarterly';
  return rec || '—';
}

function renderTasks() {
  let active = 'all';
  const draw = () => {
    const rows = DATA.tasks.rows.filter((t) => {
      const c = cadenceLabel(t);
      if (active === 'all') return true;
      if (active === 'frequent') return c.includes('day') || c === 'daily';
      if (active === 'weekly') return c.includes('week') || c === 'weekly';
      if (active === 'monthly') return c.includes('month');
      if (active === 'quarterly') return c.includes('quarter');
      return true;
    });
    document.querySelector('#task-count').textContent = `${rows.length} tasks`;
    document.querySelector('#task-grid').innerHTML = rows.map((t) => {
      const steps = t.steps ? `<details><summary>Steps</summary><pre>${esc(t.steps)}</pre></details>` : '';
      return `<article class="task-card"><h3>${esc(t.title)}</h3><div class="task-meta"><span class="pill">${esc(cadenceLabel(t))}</span><span class="pill">priority ${esc(t.priority ?? '—')}</span>${(t.labels || []).map((l) => `<span class="pill">${esc(l)}</span>`).join('')}</div><p>${esc(t.summary || '')}</p>${t.done_when ? `<details><summary>Done when</summary><pre>${esc(t.done_when)}</pre></details>` : ''}${steps}</article>`;
    }).join('') || '<div class="empty">No tasks.</div>';
  };
  app.innerHTML = `<h1>Tasks</h1><div class="notice">Routine board. Last-done tracking and “due next 7 days” will use <code>database-api</code> later.</div><div class="controls">${[['all', 'All'], ['frequent', 'Daily / frequent'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['quarterly', 'Quarterly']].map(([k, l]) => `<button data-cadence="${k}" class="${k === active ? 'active' : ''}">${l}</button>`).join('')}<span id="task-count" class="count"></span></div><div id="task-grid" class="task-grid"></div>`;
  app.querySelectorAll('[data-cadence]').forEach((b) => b.addEventListener('click', () => { active = b.dataset.cadence; app.querySelectorAll('[data-cadence]').forEach((x) => x.classList.toggle('active', x === b)); draw(); }));
  draw();
}

async function renderIssues() {
  app.innerHTML = `<h1>Issues</h1><p class="muted">Public backlog for <code>organization-oss/lists</code>. <a href="https://github.com/organization-oss/lists/issues" target="_blank" rel="noopener">Open on GitHub</a></p><div id="issues"><div class="empty">Loading…</div></div>`;
  try {
    const res = await fetch('https://api.github.com/repos/organization-oss/lists/issues?state=open&per_page=100', { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const issues = (await res.json()).filter((i) => !i.pull_request);
    document.querySelector('#issues').innerHTML = issues.length
      ? `<div class="table-wrap"><table><thead><tr><th>#</th><th>Title</th><th>Labels</th><th>Updated</th></tr></thead><tbody>${issues.map((i) => `<tr><td><a href="${esc(i.html_url)}" target="_blank" rel="noopener">#${i.number}</a></td><td>${esc(i.title)}</td><td>${(i.labels || []).map((l) => `<span class="pill">${esc(l.name)}</span>`).join('')}</td><td>${esc((i.updated_at || '').slice(0, 10))}</td></tr>`).join('')}</tbody></table></div>`
      : '<div class="empty">No open issues.</div>';
  } catch (err) {
    document.querySelector('#issues').innerHTML = `<div class="notice">Could not load GitHub issues: ${esc(err.message)}</div>`;
  }
}

function mountTable(container, sourceRows, sourceCols, opts = {}) {
  const key = `lists-cols-${opts.key}`;
  const allCols = sourceCols.length ? sourceCols : Object.keys(sourceRows[0] || {});
  const defaults = allCols.filter((c) => !c.startsWith('_'));
  let visible = JSON.parse(localStorage.getItem(key) || 'null') || defaults;
  visible = visible.filter((c) => allCols.includes(c));
  if (!visible.length) visible = defaults;
  let sortCol = null, sortDir = 1;
  const filters = {};
  const query = () => document.querySelector('.table-search')?.value.toLowerCase() || '';

  const draw = () => {
    const q = query();
    let rows = sourceRows.filter((r) => {
      if (q && !Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))) return false;
      for (const [col, val] of Object.entries(filters)) {
        if (val && !String(r[col] ?? '').toLowerCase().includes(val.toLowerCase())) return false;
      }
      return true;
    });
    if (sortCol) rows = [...rows].sort((a, b) => {
      const x = String(a[sortCol] ?? '').toLowerCase(), y = String(b[sortCol] ?? '').toLowerCase();
      return x.localeCompare(y, undefined, { numeric: true }) * sortDir;
    });
    container.querySelector('.count').textContent = `${rows.length} / ${sourceRows.length} rows`;
    container.querySelector('.table-wrap').innerHTML = `<table><thead><tr>${visible.map((c) => `<th data-col="${esc(c)}">${esc(c)} ${sortCol === c ? (sortDir > 0 ? '▲' : '▼') : ''}<br><input class="filter" data-filter="${esc(c)}" placeholder="filter" value="${esc(filters[c] || '')}"></th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr data-row="${i}">${visible.map((c) => {
      const raw = r[c];
      const val = opts.render ? opts.render(r, c) : esc(Array.isArray(raw) ? raw.join(', ') : clean(raw ?? ''));
      return `<td class="${String(raw ?? '').length > 80 ? 'ellipsis' : ''}">${val || '—'}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table>${rows.length ? '' : '<div class="empty">No rows match.</div>'}`;
    container.querySelectorAll('th').forEach((th) => th.addEventListener('click', (e) => {
      if (e.target.classList.contains('filter')) return;
      const c = th.dataset.col;
      if (sortCol === c) sortDir *= -1; else { sortCol = c; sortDir = 1; }
      draw();
    }));
    container.querySelectorAll('.filter').forEach((inp) => {
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('input', () => { filters[inp.dataset.filter] = inp.value; const pos = inp.selectionStart; draw(); const again = container.querySelector(`.filter[data-filter="${CSS.escape(inp.dataset.filter)}"]`); if (again) { again.focus(); again.setSelectionRange(pos, pos); } });
    });
    container.querySelectorAll('tbody tr').forEach((tr) => tr.addEventListener('click', () => openDrawer(rows[Number(tr.dataset.row)])));
  };

  container.innerHTML = `<div class="controls"><input class="table-search" type="search" placeholder="Search all columns…"><details class="columns-panel"><summary>Columns (${visible.length}/${defaults.length})</summary><div class="columns-menu">${defaults.map((c) => `<label><input type="checkbox" data-col-toggle="${esc(c)}" ${visible.includes(c) ? 'checked' : ''}> ${esc(c)}</label>`).join('')}</div></details><span class="count"></span></div><div class="table-wrap"></div>`;
  const search = container.querySelector('.table-search');
  search.addEventListener('input', draw);
  container.querySelectorAll('[data-col-toggle]').forEach((box) => box.addEventListener('change', () => {
    const c = box.dataset.colToggle;
    if (box.checked) { if (!visible.includes(c)) visible.push(c); } else if (visible.length > 1) visible = visible.filter((x) => x !== c);
    if (!visible.length) visible = [defaults[0]];
    localStorage.setItem(key, JSON.stringify(visible));
    container.querySelector('.columns-panel summary').textContent = `Columns (${visible.length}/${defaults.length})`;
    draw();
  }));
  draw();
}

function openDrawer(row) {
  const entries = Object.entries(row).filter(([k]) => !k.startsWith('_'));
  const detail = row._detail;
  drawer.innerHTML = `<button class="close" id="drawer-close">Close</button><h2>Details</h2><dl class="kv">${entries.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${k === 'url' || k === 'link' ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(typeof v === 'object' ? JSON.stringify(v) : v ?? '')}</dd>`).join('')}</dl>${detail ? `<h2>Notes</h2><pre>${esc(detail)}</pre>` : ''}`;
  drawer.hidden = false;
  document.querySelector('#drawer-close').addEventListener('click', closeDrawer);
}
function closeDrawer() { drawer.hidden = true; drawer.innerHTML = ''; }

boot();

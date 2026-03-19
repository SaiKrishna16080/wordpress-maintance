/**
 * sidebar.js
 * Manages the sidebar: file upload zone (drag & drop), client list rendering,
 * and the "loaded file" banner.
 *
 * Exposes: initSidebar(), renderClientList()
 * Reads globals: allClients, allPlugins, activeClient
 * Calls globals: parseDataFile(), loadData(), selectClient(), showToast()
 */

const COLORS = [
  ['#4f8ef7', '#1a2a4a'],
  ['#22d3a0', '#0d2e25'],
  ['#f59e0b', '#2e2000'],
  ['#a78bfa', '#1e1340'],
  ['#fb7185', '#2e0d18'],
  ['#38bdf8', '#0c2030'],
  ['#f97316', '#2e1500'],
  ['#84cc16', '#142500'],
];

/** Wire up the upload zone and drag-and-drop events. */
function initSidebar() {
  const zone  = document.getElementById('uploadZone');
  const input = document.getElementById('fileInput');

  // File input change
  input.addEventListener('change', (e) => {
    if (e.target.files[0]) _handleFile(e.target.files[0]);
  });

  // Drag & drop
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });

  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) _handleFile(e.dataTransfer.files[0]);
  });
}

/** Handle an incoming file — parse it, then call loadData(). */
function _handleFile(file) {
  parseDataFile(
    file,
    (clients, plugins, fileName) => loadData(clients, plugins, fileName),
    (msg) => showToast(msg, true),
  );
}

/** Render or refresh the client list in the sidebar. */
function renderClientList() {
  const list = document.getElementById('clientList');

  if (allClients.length === 0) {
    list.innerHTML = `
      <div class="sidebar-empty">
        <div class="sidebar-empty-icon">📂</div>
        <div class="sidebar-empty-text">Upload your Excel file to see client sites here</div>
      </div>`;
    document.getElementById('clientCountLabel').textContent = '';
    return;
  }

  document.getElementById('clientCountLabel').textContent = `${allClients.length} sites`;

  const pluginCount = (name) => allPlugins.filter(p => p.client_name === name).length;

  list.innerHTML = allClients.map(c => {
    const [fg, bg]  = COLORS[c.color % COLORS.length];
    const initials  = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const isActive  = activeClient && activeClient.name === c.name;
    const pCount    = pluginCount(c.name);

    return `
      <div class="client-item ${isActive ? 'active' : ''}"
           onclick="selectClient('${_escAttr(c.name)}')">
        <div class="client-avatar" style="background:${bg};color:${fg}">${initials}</div>
        <div class="client-info">
          <div class="client-name">${_esc(c.name)}</div>
          <div class="client-url">${_esc(c.url || 'no URL')}</div>
        </div>
        <span class="client-count">${pCount}p</span>
      </div>`;
  }).join('');
}

/** Show the "file loaded" banner in the sidebar. */
function showLoadedBanner(fileName) {
  document.getElementById('loadedFileName').textContent = fileName;
  document.getElementById('loadedFileBanner').style.display = 'flex';
}

/** Hide the loaded file banner and reset file input. */
function hideLoadedBanner() {
  document.getElementById('loadedFileBanner').style.display = 'none';
  document.getElementById('fileInput').value = '';
}

// ── Private helpers ──
function _esc(s)     { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function _escAttr(s) { return String(s || '').replace(/'/g, "\\'"); }

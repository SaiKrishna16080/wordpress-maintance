/**
 * app.js
 * Main application controller.
 * Manages global state, UI state transitions, data collection,
 * report generation, and master sheet writeback.
 */

// ── Global state ──
let allClients    = [];
let allPlugins    = [];
let activeClient  = null;
let selectedFormat = 'pdf';
let reportCount   = 0;

// ── App init ──
window.addEventListener('load', () => {
  const today = new Date();
  document.getElementById('maintDate').value    = today.toISOString().split('T')[0];
  document.getElementById('reportPeriod').value =
    today.toLocaleString('default', { month: 'long' }).toUpperCase() + '-' + today.getFullYear();

  initSidebar();
  initTaskPanel();
  renderTasks();
  showState('intro');
});

// ── UI State Machine ──
function showState(state) {
  document.getElementById('introState').style.display  = state === 'intro'  ? '' : 'none';
  document.getElementById('selectState').style.display = state === 'select' ? '' : 'none';
  document.getElementById('reportForm').style.display  = state === 'form'   ? '' : 'none';
}

// ── Data loading (called by fileParser after successful parse) ──
function loadData(clients, plugins, fileName) {
  if (clients.length === 0 && plugins.length === 0) {
    showToast('No data found. Check sheet names and columns.', true);
    return;
  }

  allClients   = clients;
  allPlugins   = plugins;
  activeClient = null;

  showLoadedBanner(fileName);
  renderClientList();
  showState('select');
  showToast(`✓ Loaded ${allClients.length} client${allClients.length !== 1 ? 's' : ''}, ${allPlugins.length} plugins`);
}

// ── Clear all loaded data ──
function clearData() {
  allClients   = [];
  allPlugins   = [];
  activeClient = null;
  renderClientList();
  hideLoadedBanner();
  showState('intro');
}

// ── Client selection ──
function selectClient(name) {
  activeClient = allClients.find(c => c.name === name);
  if (!activeClient) return;

  renderClientList();
  _updateClientBanner(activeClient);
  loadPluginsForClient(activeClient.name);
  showState('form');
  document.getElementById('formSubtitle').textContent =
    `${activeClient.name} — monthly retainer log`;
}

function _updateClientBanner(client) {
  const COLORS = [
    ['#4f8ef7','#1a2a4a'],['#22d3a0','#0d2e25'],['#f59e0b','#2e2000'],
    ['#a78bfa','#1e1340'],['#fb7185','#2e0d18'],['#38bdf8','#0c2030'],
    ['#f97316','#2e1500'],['#84cc16','#142500'],
  ];
  const [fg, bg] = COLORS[client.color % COLORS.length];
  const initials = client.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const av = document.getElementById('bannerAvatar');
  av.style.background = bg;
  av.style.color      = fg;
  av.textContent      = initials;

  document.getElementById('bannerName').textContent = client.name;
  document.getElementById('bannerUrl').textContent  = client.url || 'No URL set';
  const pCount = allPlugins.filter(p => p.client_name === client.name).length;
  document.getElementById('bannerMeta').textContent = `${pCount} plugins on record`;
}

// ── Format selection ──
function selectFormat(fmt) {
  selectedFormat = fmt;
  document.getElementById('fmtPDF').classList.toggle('selected',  fmt === 'pdf');
  document.getElementById('fmtDOCX').classList.toggle('selected', fmt === 'docx');
  document.getElementById('rPDF').checked  = fmt === 'pdf';
  document.getElementById('rDOCX').checked = fmt === 'docx';
}

// ── Collect all form data ──
function collectData() {
  return {
    client:       activeClient || { name: 'Unknown', url: '' },
    maintDate:    document.getElementById('maintDate').value,
    handledBy:    document.getElementById('handledBy').value  || 'WP Maintenance Team',
    reportPeriod: document.getElementById('reportPeriod').value,
    hoursWorked:  document.getElementById('hoursWorked').value || '',
    wpVersion:    document.getElementById('wpVersion').value   || '',
    plugins:      getPluginRows(),
    tasks:        getCheckedTasks(),
    notes:        document.getElementById('maintNotes').value,
    generatedAt:  new Date().toLocaleString(),
  };
}

// ── Generate report ──
async function generateReport() {
  const btn = document.getElementById('generateBtn');
  btn.textContent = '⏳ Generating…';
  btn.disabled    = true;

  await new Promise(r => setTimeout(r, 80));

  const data = collectData();

  try {
    // 1. Generate the report file
    if (selectedFormat === 'pdf') {
      await generatePDF(data);
    } else {
      await generateDOCX(data);
    }

    reportCount++;
    document.getElementById('reportCount').textContent =
      `${reportCount} report${reportCount !== 1 ? 's' : ''} generated this session`;

    showToast(`✓ ${selectedFormat.toUpperCase()} downloaded`);

    // 2. Write back updated versions to master Excel (only updated plugins with new version)
    const updatedPlugins = data.plugins
      .filter(p => p.updated && p.newV && p.newV.trim())
      .map(p => ({
        client_name: data.client.name,
        plugin_name: p.name,
        newV:        p.newV.trim(),
      }));

    if (updatedPlugins.length > 0) {
      // Small delay so the report download starts first
      await new Promise(r => setTimeout(r, 600));
      const count = writebackExcel(updatedPlugins);
      if (count > 0) {
        showWritebackBanner(count);
      }
    }

  } catch (err) {
    console.error('[app] Report generation failed:', err);
    showToast('Generation failed — check the browser console', true);
  }

  btn.innerHTML = '<span>⬇</span> Generate Report';
  btn.disabled  = false;
}

// ── Show writeback confirmation banner ──
function showWritebackBanner(count) {
  const banner = document.getElementById('writebackBanner');
  const msg    = document.getElementById('writebackMsg');
  if (!banner) return;
  msg.textContent = `✓ Master sheet updated — ${count} plugin version${count !== 1 ? 's' : ''} written back as new current versions. Upload the downloaded _updated.xlsx next month.`;
  banner.style.display = 'flex';
  setTimeout(() => { banner.style.display = 'none'; }, 8000);
}

// ── Clear form ──
function clearForm() {
  document.getElementById('handledBy').value   = '';
  document.getElementById('hoursWorked').value = '';
  document.getElementById('wpVersion').value   = '';
  document.getElementById('maintNotes').value  = '';
  if (activeClient) loadPluginsForClient(activeClient.name);
  resetTasks();
  showToast('Form cleared');
}

// ── Download template Excel ──
function downloadTemplate() {
  const wb = XLSX.utils.book_new();

  const clientData = [
    ['client_name', 'website_url', 'contact_email'],
    ['TechStartup Blog',   'techstartup.io',    'admin@techstartup.io'],
    ['E-Commerce Store',   'shopglobal.com',     'wp@shopglobal.com'],
    ['Portfolio Agency',   'creativestudio.co',  'team@creativestudio.co'],
  ];

  const pluginData = [
    ['client_name', 'plugin_name', 'current_version', 'category', 'last_updated'],
    ['TechStartup Blog', 'Yoast SEO',           '22.1',   'SEO',         '2026-02-15'],
    ['TechStartup Blog', 'WooCommerce',          '8.5.2',  'eCommerce',   '2026-02-15'],
    ['TechStartup Blog', 'Elementor',            '3.18.0', 'Builder',     '2026-02-15'],
    ['TechStartup Blog', 'WP Rocket',            '3.15.4', 'Performance', '2026-02-15'],
    ['TechStartup Blog', 'Wordfence Security',   '7.11.1', 'Security',    '2026-02-15'],
    ['E-Commerce Store', 'WooCommerce',          '8.4.0',  'eCommerce',   '2026-02-20'],
    ['E-Commerce Store', 'WooCommerce Stripe',   '8.2.1',  'Payment',     '2026-02-20'],
    ['E-Commerce Store', 'WP Super Cache',       '1.12.0', 'Performance', '2026-02-20'],
    ['E-Commerce Store', 'Akismet Anti-Spam',    '5.3.2',  'Security',    '2026-02-20'],
    ['Portfolio Agency', 'Elementor Pro',        '3.19.0', 'Builder',     '2026-01-30'],
    ['Portfolio Agency', 'WPForms',              '1.8.7',  'Forms',       '2026-01-30'],
    ['Portfolio Agency', 'MonsterInsights',      '8.22.0', 'Analytics',   '2026-01-30'],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(clientData);
  ws1['!cols'] = [{wch:28},{wch:24},{wch:30}];

  const ws2 = XLSX.utils.aoa_to_sheet(pluginData);
  ws2['!cols'] = [{wch:28},{wch:28},{wch:18},{wch:16},{wch:16}];

  XLSX.utils.book_append_sheet(wb, ws1, 'Clients');
  XLSX.utils.book_append_sheet(wb, ws2, 'Plugins');
  XLSX.writeFile(wb, 'wp_maintenance_template.xlsx');
  showToast('✓ Template downloaded');
}

// ── Toast notification ──
let _toastTimer;
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent  = msg;
  document.getElementById('toastIcon').textContent = isError ? '✗' : '✓';
  toast.style.borderColor = isError ? 'var(--red)' : 'var(--green)';
  toast.style.color       = isError ? 'var(--red)' : 'var(--green)';
  toast.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

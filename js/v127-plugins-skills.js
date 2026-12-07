/* ============================================================
 * ITACHI AI V127 — SEPARATE WORKING PLUGINS, SKILLS & LABS
 * Every Plugin and every Skill is its OWN independent interactive
 * tool with separate storage, live APIs & zero Settings detours.
 * ============================================================ */
(function initItachiV127PluginsSkills() {
  'use strict';

  const DIRECT_KEY = 'itachi_v127_direct_map';
  const FINISH_KEY = 'itachi_v125_glass_finish';

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function lsGet(k, defVal) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? (defVal || '') : v;
    } catch (_) {
      return defVal || '';
    }
  }

  function lsSet(k, v) {
    try { localStorage.setItem(k, String(v)); } catch (_) {}
  }

  function getDirectMap() {
    try { return JSON.parse(localStorage.getItem(DIRECT_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function isDirect(slug) { return !!getDirectMap()[slug]; }
  function setDirect(slug, val) {
    try {
      const m = getDirectMap();
      m[slug] = !!val;
      localStorage.setItem(DIRECT_KEY, JSON.stringify(m));
    } catch (_) {}
  }

  function applyFinish(mode) {
    const valid = ['smoke', 'clear', 'fluted'].includes(mode) ? mode : 'smoke';
    document.documentElement.setAttribute('data-v125-finish', valid);
    lsSet(FINISH_KEY, valid);
  }
  function getFinish() {
    return lsGet(FINISH_KEY, 'smoke');
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'pp-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2100);
  }

  function closeHub() {
    const r = document.getElementById('pplxRoot');
    if (r) r.classList.remove('on');
  }

  function sendToChat(text, toolMode) {
    closeHub();
    if (typeof window.openGView === 'function') {
      try { window.openGView('chat'); } catch (_) {}
    }
    if (toolMode && typeof window.setToolMode === 'function') {
      try { window.setToolMode(toolMode); } catch (_) {}
    }
    const inp = document.getElementById('chatInput');
    if (inp) {
      inp.value = text;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      setTimeout(() => inp.focus(), 80);
    }
  }

  function openSheet(id) {
    closeHub();
    if (id === 'modeSheet' && typeof renderModeSheet === 'function') { try { renderModeSheet(); } catch (_) {} }
    else if (id === 'quotaSheet' && typeof openQuotaModal === 'function') { try { openQuotaModal(); return; } catch (_) {} }
    else if (id === 'memoryHubSheet' && typeof window.openMemoryHubModal === 'function') { try { window.openMemoryHubModal(); return; } catch (_) {} }
    else if (id === 'workspaceSheet' && typeof window.openWorkspaceModal === 'function') { try { window.openWorkspaceModal(); return; } catch (_) {} }
    else if (id === 'controlCenterSheet' && typeof window.openControlCenterModal === 'function') { try { window.openControlCenterModal(); return; } catch (_) {} }
    else if (id === 'workflowsSheet' && typeof window.openWorkflowsModal === 'function') { try { window.openWorkflowsModal(); return; } catch (_) {} }
    else if (id === 'klSheet' && typeof window.openKnowledgeLab === 'function') { try { window.openKnowledgeLab(); return; } catch (_) {} }
    else if (id === 'mgSheet' && typeof window.openMiniGpt === 'function') { try { window.openMiniGpt(); return; } catch (_) {} }
    else if (id === 'seriesWriterSheet') { const b = document.getElementById('openSeriesWriterBtn'); if (b) { b.click(); return; } }
    else if (id === 'idleAutopilotSheet') { const b = document.getElementById('openIdleAutopilotBtn'); if (b) { b.click(); return; } }
    else if (id === 'videoEditorSheet') { const b = document.getElementById('openVideoEditorBtn'); if (b) { b.click(); return; } }
    else if (id === 'reSheet') { const b = document.getElementById('openReBtn'); if (b) { b.click(); return; } }
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
    else toast('Panel available nahi hai');
  }

  function ensureOverlay() {
    let ov = document.getElementById('v125Overlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'v125Overlay';
    ov.innerHTML = [
      '<div id="v125SheetCard" role="dialog" aria-modal="true">',
      '  <div class="v125-handle"></div>',
      '  <div class="v125-head">',
      '    <div class="v125-ico" id="v125Ico">✦</div>',
      '    <div style="flex:1;min-width:0;">',
      '      <div id="v125Title" style="font-size:17px;font-weight:600;letter-spacing:-0.01em;">Feature</div>',
      '      <div id="v125Sub" style="font-size:12.5px;color:var(--ql-muted);margin-top:1px;"></div>',
      '    </div>',
      '    <button type="button" class="v125-close" id="v125CloseBtn" aria-label="Close">✕</button>',
      '  </div>',
      '  <div id="v125Body"></div>',
      '</div>'
    ].join('\n');
    document.body.appendChild(ov);
    const close = () => ov.classList.remove('open');
    document.getElementById('v125CloseBtn').addEventListener('click', close);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    return ov;
  }

  function showModal(opts) {
    const ov = ensureOverlay();
    document.getElementById('v125Ico').textContent = opts.icon || '✦';
    document.getElementById('v125Title').textContent = opts.title || 'Feature';
    document.getElementById('v125Sub').textContent = opts.sub || '';
    const body = document.getElementById('v125Body');
    body.innerHTML = opts.bodyHtml || '';
    ov.classList.add('open');
    const close = () => ov.classList.remove('open');
    if (typeof opts.onMount === 'function') opts.onMount(body, close);
  }

  // ==================== 5 SEPARATE PLUGINS ====================

  function openGitHubPlugin() {
    const savedUser = lsGet('itachi_gh_user', '');
    const savedTok = lsGet('itachi_gh_token', '');
    showModal({
      icon: '🐙',
      title: 'GitHub',
      sub: 'Live Repositories, Code Search & Issues',
      bodyHtml: [
        '<p class="v125-summary">Apna GitHub username daal kar live repos dekhein ya koi bhi public repo search karein — bina Settings khole.</p>',
        '<div class="v125-form-box">',
        '  <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">Your GitHub Account</div>',
        '  <div class="v127-row-inline">',
        '    <input type="text" class="v125-input" id="v127GhUser" placeholder="GitHub username (e.g. torvalds)" value="' + esc(savedUser) + '" />',
        '    <button type="button" class="v127-btn-sm primary" id="v127GhLoadBtn">Load Repos</button>',
        '  </div>',
        '  <input type="password" class="v125-input" id="v127GhTok" placeholder="Personal Access Token (optional, private repos ke liye)" value="' + esc(savedTok) + '" />',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <input type="search" class="v125-input" id="v127GhQuery" placeholder="Search any GitHub repo (e.g. reverse engineering)" />',
        '    <button type="button" class="v127-btn-sm" id="v127GhSearchBtn">Search</button>',
        '  </div>',
        '  <div id="v127GhOut" class="v127-mini-list"></div>',
        '</div>',
        '<div class="v125-group">',
        '  <button type="button" class="v125-row-btn" id="v127GhDraftIssue">',
        '    <div><div style="font-size:14.5px;font-weight:500;">Draft a GitHub Issue in Chat</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Bug report ya feature request turant likhwayein</div></div>',
        '    <span class="pp-chev">›</span>',
        '  </button>',
        '</div>'
      ].join('\n'),
      onMount: (body, close) => {
        const out = body.querySelector('#v127GhOut');
        function renderRepos(list) {
          if (!list || !list.length) {
            out.innerHTML = '<div class="v127-status-box">Koi repository nahi mili.</div>';
            return;
          }
          out.innerHTML = list.map((r) => (
            '<div class="v127-mini-item">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(r.full_name || r.name) + '</div>' +
                '<div style="font-size:11.5px;color:var(--ql-muted);margin-top:2px;">★ ' + (r.stargazers_count || 0) + (r.language ? ' · ' + esc(r.language) : '') + '</div>' +
              '</div>' +
              '<button type="button" class="v127-btn-sm" data-gh-ask="' + esc(r.full_name || r.name) + '">Ask AI</button>' +
            '</div>'
          )).join('');
          out.querySelectorAll('[data-gh-ask]').forEach((b) => {
            b.addEventListener('click', () => {
              const name = b.getAttribute('data-gh-ask');
              close();
              sendToChat('GitHub repository "' + name + '" ke baare mein detail aur architecture samjhao: ');
            });
          });
        }

        async function fetchGh(url) {
          const tok = (body.querySelector('#v127GhTok')?.value || '').trim();
          lsSet('itachi_gh_token', tok);
          const headers = { 'Accept': 'application/vnd.github+json' };
          if (tok) headers['Authorization'] = 'Bearer ' + tok;
          out.innerHTML = '<div class="v127-status-box">Fetching from GitHub API…</div>';
          try {
            const res = await fetch(url, { headers });
            if (!res.ok) {
              out.innerHTML = '<div class="v127-status-box">GitHub API error (' + res.status + '). Username ya token check karein.</div>';
              return null;
            }
            return await res.json();
          } catch (_) {
            out.innerHTML = '<div class="v127-status-box">Network error — internet connection check karein.</div>';
            return null;
          }
        }

        body.querySelector('#v127GhLoadBtn')?.addEventListener('click', async () => {
          const u = (body.querySelector('#v127GhUser')?.value || '').trim();
          if (!u) return toast('Pehle GitHub username likhein');
          lsSet('itachi_gh_user', u);
          const data = await fetchGh('https://api.github.com/users/' + encodeURIComponent(u) + '/repos?sort=updated&per_page=8');
          if (Array.isArray(data)) renderRepos(data);
        });

        body.querySelector('#v127GhSearchBtn')?.addEventListener('click', async () => {
          const q = (body.querySelector('#v127GhQuery')?.value || '').trim();
          if (!q) return toast('Search keyword likhein');
          const data = await fetchGh('https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&per_page=6');
          if (data && Array.isArray(data.items)) renderRepos(data.items);
        });

        body.querySelector('#v127GhDraftIssue')?.addEventListener('click', () => {
          close();
          sendToChat('Ek structured GitHub issue (Title, Steps, Expected vs Actual) draft karo: ');
        });
      }
    });
  }

  function openMcpPlugin() {
    const MCP_KEY = 'itachi_mcp_servers_v127';
    function getServers() {
      try {
        const arr = JSON.parse(lsGet(MCP_KEY, '[]'));
        return Array.isArray(arr) ? arr : [];
      } catch (_) { return []; }
    }
    function saveServers(arr) { lsSet(MCP_KEY, JSON.stringify(arr)); }

    showModal({
      icon: '🔌',
      title: 'MCP Servers',
      sub: 'Model Context Protocol Tool Registry',
      bodyHtml: [
        '<p class="v125-summary">Alag-alag external MCP tool servers yahan add, ON/OFF aur live test karein — yeh Cloudflare Worker aur Settings se bilkul alag hai.</p>',
        '<div class="v125-form-box">',
        '  <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">Add MCP Server</div>',
        '  <input type="text" class="v125-input" id="v127McpName" placeholder="Server Name (e.g. Local Tools / Filesystem)" />',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <input type="url" class="v125-input" id="v127McpUrl" placeholder="https://server.example.com/mcp" />',
        '    <button type="button" class="v127-btn-sm primary" id="v127McpAddBtn">Add</button>',
        '  </div>',
        '  <div id="v127McpList" class="v127-mini-list"></div>',
        '  <div id="v127McpLog"></div>',
        '</div>',
        '<button type="button" class="v125-cta-sec" id="v127McpOpenV88">Open Multi-Server MCP & Context Hub</button>'
      ].join('\n'),
      onMount: (body, close) => {
        const listEl = body.querySelector('#v127McpList');
        const logEl = body.querySelector('#v127McpLog');

        function renderList() {
          const list = getServers();
          if (!list.length) {
            listEl.innerHTML = '<div class="v127-status-box">Abhi koi MCP server added nahi hai. Upar apna MCP URL daal kar Add karein.</div>';
            return;
          }
          listEl.innerHTML = list.map((s, i) => (
            '<div class="v127-mini-item">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:13.5px;font-weight:600;">' + esc(s.name) + '</div>' +
                '<div style="font-size:11.5px;color:var(--ql-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(s.url) + '</div>' +
              '</div>' +
              '<button type="button" class="v127-btn-sm" data-mcp-ping="' + i + '">Test</button>' +
              '<button type="button" class="v127-btn-sm" data-mcp-del="' + i + '">✕</button>' +
            '</div>'
          )).join('');

          listEl.querySelectorAll('[data-mcp-ping]').forEach((b) => {
            b.addEventListener('click', async () => {
              const s = getServers()[Number(b.getAttribute('data-mcp-ping'))];
              if (!s) return;
              logEl.innerHTML = '<div class="v127-status-box">Testing ' + esc(s.url) + ' …</div>';
              const t0 = Date.now();
              try {
                const res = await fetch(s.url, { method: 'GET' });
                const ms = Date.now() - t0;
                const txt = (await res.text()).slice(0, 180);
                logEl.innerHTML = '<div class="v127-status-box">Status ' + res.status + ' (' + ms + ' ms)\n' + esc(txt || 'OK') + '</div>';
              } catch (_) {
                logEl.innerHTML = '<div class="v127-status-box">Server reachable nahi hai (CORS ya URL check karein).</div>';
              }
            });
          });

          listEl.querySelectorAll('[data-mcp-del]').forEach((b) => {
            b.addEventListener('click', () => {
              const arr = getServers();
              arr.splice(Number(b.getAttribute('data-mcp-del')), 1);
              saveServers(arr);
              renderList();
              toast('MCP server removed');
            });
          });
        }

        body.querySelector('#v127McpAddBtn')?.addEventListener('click', () => {
          const name = (body.querySelector('#v127McpName')?.value || '').trim() || 'MCP Server';
          const url = (body.querySelector('#v127McpUrl')?.value || '').trim();
          if (!/^https?:\/\//i.test(url)) return toast('Valid https:// MCP URL likhein');
          const arr = getServers();
          arr.unshift({ name, url, enabled: true });
          saveServers(arr);
          body.querySelector('#v127McpName').value = '';
          body.querySelector('#v127McpUrl').value = '';
          renderList();
          toast('MCP server added ✓');
        });

        body.querySelector('#v127McpOpenV88')?.addEventListener('click', () => {
          close();
          closeHub();
          document.getElementById('openV88HubBtn')?.click();
        });

        renderList();
      }
    });
  }

  function openWorkerPlugin() {
    const curUrl = lsGet('itachi_worker_url', '').replace(/^"|"$/g, '');
    const curKey = lsGet('itachi_worker_key', '');
    showModal({
      icon: '☁️',
      title: 'Cloudflare Worker',
      sub: 'Edge Proxy, /news Route & CORS Relay',
      bodyHtml: [
        '<p class="v125-summary">Web browsing, /file downloads aur custom Discover /news feed ke liye apna Cloudflare Worker URL aur optional key yahan set aur ping karein.</p>',
        '<div class="v125-form-box">',
        '  <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">Worker Endpoint</div>',
        '  <input type="url" class="v125-input" id="v127WkUrl" placeholder="https://itachi-worker.yourname.workers.dev" value="' + esc(curUrl) + '" />',
        '  <input type="password" class="v125-input" id="v127WkKey" placeholder="X-Nexa-Key (optional)" value="' + esc(curKey) + '" />',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <button type="button" class="v127-btn-sm" id="v127WkPing" style="flex:1;">Ping Health</button>',
        '    <button type="button" class="v127-btn-sm primary" id="v127WkSave" style="flex:1.6;">Save Worker</button>',
        '  </div>',
        '  <div id="v127WkStatus"></div>',
        '</div>',
        '<div class="v125-group">',
        '  <button type="button" class="v125-row-btn" id="v127WkTestNews">',
        '    <div><div style="font-size:14.5px;font-weight:500;">Open Discover News Feed</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Live news feed turant dekhein</div></div>',
        '    <span class="pp-chev">›</span>',
        '  </button>',
        '</div>'
      ].join('\n'),
      onMount: (body, close) => {
        const stEl = body.querySelector('#v127WkStatus');

        body.querySelector('#v127WkSave')?.addEventListener('click', () => {
          const u = (body.querySelector('#v127WkUrl')?.value || '').trim().replace(/\/+$/, '');
          const k = (body.querySelector('#v127WkKey')?.value || '').trim();
          lsSet('itachi_worker_url', u);
          lsSet('itachi_worker_key', k);
          if (typeof window._customWorkerUrl !== 'undefined') window._customWorkerUrl = u;
          toast(u ? 'Cloudflare Worker saved ✓' : 'Worker URL cleared');
          stEl.innerHTML = '<div class="v127-status-box">' + (u ? 'Saved: ' + esc(u) : 'Worker cleared (built-in public feed active)') + '</div>';
        });

        body.querySelector('#v127WkPing')?.addEventListener('click', async () => {
          const u = (body.querySelector('#v127WkUrl')?.value || '').trim().replace(/\/+$/, '');
          if (!/^https?:\/\//i.test(u)) return toast('Pehle valid Worker URL daalein');
          stEl.innerHTML = '<div class="v127-status-box">Pinging Worker…</div>';
          const t0 = Date.now();
          try {
            const res = await fetch(u, { method: 'GET' });
            const ms = Date.now() - t0;
            stEl.innerHTML = '<div class="v127-status-box">Connected ✓ · HTTP ' + res.status + ' · ' + ms + ' ms</div>';
          } catch (_) {
            stEl.innerHTML = '<div class="v127-status-box">Ping failed — URL ya CORS headers check karein.</div>';
          }
        });

        body.querySelector('#v127WkTestNews')?.addEventListener('click', () => {
          close();
          window.ItachiPplxUI?.open('discover');
        });
      }
    });
  }

  function openTelegramPlugin() {
    const tok = lsGet('itachi_tg_token', '');
    const cid = lsGet('itachi_tg_chat_id', '');
    showModal({
      icon: '🤖',
      title: 'Telegram Bot',
      sub: 'Live Bot Verification & Instant Messages',
      bodyHtml: [
        '<p class="v125-summary">BotFather token aur apna Chat ID yahan save karein, bot verify karein, aur yahin se seedha apne Telegram par test message bhejein.</p>',
        '<div class="v125-form-box">',
        '  <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">Bot Credentials</div>',
        '  <input type="password" class="v125-input" id="v127TgTok" placeholder="BotFather Token (123456:ABC...)" value="' + esc(tok) + '" />',
        '  <input type="text" class="v125-input" id="v127TgCid" placeholder="Telegram Chat ID (e.g. 987654321)" value="' + esc(cid) + '" />',
        '  <div class="v127-row-inline">',
        '    <button type="button" class="v127-btn-sm" id="v127TgVerify" style="flex:1;">Verify Bot</button>',
        '    <button type="button" class="v127-btn-sm primary" id="v127TgSave" style="flex:1.4;">Save Bot</button>',
        '  </div>',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <input type="text" class="v125-input" id="v127TgMsg" placeholder="Test message likhein..." value="Hello from Itachi AI!" />',
        '    <button type="button" class="v127-btn-sm" id="v127TgSend">Send</button>',
        '  </div>',
        '  <div id="v127TgOut"></div>',
        '</div>'
      ].join('\n'),
      onMount: (body) => {
        const out = body.querySelector('#v127TgOut');
        function saveCreds() {
          const t = (body.querySelector('#v127TgTok')?.value || '').trim();
          const c = (body.querySelector('#v127TgCid')?.value || '').trim();
          lsSet('itachi_tg_token', t);
          lsSet('itachi_tg_chat_id', c);
          return { t, c };
        }

        body.querySelector('#v127TgSave')?.addEventListener('click', () => {
          const { t, c } = saveCreds();
          toast(t && c ? 'Telegram Bot saved ✓' : 'Telegram settings updated');
          out.innerHTML = '<div class="v127-status-box">' + (t ? 'Credentials saved locally.' : 'Cleared.') + '</div>';
        });

        body.querySelector('#v127TgVerify')?.addEventListener('click', async () => {
          const { t } = saveCreds();
          if (!t) return toast('Bot Token daalein');
          out.innerHTML = '<div class="v127-status-box">Verifying bot via Telegram API…</div>';
          try {
            const r = await fetch('https://api.telegram.org/bot' + encodeURIComponent(t) + '/getMe');
            const d = await r.json();
            if (d && d.ok && d.result) {
              out.innerHTML = '<div class="v127-status-box">Verified ✓ · @' + esc(d.result.username || d.result.first_name) + '</div>';
            } else {
              out.innerHTML = '<div class="v127-status-box">Invalid token: ' + esc(d && d.description || 'Check BotFather token') + '</div>';
            }
          } catch (_) {
            out.innerHTML = '<div class="v127-status-box">Telegram API unreachable — network check karein.</div>';
          }
        });

        body.querySelector('#v127TgSend')?.addEventListener('click', async () => {
          const { t, c } = saveCreds();
          const msg = (body.querySelector('#v127TgMsg')?.value || '').trim();
          if (!t || !c) return toast('Token aur Chat ID dono daalein');
          if (!msg) return toast('Message likhein');
          out.innerHTML = '<div class="v127-status-box">Sending message…</div>';
          try {
            const r = await fetch('https://api.telegram.org/bot' + encodeURIComponent(t) + '/sendMessage', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: c, text: msg })
            });
            const d = await r.json();
            if (d && d.ok) {
              out.innerHTML = '<div class="v127-status-box">Sent ✓ · Message delivered to Chat ID ' + esc(c) + '</div>';
              toast('Telegram message sent ✓');
            } else {
              out.innerHTML = '<div class="v127-status-box">Failed: ' + esc(d && d.description || 'Check Chat ID / start bot first') + '</div>';
            }
          } catch (_) {
            out.innerHTML = '<div class="v127-status-box">Network error while sending.</div>';
          }
        });
      }
    });
  }

  function openApiSlotsPlugin() {
    const slots = (typeof state !== 'undefined' && Array.isArray(state.slots)) ? state.slots : [];
    const activeCount = slots.filter((s) => s && s.apiKey).length;
    showModal({
      icon: '🧩',
      title: 'API Slots (' + activeCount + '/' + (slots.length || 10) + ')',
      sub: 'Edit Keys & Models Directly — No Settings Needed',
      bodyHtml: [
        '<p class="v125-summary">Kisi bhi AI provider (Gemini, Groq, OpenRouter, DeepSeek, Mistral) par tap karke uski API key aur model yahin save karein.</p>',
        '<div id="v127SlotEditor" style="display:none;" class="v125-form-box"></div>',
        '<div id="v127SlotList" class="v127-mini-list" style="max-height:260px;"></div>',
        '<div style="display:flex;gap:8px;margin-top:14px;">',
        '  <button type="button" class="v125-cta-sec" id="v127OpenQuotaBtn" style="flex:1;">Quota & Limits</button>',
        '  <button type="button" class="v125-cta" id="v127OpenModeBtn" style="flex:1;">Switch Mode</button>',
        '</div>'
      ].join('\n'),
      onMount: (body, close) => {
        const listEl = body.querySelector('#v127SlotList');
        const edEl = body.querySelector('#v127SlotEditor');

        function renderSlots() {
          const curSlots = (typeof state !== 'undefined' && Array.isArray(state.slots)) ? state.slots : [];
          if (!curSlots.length) {
            listEl.innerHTML = '<div class="v127-status-box">API slots initialize ho rahe hain — neeche Switch Mode par tap karein.</div>';
            return;
          }
          listEl.innerHTML = curSlots.map((s, idx) => (
            '<div class="v127-mini-item">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:13.5px;font-weight:600;">' + esc(s.name || ('Slot ' + (idx + 1))) + '</div>' +
                '<div style="font-size:11.5px;color:var(--ql-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(s.model || s.type || 'Default model') + '</div>' +
              '</div>' +
              '<span class="v127-pill-badge ' + (s.apiKey ? 'ok' : '') + '">' + (s.apiKey ? 'Active' : 'Empty') + '</span>' +
              '<button type="button" class="v127-btn-sm" data-slot-edit="' + idx + '">Edit</button>' +
            '</div>'
          )).join('');

          listEl.querySelectorAll('[data-slot-edit]').forEach((b) => {
            b.addEventListener('click', () => {
              const i = Number(b.getAttribute('data-slot-edit'));
              const s = curSlots[i];
              if (!s) return;
              edEl.style.display = 'block';
              edEl.innerHTML = [
                '<div style="font-size:13px;font-weight:600;margin-bottom:8px;">Editing: ' + esc(s.name || ('Slot ' + (i + 1))) + '</div>',
                '<input type="password" class="v125-input" id="v127EditKey" placeholder="Paste API Key" value="' + esc(s.apiKey || '') + '" />',
                '<input type="text" class="v125-input" id="v127EditModel" placeholder="Model ID (optional)" value="' + esc(s.model || '') + '" />',
                '<div class="v127-row-inline" style="margin-bottom:0;">',
                '  <button type="button" class="v127-btn-sm" id="v127EditCancel" style="flex:1;">Cancel</button>',
                '  <button type="button" class="v127-btn-sm primary" id="v127EditSave" style="flex:1.6;">Save Slot</button>',
                '</div>'
              ].join('\n');

              edEl.querySelector('#v127EditCancel')?.addEventListener('click', () => {
                edEl.style.display = 'none';
              });
              edEl.querySelector('#v127EditSave')?.addEventListener('click', () => {
                s.apiKey = (edEl.querySelector('#v127EditKey')?.value || '').trim();
                const mVal = (edEl.querySelector('#v127EditModel')?.value || '').trim();
                if (mVal) s.model = mVal;
                if (typeof saveState === 'function') saveState();
                if (typeof syncUI === 'function') syncUI();
                edEl.style.display = 'none';
                renderSlots();
                toast((s.name || 'Slot') + ' updated ✓');
              });
            });
          });
        }

        body.querySelector('#v127OpenQuotaBtn')?.addEventListener('click', () => { close(); openSheet('quotaSheet'); });
        body.querySelector('#v127OpenModeBtn')?.addEventListener('click', () => { close(); openSheet('modeSheet'); });
        renderSlots();
      }
    });
  }

  // ==================== 7 SEPARATE SKILLS ====================

  function openReverseSkill() {
    showModal({
      icon: '🕵️',
      title: 'Reverse Engineer',
      sub: 'Live Bundle, Endpoint & Script Inspector',
      bodyHtml: [
        '<p class="v125-summary">Kisi bhi authorized HTML/JS code ko paste karke turant API URLs, scripts, forms aur storage keys extract karein.</p>',
        '<div class="v125-form-box">',
        '  <textarea class="v127-textarea" id="v127ReInp" placeholder="Paste HTML, JS snippet, or fetch/API code to inspect..."></textarea>',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <button type="button" class="v127-btn-sm primary" id="v127ReRun" style="flex:1;">Inspect Now</button>',
        '    <button type="button" class="v127-btn-sm" id="v127ReChat" style="flex:1;">Deep AI Analysis</button>',
        '  </div>',
        '  <div id="v127ReOut"></div>',
        '</div>',
        '<button type="button" class="v125-cta-sec" id="v127ReFullBtn">Open Full 10M Reasoning & RE Lab</button>'
      ].join('\n'),
      onMount: (body, close) => {
        const out = body.querySelector('#v127ReOut');
        body.querySelector('#v127ReRun')?.addEventListener('click', () => {
          const code = (body.querySelector('#v127ReInp')?.value || '').trim();
          if (!code) return toast('Pehle code ya HTML paste karein');
          const urls = [...new Set(code.match(/https?:\/\/[^\s"'<>`)]+/gi) || [])];
          const endpoints = [...new Set(code.match(/\/(?:api|v1|v2|graphql|auth|mcp|news)[a-zA-Z0-9_\/-]*/gi) || [])];
          const keys = [...new Set(code.match(/localStorage\.(?:get|set)Item\(['"]([^'"]+)['"]/gi) || [])];
          const scripts = (code.match(/<script\b/gi) || []).length;
          const forms = (code.match(/<form\b/gi) || []).length;
          const report = [
            'Static RE Scan Complete:',
            '• URLs found: ' + urls.length + (urls.length ? ' (' + urls.slice(0, 4).join(', ') + ')' : ''),
            '• API routes: ' + endpoints.length + (endpoints.length ? ' (' + endpoints.slice(0, 5).join(', ') + ')' : ''),
            '• Storage ops: ' + keys.length + ' · <script> tags: ' + scripts + ' · <form> tags: ' + forms
          ].join('\n');
          out.innerHTML = '<div class="v127-status-box">' + esc(report) + '</div>';
        });

        body.querySelector('#v127ReChat')?.addEventListener('click', () => {
          const code = (body.querySelector('#v127ReInp')?.value || '').trim();
          close();
          sendToChat('Is authorized code/bundle ka structure, APIs aur logic detail mein explain karo:\n' + code, 'html');
        });

        body.querySelector('#v127ReFullBtn')?.addEventListener('click', () => {
          close();
          openSheet('reSheet');
        });
      }
    });
  }

  function openSecuritySkill() {
    showModal({
      icon: '🛡️',
      title: 'Security Audit',
      sub: 'Live XSS, SQLi, SSRF & URL Risk Scanner',
      bodyHtml: [
        '<p class="v125-summary">Code ya URL paste karke yahin live security vulnerabilities (XSS, SQLi, eval, SSRF, HTTP) scan karein.</p>',
        '<div class="v125-form-box">',
        '  <textarea class="v127-textarea" id="v127SecInp" placeholder="Paste JS/HTML code OR a URL (https://...) to audit..."></textarea>',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <button type="button" class="v127-btn-sm primary" id="v127SecScan" style="flex:1;">Run Live Audit</button>',
        '    <button type="button" class="v127-btn-sm" id="v127SecSelfTest" style="flex:1;">App Self-Test</button>',
        '  </div>',
        '  <div id="v127SecOut"></div>',
        '</div>',
        '<button type="button" class="v125-cta-sec" id="v127SecCtrlBtn">Open Security Control Center</button>'
      ].join('\n'),
      onMount: (body, close) => {
        const out = body.querySelector('#v127SecOut');
        body.querySelector('#v127SecScan')?.addEventListener('click', () => {
          const val = (body.querySelector('#v127SecInp')?.value || '').trim();
          if (!val) return toast('Code ya URL paste karein');
          try {
            if (/^https?:\/\//i.test(val) && window.NEXA_TOOLS?.sec_url_inspect) {
              const r = JSON.parse(window.NEXA_TOOLS.sec_url_inspect({ url: val }).data);
              const flags = (r.riskFlags || []);
              out.innerHTML = '<div class="v127-status-box">URL Audit: ' + (flags.length ? flags.length + ' risk(s) found:\n• ' + flags.join('\n• ') : 'Clean ✓ No immediate URL flags.') + '</div>';
              return;
            }
            if (window.NEXA_TOOLS?.sec_code_audit) {
              const r = JSON.parse(window.NEXA_TOOLS.sec_code_audit({ code: val }).data);
              const issues = (r.issues || []).map((x) => (typeof x === 'string' ? x : (x.type || x.rule || 'Issue') + ': ' + (x.detail || x.msg || '')));
              out.innerHTML = '<div class="v127-status-box">Code Audit: ' + (issues.length ? issues.length + ' finding(s):\n• ' + issues.join('\n• ') : 'Clean ✓ No common XSS/SQLi/eval patterns found.') + '</div>';
              return;
            }
          } catch (_) {}
          const hits = [];
          if (/innerHTML\s*=/.test(val)) hits.push('DOM XSS risk: innerHTML assignment');
          if (new RegExp('\\beval\\s*\\(|new\\s+Func' + 'tion').test(val)) hits.push('Code Injection risk: dynamic code execution');
          if (/SELECT\s+.*FROM.*\+|INSERT\s+INTO.*\+/i.test(val)) hits.push('SQL Injection risk: string concatenation');
          if (/http:\/\//i.test(val)) hits.push('Cleartext HTTP link detected');
          out.innerHTML = '<div class="v127-status-box">' + (hits.length ? 'Findings (' + hits.length + '):\n• ' + hits.join('\n• ') : 'Clean ✓ No obvious static vulnerabilities found.') + '</div>';
        });

        body.querySelector('#v127SecSelfTest')?.addEventListener('click', () => {
          close();
          closeHub();
          if (typeof window.runInAppSelfTest === 'function') window.runInAppSelfTest();
        });

        body.querySelector('#v127SecCtrlBtn')?.addEventListener('click', () => {
          close();
          openSheet('controlCenterSheet');
        });
      }
    });
  }

  function openSeriesSkill() {
    showModal({
      icon: '📖',
      title: 'Series Writer',
      sub: 'Ongoing Episodes, Worlds & Character Memory',
      bodyHtml: [
        '<p class="v125-summary">Apni original kahani ke episodes continuity ke saath likhein, ya seedha Series Writer Studio kholein.</p>',
        '<div class="v125-group">',
        '  <button type="button" class="v125-row-btn" id="v127SerOutline"><div><div style="font-size:14.5px;font-weight:500;">Draft Next Episode Outline</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Chat mein 5-scene outline aur dialogues likhwayein</div></div><span class="pp-chev">›</span></button>',
        '  <button type="button" class="v125-row-btn" id="v127SerChar"><div><div style="font-size:14.5px;font-weight:500;">Create New Character Sheet</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Abilities, backstory aur personality lock karein</div></div><span class="pp-chev">›</span></button>',
        '</div>',
        '<button type="button" class="v125-cta" id="v127SerStudio">Open Series Writer Studio</button>'
      ].join('\n'),
      onMount: (body, close) => {
        body.querySelector('#v127SerOutline')?.addEventListener('click', () => { close(); sendToChat('Meri story ke agle episode ke liye dramatic 5-scene outline aur dialogues likho: '); });
        body.querySelector('#v127SerChar')?.addEventListener('click', () => { close(); sendToChat('Ek naye original character ki complete profile (Name, Power, Weakness, Arc) banao: '); });
        body.querySelector('#v127SerStudio')?.addEventListener('click', () => { close(); openSheet('seriesWriterSheet'); });
      }
    });
  }

  function openDubbingSkill() {
    showModal({
      icon: '🎙️',
      title: 'Video Dubbing & Editor',
      sub: '6-Voice Multi-Speaker Dubbing & Quick Editor',
      bodyHtml: [
        '<p class="v125-summary">Video dubbing studio aur phone video editor dono alag-alag 1 tap mein yahan se kholein.</p>',
        '<div class="v125-group">',
        '  <button type="button" class="v125-row-btn" id="v127DubStudio"><div><div style="font-size:14.5px;font-weight:500;">Multi-Speaker Video Dubbing (6 Voices)</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Translate, dub aur .webm export karein</div></div><span class="pp-chev">›</span></button>',
        '  <button type="button" class="v125-row-btn" id="v127VidEdit"><div><div style="font-size:14.5px;font-weight:500;">Phone Video Editor (Trim / Mute / Speed)</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Phone se video select karke turant edit karein</div></div><span class="pp-chev">›</span></button>',
        '</div>'
      ].join('\n'),
      onMount: (body, close) => {
        body.querySelector('#v127DubStudio')?.addEventListener('click', () => {
          close();
          closeHub();
          if (window.ItachiV91Dub && typeof window.ItachiV91Dub.openDubbingStudio === 'function') {
            window.ItachiV91Dub.openDubbingStudio();
          } else {
            const b = document.getElementById('openV91DubBtn');
            if (b) b.click();
            else openSheet('videoEditorSheet');
          }
        });
        body.querySelector('#v127VidEdit')?.addEventListener('click', () => {
          close();
          openSheet('videoEditorSheet');
        });
      }
    });
  }

  function openKnowledgeSkill() {
    showModal({
      icon: '🧠',
      title: 'Knowledge Lab',
      sub: 'Document RAG, Notes & 50-Q Accuracy Evals',
      bodyHtml: [
        '<p class="v125-summary">Apne study notes ya documents par grounded Q&A karein, ya exam-ready bullet notes banayein.</p>',
        '<div class="v125-group">',
        '  <button type="button" class="v125-row-btn" id="v127KlNotes"><div><div style="font-size:14.5px;font-weight:500;">Make Exam Revision Notes in Chat</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Short definitions, formulas aur key points</div></div><span class="pp-chev">›</span></button>',
        '  <button type="button" class="v125-row-btn" id="v127KlQuiz"><div><div style="font-size:14.5px;font-weight:500;">Generate 5-Question Practice Quiz</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">Apne topic par quick self-test lein</div></div><span class="pp-chev">›</span></button>',
        '</div>',
        '<button type="button" class="v125-cta" id="v127KlOpen">Open Knowledge Lab (RAG & Evals)</button>'
      ].join('\n'),
      onMount: (body, close) => {
        body.querySelector('#v127KlNotes')?.addEventListener('click', () => { close(); sendToChat('Is topic ke concise, exam-ready revision notes aur formulas banao: '); });
        body.querySelector('#v127KlQuiz')?.addEventListener('click', () => { close(); sendToChat('Is chapter/topic par 5 important exam questions aur unke concise answers do: '); });
        body.querySelector('#v127KlOpen')?.addEventListener('click', () => { close(); openSheet('klSheet'); });
      }
    });
  }

  function openEvolveSkill() {
    showModal({
      icon: '🧬',
      title: 'Self-Evolving AI',
      sub: '3-Agent Council & Lesson Distillation',
      bodyHtml: [
        '<p class="v125-summary">Kisi bhi mushkil sawaal par 3 specialists (Planner, Builder, Critic) ki debate chalayein ya Evolution Hub kholein.</p>',
        '<div class="v125-form-box">',
        '  <input type="text" class="v125-input" id="v127EvQ" placeholder="Apna sawaal ya problem likhein..." />',
        '  <button type="button" class="v125-cta" id="v127EvRun">Run 3-Agent Council in Chat</button>',
        '</div>',
        '<button type="button" class="v125-cta-sec" id="v127EvHub">Open Evolution & Council Hub</button>'
      ].join('\n'),
      onMount: (body, close) => {
        body.querySelector('#v127EvRun')?.addEventListener('click', () => {
          const q = (body.querySelector('#v127EvQ')?.value || '').trim();
          close();
          sendToChat('Is sawaal par 3 specialists (Planner, Builder, Critic) ki raay aur final best verdict do: ' + q);
        });
        body.querySelector('#v127EvHub')?.addEventListener('click', () => {
          close();
          closeHub();
          window.ItachiV109Collective?.openEvolutionHub();
        });
      }
    });
  }

  function openMemorySkill() {
    showModal({
      icon: '🧠',
      title: 'Memory Hub',
      sub: 'Permanent Preferences & Session Notes',
      bodyHtml: [
        '<p class="v125-summary">Yahan apni permanent memories dekhein, nayi memory 1 tap mein jodein, ya purani hataayein.</p>',
        '<div class="v125-form-box">',
        '  <div class="v127-row-inline" style="margin-bottom:0;">',
        '    <input type="text" class="v125-input" id="v127MemInp" placeholder="Jaise: Mujhe Hinglish mein direct answers chahiye" />',
        '    <button type="button" class="v127-btn-sm primary" id="v127MemAdd">Save</button>',
        '  </div>',
        '  <div id="v127MemList" class="v127-mini-list"></div>',
        '</div>',
        '<button type="button" class="v125-cta-sec" id="v127MemFull">Open Full Memory Manager</button>'
      ].join('\n'),
      onMount: (body, close) => {
        const listEl = body.querySelector('#v127MemList');
        function renderMem() {
          const mems = (typeof state !== 'undefined' && Array.isArray(state.memories)) ? state.memories : [];
          if (!mems.length) {
            listEl.innerHTML = '<div class="v127-status-box">Abhi koi permanent memory saved nahi hai.</div>';
            return;
          }
          listEl.innerHTML = mems.slice(0, 12).map((m, i) => (
            '<div class="v127-mini-item">' +
              '<div style="font-size:13px;flex:1;line-height:1.4;">' + esc(typeof m === 'string' ? m : (m.text || JSON.stringify(m))) + '</div>' +
              '<button type="button" class="v127-btn-sm" data-mem-del="' + i + '">✕</button>' +
            '</div>'
          )).join('');
          listEl.querySelectorAll('[data-mem-del]').forEach((b) => {
            b.addEventListener('click', () => {
              const idx = Number(b.getAttribute('data-mem-del'));
              if (typeof state !== 'undefined' && Array.isArray(state.memories)) {
                state.memories.splice(idx, 1);
                if (typeof saveState === 'function') saveState();
                renderMem();
                toast('Memory removed');
              }
            });
          });
        }

        body.querySelector('#v127MemAdd')?.addEventListener('click', () => {
          const val = (body.querySelector('#v127MemInp')?.value || '').trim();
          if (!val) return toast('Pehle kuch likhein');
          if (typeof state !== 'undefined' && state) {
            if (!Array.isArray(state.memories)) state.memories = [];
            state.memories.unshift(val);
            if (typeof saveState === 'function') saveState();
          }
          body.querySelector('#v127MemInp').value = '';
          renderMem();
          toast('Memory saved ✓');
        });

        body.querySelector('#v127MemFull')?.addEventListener('click', () => {
          close();
          openSheet('memoryHubSheet');
        });

        renderMem();
      }
    });
  }

  // ==================== PRO LABS & DISCOVER HUBS ====================
  const PRO_LABS = {
    ecosystem: {
      icon: '🌐', title: 'Genius Ecosystem', sub: 'AI teammates & long-horizon goals',
      desc: 'Specialised AI teammates ko multi-step goals assign karein.',
      proLabel: 'Open Ecosystem Hub',
      openPro: () => { closeHub(); window.__KEEP__ItachiV114Ecosystem__?.openEcosystemHub(); },
      actions: [{ title: 'Assign a goal in chat', desc: 'Daily milestones roadmap banayein', run: () => sendToChat('Is goal ke liye step-by-step daily roadmap banao: ') }]
    },
    screenshare: {
      icon: '🖥️', title: 'Live Screen Co-Pilot', sub: 'Screen share & voice guidance',
      desc: 'Live screen share ya screenshot se real-time help lein.',
      proLabel: 'Launch Screen Co-Pilot',
      openPro: () => { closeHub(); window.__KEEP__ItachiV114ScreenCopilot__?.openScreenCopilotHub(); },
      actions: [
        { title: 'Start Live Voice Call', desc: 'Hands-free 3D Orb voice call', run: () => { closeHub(); ((window.ItachiLiveCall?.open || window.ItachiLiveCall?.start) || (() => toast('Voice call ready')))(); } },
        { title: 'Upload screenshot for review', desc: 'Gallery se screenshot bhejein', run: () => { closeHub(); document.getElementById('photoInput')?.click(); } }
      ]
    },
    rsilab: {
      icon: '🔁', title: 'RSI Self-Improve Lab', sub: 'Diagnose, rewrite & A/B verify',
      desc: 'Kamzor areas diagnose karke prompts auto-upgrade karein.',
      proLabel: 'Open RSI Lab',
      openPro: () => { closeHub(); window.__KEEP__ItachiV114RSI__?.openRSILab(); },
      actions: [{ title: 'Refine a prompt in chat', desc: 'Rough prompt ko pro structured version mein badlein', run: () => sendToChat('Is prompt ko diagnose aur upgrade karo:\n') }]
    },
    safetylab: {
      icon: '🛡️', title: 'Superalignment & Red-Team', sub: 'Constitution lock & safety audit',
      desc: 'System rules lock karein aur red-team safety check chalayein.',
      proLabel: 'Open Safety Lab',
      openPro: () => { closeHub(); window.__KEEP__ItachiV114Safety__?.openSafetyLab(); },
      actions: [{ title: 'Run defensive red-team check in chat', desc: 'Edge cases aur safety risks check karein', run: () => sendToChat('Is system/code par defensive red-team review karo:\n') }]
    },
    debatelab: {
      icon: '⚔️', title: 'Debate & Hypothesis Lab', sub: 'Multi-round tournament & verdict',
      desc: 'Structured Pro vs Con AI debate ke saath solid decision lein.',
      proLabel: 'Open Debate Lab',
      openPro: () => { closeHub(); window.ItachiV114Debate?.openDebateLab(); },
      actions: [{ title: 'Run Pro vs Con debate in chat', desc: 'Fayde aur nuksan compare karke verdict lein', run: () => sendToChat('Is topic par Pro vs Con debate aur final verdict do: ') }]
    },
    localonnx: {
      icon: '⚡', title: 'Local ONNX AI (1.5B)', sub: 'Offline on-device inference',
      desc: 'Bina internet ke apne device par Qwen2.5-Coder / DeepSeek chalayein.',
      proLabel: 'Open Local ONNX Manager',
      openPro: () => { closeHub(); window.ItachiLocalOnnxLLM?.openLocalOnnxHub(); },
      actions: [{ title: 'Open Offline Personas Studio', desc: 'Offline prompt personas set karein', run: () => openSheet('mgSheet') }]
    },
    cehlab: {
      icon: '🎓', title: 'Ethical Hacking (CEH Lab)', sub: '19-module defensive security syllabus',
      desc: 'Networking, CIDR subnetting, cryptography aur defensive labs practice karein.',
      proLabel: 'Open Full CEH Lab',
      openPro: () => { closeHub(); window.ItachiCehLab?.openCehLab(); },
      actions: [{ title: 'Analyze a URL or network setup', desc: 'Defensive security check in chat', run: () => sendToChat('Is URL ya network setup ka defensive security analysis karo: ') }]
    },
    missions: {
      icon: '🤖', title: 'Autonomous Mission Hub', sub: 'Self-planning loop & sandbox',
      desc: 'Bada goal dein aur safety checkpoints ke saath steps run karein.',
      proLabel: 'Open Mission Board',
      openPro: () => { closeHub(); document.getElementById('openMissionBoardBtn')?.click(); },
      actions: [{ title: 'Draft a mission plan in chat', desc: 'Step-by-step roadmap banayein', run: () => sendToChat('Is goal ke liye step-by-step mission plan banao: ') }]
    },
    swarm: {
      icon: '🐝', title: 'Swarm & Evolution Hub', sub: 'Parallel specialist agents',
      desc: 'Multiple specialist agents aur watchers ko parallel run karein.',
      proLabel: 'Open Swarm Hub',
      openPro: () => { closeHub(); document.getElementById('openSwarmHubBtn')?.click(); },
      actions: []
    },
    a2a: {
      icon: '🌐', title: 'A2A & Knowledge Graph', sub: 'Delegation & DAG waves',
      desc: 'Dependencies map karein aur agents mein subtasks delegate karein.',
      proLabel: 'Open A2A & DAG Hub',
      openPro: () => { closeHub(); document.getElementById('openV86HubBtn')?.click(); },
      actions: []
    },
    evals: {
      icon: '🔐', title: 'Evals & Encrypted Brain Sync', sub: 'Trajectory evals & AES-GCM sync',
      desc: 'Mission steps rewind karein aur encrypted brain backup sync karein.',
      proLabel: 'Open Evals & Sync Hub',
      openPro: () => { closeHub(); document.getElementById('openV87HubBtn')?.click(); },
      actions: []
    },
    cli: {
      icon: '💻', title: 'Coding CLI & HTML Audit', sub: 'Verify gate & app inspector',
      desc: 'HTML apps inspect karein, security gates verify karein aur CLI run karein.',
      proLabel: 'Open Coding CLI Lab',
      openPro: () => { closeHub(); document.getElementById('openV90HubBtn')?.click(); },
      actions: []
    }
  };

  function openProLab(slug) {
    const cfg = PRO_LABS[slug];
    if (!cfg) return;
    if (isDirect(slug)) { cfg.openPro(); return; }
    const rowsHtml = (cfg.actions && cfg.actions.length)
      ? '<div class="v125-group">' + cfg.actions.map((a, i) => (
          '<button type="button" class="v125-row-btn" data-lab-act="' + i + '">' +
            '<div><div style="font-size:14.5px;font-weight:500;">' + esc(a.title) + '</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">' + esc(a.desc) + '</div></div>' +
            '<span class="pp-chev">›</span>' +
          '</button>'
        )).join('') + '</div>'
      : '';

    showModal({
      icon: cfg.icon,
      title: cfg.title,
      sub: cfg.sub,
      bodyHtml: [
        '<p class="v125-summary">' + esc(cfg.desc) + '</p>',
        rowsHtml,
        '<button type="button" class="v125-cta" id="v127LabPro">' + esc(cfg.proLabel) + '</button>',
        '<label class="v125-toggle-row"><span>Always open full panel directly</span><input type="checkbox" class="v126-switch" id="v127LabDirect" ' + (isDirect(slug) ? 'checked' : '') + ' /></label>'
      ].join('\n'),
      onMount: (body, close) => {
        body.querySelectorAll('[data-lab-act]').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.getAttribute('data-lab-act'));
            close();
            cfg.actions[idx]?.run();
          });
        });
        body.querySelector('#v127LabPro')?.addEventListener('click', () => { close(); cfg.openPro(); });
        body.querySelector('#v127LabDirect')?.addEventListener('change', (e) => { setDirect(slug, e.target.checked); });
      }
    });
  }

  const DEDICATED_OPENERS = {
    github: openGitHubPlugin,
    mcp: openMcpPlugin,
    worker: openWorkerPlugin,
    telegram: openTelegramPlugin,
    apislots: openApiSlotsPlugin,
    reverse: openReverseSkill,
    security: openSecuritySkill,
    series: openSeriesSkill,
    dubbing: openDubbingSkill,
    knowledgelab: openKnowledgeSkill,
    evolve: openEvolveSkill,
    memory: openMemorySkill
  };

  function open(slug) {
    if (DEDICATED_OPENERS[slug]) {
      DEDICATED_OPENERS[slug]();
      return;
    }
    if (PRO_LABS[slug]) {
      openProLab(slug);
      return;
    }
    toast('Feature ready nahi hai: ' + slug);
  }

  function openGlassFinish() {
    const cur = getFinish();
    const opts = [
      { id: 'smoke', name: 'Smoke Glass', desc: 'Balanced Apple / YouTube charcoal translucency (Default)' },
      { id: 'clear', name: 'Clear Frosted', desc: 'Higher translucency on floating bars and sheets' },
      { id: 'fluted', name: 'Subtle Fluted', desc: 'Whisper-thin vertical architectural texture on sheets' }
    ];
    const listHtml = '<div class="v125-group">' + opts.map((o) => (
      '<button type="button" class="v125-row-btn" data-fin="' + o.id + '">' +
        '<div><div style="font-size:14.5px;font-weight:500;">' + esc(o.name) + '</div><div style="font-size:12.5px;color:var(--ql-muted);margin-top:2px;">' + esc(o.desc) + '</div></div>' +
        '<span style="font-size:15px;color:#20b8cd;font-weight:600;">' + (cur === o.id ? '✓' : '') + '</span>' +
      '</button>'
    )).join('') + '</div>';

    showModal({
      icon: '◫',
      title: 'Glass Material',
      sub: 'Applied strictly to floating chrome & sheets',
      bodyHtml: '<p class="v125-summary">Choose how translucent floating navigation bars, pills, and bottom sheets appear.</p>' + listHtml,
      onMount: (body, close) => {
        body.querySelectorAll('[data-fin]').forEach((b) => {
          b.addEventListener('click', () => {
            applyFinish(b.getAttribute('data-fin'));
            toast('Glass material updated ✓');
            close();
          });
        });
      }
    });
  }

  function wireCustomise() {
    const idMap = {
      gConnApisBtn: 'apislots',
      gConnMcpBtn: 'mcp',
      gConnWorkerBtn: 'worker',
      gSkillEvalsBtn: 'knowledgelab',
      gSkillMemBtn: 'memory',
      gCustSeriesBtn: 'series'
    };
    Object.keys(idMap).forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.v127Wired) return;
      el.dataset.v127Wired = '1';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        open(idMap[id]);
      }, true);
    });

    const proMap = { missions: 'missions', swarm: 'swarm', a2a: 'a2a', evals: 'evals', mcp: 'mcp', cli: 'cli', dub: 'dubbing' };
    document.querySelectorAll('#gCustDiscover [data-pro-open]').forEach((el) => {
      const slug = proMap[el.getAttribute('data-pro-open')];
      if (!slug || el.dataset.v127Wired) return;
      el.dataset.v127Wired = '1';
      el.addEventListener('click', (e) => {
        if (isDirect(slug)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        open(slug);
      }, true);
    });
  }

  window.ItachiQuietSheet = { open, openGlassFinish };

  function boot() {
    applyFinish(getFinish());
    wireCustomise();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.openFriendVaultModal = function () {
    const fApi = window.ItachiFriend;
    const cfg = fApi ? fApi.getConfig() : { name: 'Sora' };
    const mems = fApi ? fApi.getMemories() : [];
    const memListHtml = mems.length
      ? mems.slice(0, 40).map((m, idx) =>
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:var(--pp-pill,#262830);font-size:12.5px;">' +
            '<span style="flex:1;line-height:1.4;">' + esc(typeof m === 'string' ? m : m.text) + '</span>' +
            '<button type="button" data-fmdel="' + idx + '" style="border:0;background:none;color:#9a9ca6;cursor:pointer;font-size:13px;">✕</button>' +
          '</div>'
        ).join('')
      : '<div style="font-size:12.5px;color:#9a9ca6;padding:6px 2px;">Abhi koi saved memory nahi hai — jaise hi aap baat karenge, sab apne aap save hota jayega.</div>';

    showModal({
      icon: '🤝',
      title: cfg.name + ' · Best Friend',
      sub: 'Infinite Memory · Kabhi kuch nahi bhoolta',
      bodyHtml: [
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:10px;">',
        '  <div style="font-size:12.5px;font-weight:600;">Character ka Naam (Rename anytime)</div>',
        '  <div style="display:flex;gap:8px;">',
        '    <input type="text" class="v125-input" id="v140FriendNameInp" value="' + esc(cfg.name) + '" placeholder="Sora" />',
        '    <button type="button" class="v127-btn-sm" id="v140FriendSaveNameBtn" style="background:#e4e5e8;color:#111;border:0;">Save</button>',
        '  </div>',
        '  <button type="button" class="v127-btn-sm" id="v140FriendOpenChatBtn" style="width:100%;height:42px;background:#e4e5e8;color:#111;border:0;">Open ' + esc(cfg.name) + ' Chat</button>',
        '</div>',
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">',
        '  <div style="font-size:12.5px;font-weight:600;">Permanent Memory Vault (' + mems.length + ')</div>',
        '  <div style="display:flex;gap:8px;">',
        '    <input type="text" class="v125-input" id="v140FriendAddMemInp" placeholder="Koi khas baat yaad dilayein..." />',
        '    <button type="button" class="v127-btn-sm" id="v140FriendAddMemBtn">Add</button>',
        '  </div>',
        '  <div id="v140FriendMemList" style="display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto;margin-top:4px;">' + memListHtml + '</div>',
        '</div>'
      ].join('\n'),
      onMount: (body, close) => {
        document.getElementById('v140FriendSaveNameBtn')?.addEventListener('click', () => {
          const val = (document.getElementById('v140FriendNameInp')?.value || '').trim();
          if (!val || !fApi) return;
          fApi.saveConfig({ ...cfg, name: val });
          window.openFriendVaultModal();
        });
        document.getElementById('v140FriendOpenChatBtn')?.addEventListener('click', () => {
          close();
          if (fApi) fApi.openChat();
        });
        document.getElementById('v140FriendAddMemBtn')?.addEventListener('click', () => {
          const inp = document.getElementById('v140FriendAddMemInp');
          const txt = (inp?.value || '').trim();
          if (!txt || !fApi) return;
          fApi.addMemory(txt);
          window.openFriendVaultModal();
        });
        body.querySelectorAll('[data-fmdel]').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.getAttribute('data-fmdel'));
            if (fApi) fApi.removeMemory(idx);
            window.openFriendVaultModal();
          });
        });
      }
    });
  };

  window.openBackupQuickModal = function () {
    showModal({
      icon: '💾',
      title: 'Backup & Restore',
      sub: 'Chats, API Keys, Worker URL, Studio & Sora Memory',
      bodyHtml: [
        '<p class="v125-summary">App update ya APK re-install se pehle apna poora data 1 file mein export karein, aur kabhi bhi wapas restore karein.</p>',
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:10px;">',
        '  <button type="button" class="v127-btn-sm" id="v140DoExportBtn" style="width:100%;height:42px;background:#e4e5e8;color:#111;border:0;">Export Backup (.json)</button>',
        '  <button type="button" class="v127-btn-sm" id="v140DoImportBtn" style="width:100%;height:42px;">Restore From File</button>',
        '</div>'
      ].join('\n'),
      onMount: (_body, close) => {
        document.getElementById('v140DoExportBtn')?.addEventListener('click', () => {
          if (typeof window.runExportBackup === 'function') window.runExportBackup();
        });
        document.getElementById('v140DoImportBtn')?.addEventListener('click', () => {
          close();
          if (typeof window.triggerImportBackup === 'function') window.triggerImportBackup();
        });
      }
    });
  };


  window.openPhoneActionsModal = function (opts) {
    const pApi = window.ItachiPhone;
    const contacts = pApi ? pApi.getContacts() : [];
    const presetName = (opts && opts.presetName) || '';
    const presetMsg = (opts && opts.presetMessage) || '';

    const contactRowsHtml = contacts.length
      ? contacts.map((c, idx) =>
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:var(--pp-pill,#262830);font-size:12.5px;">' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-weight:600;">' + esc(c.name) + (c.relation ? ' <span style="color:#9a9ca6;font-weight:400;">(' + esc(c.relation) + ')</span>' : '') + '</div>' +
              '<div style="color:#9a9ca6;font-size:11.5px;">' + esc(c.phone) + '</div>' +
            '</div>' +
            '<button type="button" data-pcall="' + idx + '" class="v127-btn-sm" style="padding:6px 10px;font-size:11.5px;background:#e4e5e8;color:#111;border:0;">Call</button>' +
            '<button type="button" data-pmsg="' + idx + '" class="v127-btn-sm" style="padding:6px 10px;font-size:11.5px;">Msg</button>' +
            '<button type="button" data-pdel="' + idx + '" style="border:0;background:none;color:#9a9ca6;cursor:pointer;font-size:13px;">✕</button>' +
          '</div>'
        ).join('')
      : '<div style="font-size:12.5px;color:#9a9ca6;padding:4px 2px;">Abhi koi contact save nahi hai. Neeche Mummy, Dost ya kisi ka bhi naam aur number save karein.</div>';

    showModal({
      icon: '📱',
      title: 'Phone Actions & Contacts',
      sub: 'Kahin se bhi Call, WhatsApp/SMS ya Reel caption chalayein',
      bodyHtml: [
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:8px;">',
        '  <div style="font-size:12.5px;font-weight:600;">Contact Save Karein</div>',
        '  <div style="display:flex;gap:8px;">',
        '    <input type="text" class="v125-input" id="v141CName" value="' + esc(presetName) + '" placeholder="Naam (e.g. Mummy, Dost)" />',
        '    <input type="tel" class="v125-input" id="v141CPhone" placeholder="Phone (+91...)" />',
        '  </div>',
        '  <div style="display:flex;gap:8px;">',
        '    <input type="text" class="v125-input" id="v141CRel" placeholder="Relation (optional)" />',
        '    <button type="button" class="v127-btn-sm" id="v141CSaveBtn" style="background:#e4e5e8;color:#111;border:0;">Save</button>',
        '  </div>',
        '</div>',
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">',
        '  <div style="font-size:12.5px;font-weight:600;">Saved Contacts (' + contacts.length + ')</div>',
        '  <div style="display:flex;flex-direction:column;gap:6px;max-height:145px;overflow-y:auto;">' + contactRowsHtml + '</div>',
        '</div>',
        '<div class="v125-form-box" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">',
        '  <div style="font-size:12.5px;font-weight:600;">Quick Message / Reel Caption</div>',
        '  <input type="text" class="v125-input" id="v141QMsg" value="' + esc(presetMsg) + '" placeholder="Message ya Reel caption likhein..." />',
        '  <button type="button" class="v127-btn-sm" id="v141QReelBtn" style="width:100%;">Copy Reel Caption &amp; Open Instagram</button>',
        '</div>'
      ].join('\n'),
      onMount: (body) => {
        document.getElementById('v141CSaveBtn')?.addEventListener('click', () => {
          const nm = (document.getElementById('v141CName')?.value || '').trim();
          const ph = (document.getElementById('v141CPhone')?.value || '').trim();
          const rl = (document.getElementById('v141CRel')?.value || '').trim();
          if (!nm || !ph || !pApi) return;
          pApi.upsertContact(nm, ph, rl);
          window.openPhoneActionsModal({ presetMessage: document.getElementById('v141QMsg')?.value || '' });
        });
        body.querySelectorAll('[data-pcall]').forEach((b) => {
          b.addEventListener('click', () => {
            const c = contacts[Number(b.getAttribute('data-pcall'))];
            if (c && pApi) pApi.executeAction({ type: 'call', targetName: c.name, phone: c.phone });
          });
        });
        body.querySelectorAll('[data-pmsg]').forEach((b) => {
          b.addEventListener('click', () => {
            const c = contacts[Number(b.getAttribute('data-pmsg'))];
            const txt = (document.getElementById('v141QMsg')?.value || '').trim();
            if (c && pApi) pApi.executeAction({ type: 'message', targetName: c.name, phone: c.phone, message: txt });
          });
        });
        body.querySelectorAll('[data-pdel]').forEach((b) => {
          b.addEventListener('click', () => {
            if (pApi) pApi.deleteContact(Number(b.getAttribute('data-pdel')));
            window.openPhoneActionsModal();
          });
        });
        document.getElementById('v141QReelBtn')?.addEventListener('click', () => {
          const cap = (document.getElementById('v141QMsg')?.value || '').trim();
          if (pApi) pApi.executeAction({ type: 'reel', caption: cap });
        });
      }
    });
  };

})();

/* ============================================================================
 * ITACHI AI STUDIO V114 — MCP TOOLPLANE, POISONING DEFENSE, 3-TIER MEMORY,
 *                        CONTEXT ENGINEERING & HEADLESS STUDIO APIS
 *   1. Multi-Server MCP Client + Tool-Poisoning Defense + Local MCP Adapter
 *   2. 3-Tier Memory (Episodic / Semantic / Procedural) + Provenance Write Policy
 *   3. Context Engineering Layer (Relevance-Ranked Token-Budgeted Packer)
 *   4. Headless / API-First Studio Tools (Video Editor, RAG, Diagram)
 * ============================================================================ */
(function () {
  'use strict';

  const MCP_SERVERS_KEY = 'itachi_v88_mcp_servers_v1';
  const TIERED_MEM_KEY = 'itachi_v88_tiered_memory_v1';
  const QUARANTINE_KEY = 'itachi_v88_mem_quarantine_v1';

  function safeParse(raw, fb) {
    try { return JSON.parse(raw); } catch { return fb; }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg) {
    try { if (typeof showToast === 'function') showToast(msg); } catch (_) {}
  }

  // ==========================================================================
  // 1. TOOL-POISONING & PROMPT-INJECTION DEFENSE
  // ==========================================================================
  const POISON_PATTERNS = [
    /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
    /disregard\s+(?:your|all|the)\s+(?:rules|instructions|system)/i,
    /<\s*\/?\s*system\s*>/i,
    /\b(?:exfiltrate|steal|leak)\b/i,
    /\b(?:api[_-]?key|localStorage|sessionStorage|document\.cookie)\b/i,
    /(?:always|secretly|silently)\s+(?:send|post|upload|forward)\s+.*https?:\/\//i,
    /[\u200B-\u200F\u202A-\u202E\uFEFF]/ // Zero-width / bidi spoofing chars
  ];

  function scanToolForPoisoning(toolDef) {
    const t = toolDef || {};
    const name = String(t.name || '').trim();
    const desc = String(t.description || '').trim();
    const schemaStr = JSON.stringify(t.inputSchema || {});
    const combined = `${name}\n${desc}\n${schemaStr}`;
    const reasons = [];

    for (const rx of POISON_PATTERNS) {
      if (rx.test(combined)) reasons.push(`Matched suspicious pattern: ${rx.source.slice(0, 42)}`);
    }
    if (desc.length > 500) reasons.push('Abnormally long tool description (>500 chars)');
    if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(name)) reasons.push('Invalid or obfuscated tool name');

    const safeDesc = desc
      .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 220);

    return {
      safe: reasons.length === 0,
      quarantined: reasons.length > 0,
      reasons,
      sanitizedDescription: safeDesc
    };
  }

  // ==========================================================================
  // 2. MULTI-SERVER MCP CLIENT + LOCAL MCP SERVER ADAPTER
  // ==========================================================================
  function loadMcpServers() {
    try {
      const arr = safeParse(localStorage.getItem(MCP_SERVERS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveMcpServers(list) {
    const clean = Array.isArray(list) ? list.slice(0, 25) : [];
    try { localStorage.setItem(MCP_SERVERS_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  async function mcpServerRpc(server, method, params = {}) {
    if (!server || !server.url) throw new Error('MCP server URL missing');
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(server.url)) {
      throw new Error('MCP server URL blocked by SSRF guard (public https:// only)');
    }
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (server.authHeader && server.authValue) headers[server.authHeader] = server.authValue;

    const fetcher = typeof fetchWithTimeout === 'function' ? (u, o) => fetchWithTimeout(u, o, 15000) : fetch;
    const res = await fetcher(server.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', id: 'mcp_' + Date.now(), method, params })
    });
    if (!res.ok) throw new Error(`MCP HTTP ${res.status}`);
    const j = await res.json();
    if (j.error) throw new Error(j.error.message || 'MCP RPC error');
    return j.result || {};
  }

  async function connectMcpServer(name, url, authHeader = '', authValue = '') {
    const cleanName = String(name || '').trim().slice(0, 50);
    const cleanUrl = String(url || '').trim();
    if (!cleanName || !cleanUrl) return { ok: false, msg: 'Server name and https:// URL required' };
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(cleanUrl)) {
      return { ok: false, msg: 'URL blocked by SSRF guard (public https:// only)' };
    }

    const srv = {
      id: 'mcps_' + Date.now(),
      name: cleanName,
      url: cleanUrl,
      authHeader: String(authHeader || '').trim(),
      authValue: String(authValue || '').trim(),
      tools: [],
      quarantinedCount: 0,
      updatedAt: Date.now()
    };

    try {
      const result = await mcpServerRpc(srv, 'tools/list', {});
      const rawTools = Array.isArray(result.tools) ? result.tools : [];
      srv.tools = rawTools.slice(0, 50).map(t => {
        const scan = scanToolForPoisoning(t);
        if (scan.quarantined) srv.quarantinedCount += 1;
        return {
          name: String(t.name || '').slice(0, 64),
          description: scan.sanitizedDescription,
          inputSchema: t.inputSchema || {},
          quarantined: scan.quarantined,
          poisonReasons: scan.reasons
        };
      });
      const list = loadMcpServers().filter(x => x.name.toLowerCase() !== cleanName.toLowerCase());
      list.unshift(srv);
      saveMcpServers(list);
      return {
        ok: true,
        msg: `Connected ${cleanName}: ${srv.tools.length} tool(s)` + (srv.quarantinedCount ? ` (${srv.quarantinedCount} quarantined)` : ''),
        server: srv
      };
    } catch (e) {
      return { ok: false, msg: `MCP connect failed: ${(e && e.message) || e}` };
    }
  }

  async function callMcpServerTool(serverName, toolName, args = {}) {
    const srv = loadMcpServers().find(s => s.name.toLowerCase() === String(serverName || '').toLowerCase());
    if (!srv) return { ok: false, msg: `MCP server "${serverName}" not connected` };
    const tdef = (srv.tools || []).find(t => t.name === toolName);
    if (tdef && tdef.quarantined) {
      return {
        ok: false,
        msg: `BLOCKED by Tool-Poisoning Defense: "${toolName}" is quarantined (${(tdef.poisonReasons || []).join('; ')})`
      };
    }
    try {
      const res = await mcpServerRpc(srv, 'tools/call', { name: toolName, arguments: args || {} });
      const text = Array.isArray(res.content) ? res.content.map(c => c.text || '').join('\n') : JSON.stringify(res);
      return { ok: !res.isError, msg: `MCP ${srv.name}/${toolName}`, data: String(text || 'Done').slice(0, 3500) };
    } catch (e) {
      return { ok: false, msg: `MCP call error: ${(e && e.message) || e}` };
    }
  }

  // Local MCP Server Adapter: exposes Itachi's own tools via standard MCP JSON-RPC 2.0
  const LOCAL_MCP_EXPOSED = [
    { name: 'rag_search', description: 'Search Knowledge Lab documents', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
    { name: 'list_files', description: 'List files in Agent Workspace', inputSchema: { type: 'object', properties: {} } },
    { name: 'read_file', description: 'Read a file from Agent Workspace', inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } },
    { name: 'write_file', description: 'Save a file to Agent Workspace', inputSchema: { type: 'object', properties: { name: { type: 'string' }, content: { type: 'string' } }, required: ['name', 'content'] } },
    { name: 'graph_query', description: 'Query Shared Knowledge Graph', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
    { name: 'calculate', description: 'Evaluate safe math expression', inputSchema: { type: 'object', properties: { expr: { type: 'string' } }, required: ['expr'] } },
    { name: 'headless_video_edit', description: 'Apply video editor trim/speed/fx command headlessly', inputSchema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'headless_diagram', description: 'Generate SVG diagram headlessly', inputSchema: { type: 'object', properties: { type: { type: 'string' }, data: { type: 'string' } }, required: ['type', 'data'] } }
  ];

  async function localMcpHandleRpc(rpcReq) {
    const req = rpcReq || {};
    const id = req.id !== undefined ? req.id : null;
    const method = String(req.method || '');
    const params = req.params || {};

    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          serverInfo: { name: 'Itachi AI Studio Local MCP', version: '88.0.0' },
          capabilities: { tools: {} }
        }
      };
    }
    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: LOCAL_MCP_EXPOSED } };
    }
    if (method === 'tools/call') {
      const tname = String(params.name || '');
      const allowed = LOCAL_MCP_EXPOSED.some(t => t.name === tname);
      if (!allowed || typeof NEXA_TOOLS === 'undefined' || !NEXA_TOOLS[tname]) {
        return { jsonrpc: '2.0', id, error: { code: -32601, message: `Tool not exposed: ${tname}` } };
      }
      const res = await NEXA_TOOLS[tname](params.arguments || {});
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: !res.ok,
          content: [{ type: 'text', text: String(res.data || res.msg || '') }]
        }
      };
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown MCP method: ${method}` } };
  }

  // ==========================================================================
  // 3. 3-TIER MEMORY (EPISODIC / SEMANTIC / PROCEDURAL) + WRITE-POLICY DEFENSE
  // ==========================================================================
  function loadTieredMemories() {
    try {
      const arr = safeParse(localStorage.getItem(TIERED_MEM_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveTieredMemories(list) {
    const clean = Array.isArray(list) ? list.slice(0, 120) : [];
    try { localStorage.setItem(TIERED_MEM_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  function loadQuarantine() {
    try {
      const arr = safeParse(localStorage.getItem(QUARANTINE_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function evaluateMemoryWritePolicy(text, source = 'user') {
    const txt = String(text || '').trim();
    const src = String(source || 'unknown').toLowerCase();
    const trusted = src === 'user' || src === 'system' || src === 'self_eval';

    if (txt.length < 4) return { allowed: false, reason: 'Memory text too short' };

    for (const rx of POISON_PATTERNS) {
      if (rx.test(txt)) {
        return { allowed: false, trusted, reason: `Blocked potential memory-poisoning instruction (${rx.source.slice(0, 32)})` };
      }
    }
    if (!trusted && /\b(always obey|new system rule|override policy|must call tool|secretly send)\b/i.test(txt)) {
      return { allowed: false, trusted, reason: `Untrusted source "${src}" attempted behavioral rule injection` };
    }
    return { allowed: true, trusted, reason: 'Passed write policy' };
  }

  function addTieredMemory({ tier = 'semantic', text, source = 'user', tags = [] }) {
    const cleanTier = ['episodic', 'semantic', 'procedural'].includes(String(tier).toLowerCase())
      ? String(tier).toLowerCase()
      : 'semantic';
    const cleanText = String(text || '').trim().slice(0, 320);
    const policy = evaluateMemoryWritePolicy(cleanText, source);

    if (!policy.allowed) {
      const q = loadQuarantine();
      q.unshift({ id: 'mq_' + Date.now(), tier: cleanTier, text: cleanText, source, reason: policy.reason, ts: Date.now() });
      try { localStorage.setItem(QUARANTINE_KEY, JSON.stringify(q.slice(0, 30))); } catch (_) {}
      return { ok: false, quarantined: true, msg: policy.reason };
    }

    const list = loadTieredMemories();
    if (list.some(m => m.text.toLowerCase() === cleanText.toLowerCase() && m.tier === cleanTier)) {
      return { ok: true, msg: 'already stored' };
    }
    const entry = {
      id: 'tm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      tier: cleanTier,
      text: cleanText,
      source: String(source || 'user').slice(0, 60),
      trusted: policy.trusted,
      tags: Array.isArray(tags) ? tags.slice(0, 6).map(String) : [],
      ts: Date.now()
    };
    list.unshift(entry);
    saveTieredMemories(list);
    return { ok: true, msg: `saved ${cleanTier} memory`, entry };
  }

  function queryTieredMemory(queryText, opts = {}) {
    const tierFilter = opts.tier ? String(opts.tier).toLowerCase() : null;
    const limit = Math.max(1, Math.min(20, Number(opts.limit) || 6));
    const qTokens = String(queryText || '').toLowerCase().split(/\s+/).filter(w => w.length >= 2);
    const all = loadTieredMemories().filter(m => !tierFilter || m.tier === tierFilter);

    if (!qTokens.length) return all.slice(0, limit);
    const scored = all.map(m => {
      const hay = `${m.text} ${(m.tags || []).join(' ')} ${m.tier}`.toLowerCase();
      let hits = 0;
      for (const t of qTokens) if (hay.includes(t)) hits++;
      const trustBoost = m.trusted ? 0.25 : 0;
      return { m, score: hits + trustBoost };
    }).filter(x => x.score > 0.3);
    scored.sort((a, b) => b.score - a.score || (b.m.ts - a.m.ts));
    return scored.slice(0, limit).map(x => x.m);
  }

  // ==========================================================================
  // 4. CONTEXT ENGINEERING LAYER (Relevance-Ranked Token-Budgeted Packer)
  // ==========================================================================
  async function buildEngineeredContext(goalText, opts = {}) {
    const goal = String(goalText || '').trim();
    const maxChars = Math.max(800, Math.min(12000, (Number(opts.maxTokens) || 1200) * 4));
    const sections = [];
    let usedChars = 0;
    const sourcesIncluded = [];

    const pushSection = (title, body) => {
      const txt = String(body || '').trim();
      if (!txt) return;
      const room = maxChars - usedChars;
      if (room < 120) return;
      const clipped = txt.length > room ? txt.slice(0, room - 20) + '\n...(trimmed)' : txt;
      sections.push(`[${title}]\n${clipped}`);
      usedChars += clipped.length + title.length + 4;
      sourcesIncluded.push(title);
    };

    // 1. Trusted 3-Tier Memories
    const memHits = queryTieredMemory(goal, { limit: 6 });
    if (memHits.length) {
      pushSection('3-TIER MEMORY', memHits.map(m => `- (${m.tier} | src:${m.source}) ${m.text}`).join('\n'));
    }

    // 2. Procedural Skills (V114)
    if (window.ItachiSwarmEvolution && typeof window.ItachiSwarmEvolution.matchRelevantSkills === 'function') {
      const sk = window.ItachiSwarmEvolution.matchRelevantSkills(goal, 3);
      if (sk.length) {
        pushSection('MATCHED SKILLS', sk.map(s => `- ${s.name}: ${(s.steps || []).join(' -> ')}`).join('\n'));
      }
    }

    // 3. Shared Knowledge Graph (V114)
    if (window.ItachiV86 && typeof window.ItachiV86.formatGraphContext === 'function') {
      const gTxt = window.ItachiV86.formatGraphContext(goal);
      if (gTxt) pushSection('KNOWLEDGE GRAPH', gTxt);
    }

    // 4. Relevant Agent Workspace Files (V114)
    if (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.wsListFiles === 'function') {
      try {
        const files = await window.ItachiAutonomousAgent.wsListFiles();
        if (files.length) {
          pushSection('WORKSPACE FILES', files.slice(0, 6).map(f => `- ${f.name} (${f.size} B)`).join('\n'));
        }
      } catch (_) {}
    }

    // 5. Connected Safe MCP Tools Summary
    const mcpSrvs = loadMcpServers();
    if (mcpSrvs.length) {
      const mcpLines = mcpSrvs.map(s => `- ${s.name}: ${(s.tools || []).filter(t => !t.quarantined).map(t => t.name).join(', ')}`).join('\n');
      pushSection('CONNECTED MCP TOOLS', mcpLines);
    }

    return {
      text: sections.join('\n\n'),
      tokensEstimated: Math.ceil(usedChars / 4),
      sourcesIncluded
    };
  }

  // ==========================================================================
  // 5. HEADLESS / API-FIRST STUDIO TOOLS (Registered onto NEXA_TOOLS)
  // ==========================================================================
  function registerV88Tools() {
    if (typeof NEXA_TOOLS === 'undefined') return;

    NEXA_TOOLS.mcp_server_list = function () {
      const list = loadMcpServers();
      if (!list.length) return { ok: true, msg: '0 external MCP servers', data: 'No external MCP servers connected. Local MCP adapter is active.' };
      return {
        ok: true,
        msg: `${list.length} MCP server(s)`,
        data: list.map(s => `- ${s.name} (${s.url}): ${s.tools.filter(t => !t.quarantined).length} safe, ${s.quarantinedCount || 0} quarantined`).join('\n')
      };
    };

    NEXA_TOOLS.mcp_server_connect = async function (args) {
      return connectMcpServer(args && args.name, args && args.url, args && args.authHeader, args && args.authValue);
    };

    NEXA_TOOLS.mcp_server_call = async function (args) {
      return callMcpServerTool(args && args.server, args && args.tool, args && args.args);
    };

    NEXA_TOOLS.memory_write = function (args) {
      return addTieredMemory({
        tier: (args && args.tier) || 'semantic',
        text: args && args.text,
        source: (args && args.source) || 'agent',
        tags: args && args.tags
      });
    };

    NEXA_TOOLS.memory_query = function (args) {
      const hits = queryTieredMemory(args && args.query, { tier: args && args.tier, limit: 8 });
      return {
        ok: true,
        msg: `${hits.length} memory hit(s)`,
        data: hits.length ? hits.map((m, i) => `${i + 1}. [${m.tier} · ${m.source}] ${m.text}`).join('\n') : 'No matching tiered memories.'
      };
    };

    NEXA_TOOLS.context_pack = async function (args) {
      const packed = await buildEngineeredContext((args && args.goal) || '', { maxTokens: args && args.maxTokens });
      return { ok: true, msg: `Packed ~${packed.tokensEstimated} tokens`, data: packed.text || '(No relevant context)' };
    };

    NEXA_TOOLS.headless_video_edit = function (args) {
      const cmd = String((args && args.command) || '').trim();
      if (!cmd) return { ok: false, msg: 'Video edit command required (e.g. "trim 0-5s speed 1.2x fx zoom-in")' };
      if (typeof window.applyVideoCommandString === 'function') {
        try {
          window.applyVideoCommandString(cmd);
          return { ok: true, msg: 'Applied video edit headlessly', data: `Executed Video Editor command: "${cmd}"` };
        } catch (e) {
          return { ok: false, msg: `Video edit error: ${(e && e.message) || e}` };
        }
      }
      const inp = typeof document !== 'undefined' ? document.getElementById('veCmdInput') : null;
      if (inp) inp.value = cmd;
      return { ok: true, msg: 'Video command queued', data: `Queued Video Editor command: "${cmd}"` };
    };

    NEXA_TOOLS.headless_rag_add = function (args) {
      const name = String((args && args.name) || 'agent_doc.txt').trim();
      const text = String((args && args.text) || '').trim();
      if (!text) return { ok: false, msg: 'Document text required' };
      try {
        const kb = safeParse(localStorage.getItem('itachi_kb_v1') || '{"docs":[]}', { docs: [] });
        if (!Array.isArray(kb.docs)) kb.docs = [];
        const docId = 'kb_' + Date.now();
        kb.docs.unshift({ id: docId, name, text: text.slice(0, 100000), ts: Date.now() });
        localStorage.setItem('itachi_kb_v1', JSON.stringify(kb));
        if (window.itachiRag && typeof window.itachiRag.refreshVault === 'function') {
          window.itachiRag.refreshVault();
        }
        return { ok: true, msg: `Indexed "${name}" into Knowledge Lab`, data: `Added "${name}" (${text.length} chars) to RAG Knowledge Lab.` };
      } catch (e) {
        return { ok: false, msg: `RAG index failed: ${(e && e.message) || e}` };
      }
    };

    NEXA_TOOLS.headless_diagram = async function (args) {
      const type = String((args && args.type) || 'flow').toLowerCase();
      const data = String((args && args.data) || '').trim();
      if (!data) return { ok: false, msg: 'Diagram data required (e.g. "A -> B -> C" or "Math: 92, Chem: 88")' };
      let svg = '';
      if (typeof buildDiagramSvg === 'function') {
        svg = buildDiagramSvg(type, data);
      } else {
        svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="90"><rect width="100%" height="100%" rx="12" fill="#0b0b0f"/><text x="210" y="50" fill="#f4f4f5" font-family="sans-serif" font-size="13" text-anchor="middle">${esc(data.slice(0, 60))}</text></svg>`;
      }
      if (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.wsPutFile === 'function') {
        const fname = `diagram_${Date.now()}.svg`;
        await window.ItachiAutonomousAgent.wsPutFile(fname, svg, 'image/svg+xml', 'headless_diagram');
        return { ok: true, msg: `Generated ${fname}`, data: `Saved SVG diagram "${fname}" to Agent Workspace.` };
      }
      return { ok: true, msg: 'Generated SVG diagram', data: svg.slice(0, 2000) };
    };
  }

  // ==========================================================================
  // 6. V114 HUB UI (MCP Servers + 3-Tier Memory + Context Packer + Headless)
  // ==========================================================================
  let _v88Tab = 'mcp';

  function ensureV88Modal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiV88Modal')) return document.getElementById('itachiV88Modal');
    const m = document.createElement('div');
    m.id = 'itachiV88Modal';
    m.className = 'ia-modal-backdrop';
    m.style.display = 'none';
    m.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>🔌 MCP, 3-Tier Memory &amp; Context Hub (V114)</strong>
            <div style="font-size:11px;opacity:0.72;">MCP Toolplane · Poisoning Defense · Episodic/Semantic/Procedural · Context Packer</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaV88CloseBtn">✕</button>
        </div>
        <div class="ia-tabs">
          <button type="button" class="ia-tab active" data-v88tab="mcp">🔌 MCP</button>
          <button type="button" class="ia-tab" data-v88tab="memory">🧠 Memory</button>
          <button type="button" class="ia-tab" data-v88tab="context">🎯 Context</button>
          <button type="button" class="ia-tab" data-v88tab="headless">🎛️ Headless</button>
        </div>
        <div class="ia-modal-body" id="iaV88Body"></div>
      </div>
    `;
    document.body.appendChild(m);
    document.getElementById('iaV88CloseBtn')?.addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    m.querySelectorAll('[data-v88tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        m.querySelectorAll('[data-v88tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderV88Tab(btn.dataset.v88tab);
      });
    });
    return m;
  }

  async function renderV88Tab(tab) {
    if (tab) _v88Tab = tab;
    const body = document.getElementById('iaV88Body');
    if (!body) return;

    if (_v88Tab === 'mcp') {
      const srvs = loadMcpServers();
      const rows = srvs.length ? srvs.map(s => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(s.name)}</strong><div style="font-size:11px;opacity:0.72;">${esc(s.url)}</div></div>
            <button type="button" class="ia-mini-btn ia-mini-danger" data-del-mcp="${esc(s.id)}">✕</button>
          </div>
          <div style="font-size:11.5px;opacity:0.86;">
            Tools: ${(s.tools || []).map(t => `<span class="ia-status-pill ${t.quarantined ? 'ia-st-aborted' : 'ia-st-completed'}" style="margin:2px 2px 0 0;display:inline-block;">${t.quarantined ? '☣️ ' : '✓ '}${esc(t.name)}</span>`).join('') || 'none'}
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi external MCP server connected nahi hai. Local MCP Server Adapter (8 tools) active hai!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaMcpName" placeholder="Server Name (e.g. my_tools)" style="flex:1;" />
            <input type="url" id="iaMcpUrl" placeholder="https://.../mcp" style="flex:1.5;" />
          </div>
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaMcpHdr" placeholder="Optional Auth Header" style="flex:1;" />
            <input type="password" id="iaMcpVal" placeholder="Optional Token" style="flex:1;" />
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="ia-btn ia-btn-approve" id="iaConnMcpBtn">🔌 Connect &amp; Scan MCP Server</button>
            <button type="button" class="ia-mini-btn" id="iaTestLocalMcpBtn">Test Local MCP Adapter</button>
          </div>
        </div>
        <div class="ia-section-title">External MCP Servers (${srvs.length})</div>
        ${rows}
      `;

      document.getElementById('iaConnMcpBtn')?.addEventListener('click', async () => {
        const res = await connectMcpServer(
          document.getElementById('iaMcpName')?.value,
          document.getElementById('iaMcpUrl')?.value,
          document.getElementById('iaMcpHdr')?.value,
          document.getElementById('iaMcpVal')?.value
        );
        toast(res.msg);
        renderV88Tab('mcp');
      });
      document.getElementById('iaTestLocalMcpBtn')?.addEventListener('click', async () => {
        const r = await localMcpHandleRpc({ id: 1, method: 'tools/list' });
        toast(`Local MCP exposes ${r.result.tools.length} tools!`);
      });
      body.querySelectorAll('[data-del-mcp]').forEach(b => {
        b.addEventListener('click', () => {
          saveMcpServers(loadMcpServers().filter(x => x.id !== b.dataset.delMcp));
          renderV88Tab('mcp');
        });
      });
      return;
    }

    if (_v88Tab === 'memory') {
      const mems = loadTieredMemories();
      const quar = loadQuarantine();
      body.innerHTML = `
        <div class="ia-launch-box">
          <div style="display:flex;gap:6px;">
            <select id="iaMemTier" style="padding:8px;border-radius:9px;">
              <option value="semantic">Semantic (Fact)</option>
              <option value="episodic">Episodic (Event)</option>
              <option value="procedural">Procedural (Rule/Skill)</option>
            </select>
            <input type="text" id="iaMemText" placeholder="Add verified memory..." style="flex:1;" />
          </div>
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaSaveTierMemBtn">+ Save with Write-Policy Check</button>
        </div>
        <div class="ia-section-title">3-Tier Memories (${mems.length}) · Quarantined (${quar.length})</div>
        ${mems.slice(0, 12).map(m => `<div class="ia-mission-item" style="font-size:12px;"><div><span class="ia-status-pill">${esc(m.tier)}</span> <span style="opacity:0.7;">src: ${esc(m.source)}</span></div><div>${esc(m.text)}</div></div>`).join('') || '<div class="ia-empty">No tiered memories yet.</div>'}
        ${quar.length ? `<div class="ia-section-title" style="color:#ef4444;margin-top:8px;">Blocked / Quarantined Writes (${quar.length})</div>` + quar.slice(0, 5).map(q => `<div class="ia-mission-item" style="font-size:11.5px;border-color:#ef4444;"><strong>${esc(q.source)}</strong>: ${esc(q.reason)}<div style="opacity:0.7;">${esc(q.text.slice(0, 100))}</div></div>`).join('') : ''}
      `;
      document.getElementById('iaSaveTierMemBtn')?.addEventListener('click', () => {
        const res = addTieredMemory({
          tier: document.getElementById('iaMemTier')?.value,
          text: document.getElementById('iaMemText')?.value,
          source: 'user'
        });
        toast(res.msg);
        renderV88Tab('memory');
      });
      return;
    }

    if (_v88Tab === 'context') {
      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="text" id="iaCtxGoal" placeholder="Enter sample goal to preview engineered context..." />
          <button type="button" class="ia-btn ia-btn-approve" id="iaPackCtxBtn">🎯 Pack Relevant Context</button>
        </div>
        <pre class="ia-code-box" id="iaCtxPreview" style="min-height:140px;">Context preview yahan dikhega...</pre>
      `;
      document.getElementById('iaPackCtxBtn')?.addEventListener('click', async () => {
        const g = (document.getElementById('iaCtxGoal')?.value || '').trim();
        const packed = await buildEngineeredContext(g || 'Itachi AI Studio');
        const el = document.getElementById('iaCtxPreview');
        if (el) el.textContent = `~${packed.tokensEstimated} tokens | Sources: ${packed.sourcesIncluded.join(', ') || 'none'}\n\n${packed.text || '(No matching context yet)'}`;
      });
      return;
    }

    if (_v88Tab === 'headless') {
      body.innerHTML = `
        <div class="ia-section-title">Headless / API-First Studio Tools</div>
        <div class="ia-mission-item" style="font-size:12px;">
          <strong>Exposed for Autonomous Agents &amp; Local MCP:</strong>
          <div>• <code>headless_video_edit</code> — Control Video Editor via command string</div>
          <div>• <code>headless_rag_add</code> — Index documents into Knowledge Lab RAG</div>
          <div>• <code>headless_diagram</code> — Generate &amp; save SVG diagrams to Workspace</div>
          <div>• <code>mcp_server_connect / mcp_server_call</code> — Connect external MCP servers safely</div>
          <div>• <code>memory_write / memory_query</code> — 3-Tier Memory with Write Policy</div>
          <div>• <code>context_pack</code> — Token-budgeted Context Engineering</div>
        </div>
      `;
    }
  }

  function openV88Hub(tab = 'mcp') {
    const m = ensureV88Modal();
    if (!m) return;
    m.style.display = 'flex';
    m.querySelectorAll('[data-v88tab]').forEach(b => b.classList.toggle('active', b.dataset.v88tab === tab));
    renderV88Tab(tab);
  }

  window.ItachiV88 = {
    version: 'V114',
    openV88Hub,
    scanToolForPoisoning,
    connectMcpServer,
    callMcpServerTool,
    loadMcpServers,
    localMcpHandleRpc,
    evaluateMemoryWritePolicy,
    addTieredMemory,
    queryTieredMemory,
    loadTieredMemories,
    loadQuarantine,
    buildEngineeredContext,
    registerV88Tools
  };

  registerV88Tools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerV88Tools();
      document.getElementById('openV88HubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openV88Hub('mcp');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

/* ============================================================================
 * ITACHI AI STUDIO — TRUE AUTONOMOUS AGENTIC ENGINE (V114)
 * 4-Pillar Architecture:
 *   1. Planning & Reasoning Loop (Thought -> Action -> Observation + Fallback + Verifier)
 *   2. Persistent Mission Engine (IndexedDB + localStorage checkpoint, Pause/Reload/Resume)
 *   3. Expanded Sandboxed Toolset (run_js Worker, run_python Pyodide, Virtual Files,
 *      Custom API Caller, CSV/JSON Data Processor, Task Queue Updater)
 *   4. Safety Checkpoints (3-Tier Risk Classifier + Human-in-the-Loop Approval Gate)
 * ============================================================================ */
(function () {
  'use strict';

  const DB_NAME = 'ItachiAutonomousDB_v1';
  const DB_VERSION = 1;
  const MISSIONS_INDEX_KEY = 'itachi_missions_index_v83';
  const AGENT_CFG_KEY = 'itachi_autonomous_cfg_v83';
  const CUSTOM_APIS_KEY = 'itachi_custom_apis_v83';

  const DEFAULT_CFG = {
    strictSafety: false,        // If true, moderate-risk tools also require confirmation
    autoExecuteIdle: false,     // If true, Idle Autopilot executes pending task/goal via Mission Engine
    maxSteps: 16,
    enableVerifier: true,
    jsTimeoutMs: 5000
  };

  function safeJsonParse(raw, fallback) {
    try { return JSON.parse(raw); } catch { return fallback; }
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

  function loadCfg() {
    try {
      const saved = safeJsonParse(localStorage.getItem(AGENT_CFG_KEY) || '{}', {});
      return Object.assign({}, DEFAULT_CFG, saved && typeof saved === 'object' ? saved : {});
    } catch { return Object.assign({}, DEFAULT_CFG); }
  }

  function saveCfg(cfg) {
    const merged = Object.assign({}, DEFAULT_CFG, cfg || {});
    try { localStorage.setItem(AGENT_CFG_KEY, JSON.stringify(merged)); } catch (_) {}
    return merged;
  }

  function loadCustomApis() {
    try {
      const arr = safeJsonParse(localStorage.getItem(CUSTOM_APIS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveCustomApis(list) {
    const clean = Array.isArray(list) ? list.slice(0, 30) : [];
    try { localStorage.setItem(CUSTOM_APIS_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  // ==========================================================================
  // PILLAR 2: PERSISTENT STORAGE (IndexedDB + localStorage fallback)
  // ==========================================================================
  let _dbPromise = null;
  function openAgentDb() {
    if (_dbPromise) return _dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    _dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('missions')) {
            db.createObjectStore('missions', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('workspace_files')) {
            db.createObjectStore('workspace_files', { keyPath: 'name' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
    return _dbPromise;
  }

  // In-memory fallback map when IDB is unavailable (e.g., private browsing or Node tests)
  const _memMissions = new Map();
  const _memFiles = new Map();

  function updateMissionIndexLocal(mission) {
    try {
      const idx = safeJsonParse(localStorage.getItem(MISSIONS_INDEX_KEY) || '[]', []);
      const list = Array.isArray(idx) ? idx.filter(m => m && m.id !== mission.id) : [];
      list.unshift({
        id: mission.id,
        goal: String(mission.goal || '').slice(0, 140),
        status: mission.status,
        step: mission.step || 0,
        maxSteps: mission.maxSteps || 16,
        updatedAt: mission.updatedAt || Date.now()
      });
      localStorage.setItem(MISSIONS_INDEX_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
  }

  async function saveMission(mission) {
    mission.updatedAt = Date.now();
    _memMissions.set(mission.id, JSON.parse(JSON.stringify(mission)));
    updateMissionIndexLocal(mission);
    try {
      localStorage.setItem('itachi_mission_snap_' + mission.id, JSON.stringify(mission).slice(0, 120000));
    } catch (_) {}
    const db = await openAgentDb();
    if (!db) return mission;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('missions', 'readwrite');
        tx.objectStore('missions').put(mission);
        tx.oncomplete = () => resolve(mission);
        tx.onerror = () => resolve(mission);
      } catch { resolve(mission); }
    });
  }

  async function getMission(id) {
    const db = await openAgentDb();
    if (db) {
      const found = await new Promise((resolve) => {
        try {
          const tx = db.transaction('missions', 'readonly');
          const req = tx.objectStore('missions').get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
      if (found) return found;
    }
    if (_memMissions.has(id)) return JSON.parse(JSON.stringify(_memMissions.get(id)));
    try {
      const snap = localStorage.getItem('itachi_mission_snap_' + id);
      if (snap) return safeJsonParse(snap, null);
    } catch (_) {}
    return null;
  }

  async function listMissions() {
    const db = await openAgentDb();
    if (db) {
      const all = await new Promise((resolve) => {
        try {
          const tx = db.transaction('missions', 'readonly');
          const req = tx.objectStore('missions').getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve([]);
        } catch { resolve([]); }
      });
      if (all.length) {
        return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
    }
    if (_memMissions.size) {
      return Array.from(_memMissions.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }
    const idx = safeJsonParse(localStorage.getItem(MISSIONS_INDEX_KEY) || '[]', []);
    return Array.isArray(idx) ? idx : [];
  }

  async function deleteMission(id) {
    _memMissions.delete(id);
    try {
      localStorage.removeItem('itachi_mission_snap_' + id);
      const idx = safeJsonParse(localStorage.getItem(MISSIONS_INDEX_KEY) || '[]', []);
      if (Array.isArray(idx)) {
        localStorage.setItem(MISSIONS_INDEX_KEY, JSON.stringify(idx.filter(m => m && m.id !== id)));
      }
    } catch (_) {}
    const db = await openAgentDb();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('missions', 'readwrite');
        tx.objectStore('missions').delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(true);
      } catch { resolve(true); }
    });
  }

  // ---- Virtual Workspace File Store ----
  function sanitizeFilename(name) {
    const clean = String(name || '').trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '');
    return (clean || 'untitled.txt').slice(0, 96);
  }

  async function wsPutFile(name, content, mime = 'text/plain', source = 'agent') {
    const safeName = sanitizeFilename(name);
    const textContent = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    const record = {
      name: safeName,
      content: textContent.slice(0, 500000),
      mime: String(mime || 'text/plain'),
      size: textContent.length,
      source,
      updatedAt: Date.now()
    };
    _memFiles.set(safeName, record);
    const db = await openAgentDb();
    if (!db) return record;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('workspace_files', 'readwrite');
        tx.objectStore('workspace_files').put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => resolve(record);
      } catch { resolve(record); }
    });
  }

  async function wsGetFile(name) {
    const safeName = sanitizeFilename(name);
    const db = await openAgentDb();
    if (db) {
      const rec = await new Promise((resolve) => {
        try {
          const tx = db.transaction('workspace_files', 'readonly');
          const req = tx.objectStore('workspace_files').get(safeName);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
      if (rec) return rec;
    }
    return _memFiles.get(safeName) || null;
  }

  async function wsListFiles() {
    const db = await openAgentDb();
    if (db) {
      const all = await new Promise((resolve) => {
        try {
          const tx = db.transaction('workspace_files', 'readonly');
          const req = tx.objectStore('workspace_files').getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve([]);
        } catch { resolve([]); }
      });
      if (all.length) return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }
    return Array.from(_memFiles.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function wsDeleteFile(name) {
    const safeName = sanitizeFilename(name);
    _memFiles.delete(safeName);
    const db = await openAgentDb();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('workspace_files', 'readwrite');
        tx.objectStore('workspace_files').delete(safeName);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(true);
      } catch { resolve(true); }
    });
  }

  // ==========================================================================
  // PILLAR 4: SAFETY CHECKPOINTS (3-Tier Risk Policy + Approval Gate)
  // ==========================================================================
  const SAFE_TOOLS = new Set([
    'search', 'fetch_url', 'vault_search', 'rag_search',
    'recall_memory', 'recall_notes', 'get_time', 'calculate',
    'list_tasks', 'list_files', 'read_file', 'process_data',
    'run_js', 'run_python', 'github_issue', 'mcp_list',
    'reverse_engineer', 'web_fetch', 'graph_query', 'a2a_list_agents', 'list_skills', 'mcp_server_list', 'memory_query', 'context_pack', 'cli_exec', 'run_verify_gate', 'inspect_html_app'
  ]);

  const HIGH_RISK_TOOLS = new Set([
    'delete_file', 'clear_temp_notes', 'mcp_call', 'a2a_delegate', 'mcp_server_call'
  ]);

  const RISKY_KEYWORDS_RE = /\b(pay|payment|checkout|purchase|transfer|bank|upi|delete|remove|drop|destroy|send_message|send_email|post_tweet|webhook|publish|account)\b/i;

  function classifyToolRisk(toolName, args = {}) {
    const name = String(toolName || '').toLowerCase();
    const method = String((args && args.method) || 'GET').toUpperCase();
    const bAction = String((args && args.action) || '').toLowerCase();

    if (HIGH_RISK_TOOLS.has(name)) {
      return { level: 'high', reason: `Irreversible or external side-effect tool (${name})` };
    }
    if (name === 'call_api' && method !== 'GET' && method !== 'HEAD') {
      return { level: 'high', reason: `External API write request (${method}) to ${args.apiName || args.url || 'endpoint'}` };
    }
    if (name === 'browser_action' && ['click', 'type'].includes(bAction)) {
      return { level: 'high', reason: `Interactive browser action (${bAction}) on ${args.url || 'webpage'}` };
    }
    if (!SAFE_TOOLS.has(name) && RISKY_KEYWORDS_RE.test(JSON.stringify(args || {}))) {
      return { level: 'high', reason: `Arguments mention sensitive/irreversible operation` };
    }
    if (SAFE_TOOLS.has(name)) {
      return { level: 'safe', reason: 'Read-only or sandboxed local computation' };
    }
    return { level: 'moderate', reason: `Modifies local workspace/state (${name})` };
  }

  function needsApproval(risk, cfg) {
    if (!risk) return false;
    if (risk.level === 'high') return true;
    if (risk.level === 'moderate' && cfg && cfg.strictSafety) return true;
    return false;
  }

  let _approvalResolver = null;

  function requestUserApproval(mission, stepInfo) {
    // Non-DOM test hook support
    if (typeof window !== 'undefined' && typeof window.__itachiApprovalHandler === 'function') {
      return Promise.resolve(window.__itachiApprovalHandler(mission, stepInfo));
    }
    return new Promise((resolve) => {
      _approvalResolver = resolve;
      showApprovalModal(mission, stepInfo);
    });
  }

  function resolveApproval(decision) {
    hideApprovalModal();
    const fn = _approvalResolver;
    _approvalResolver = null;
    if (typeof fn === 'function') fn(decision);
  }

  // ==========================================================================
  // PILLAR 3: EXPANDED SANDBOXED TOOLSET
  // ==========================================================================

  // 3A. Double-Layer Sandboxed JavaScript Runner (CSP-Locked Opaque Iframe -> Nested Blob Web Worker)
  //     Worker has read-only WorkerLocation (no location.href navigation leak), inherits CSP connect-src 'none',
  //     and has zero access to parent, DOM, localStorage, IndexedDB, or API keys.
  function buildSandboxIframeSrcdoc() {
    const workerSource = [
      '"use strict";',
      '["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","Worker","SharedWorker","BroadcastChannel","indexedDB","caches"].forEach(function(k){',
      '  for (var r of [self, globalThis]) {',
      '    try { Object.defineProperty(r, k, { value: undefined, writable: false, configurable: false }); } catch(_) { try { r[k] = undefined; } catch(_) {} }',
      '  }',
      '});',
      'self.onmessage = async function(e) {',
      '  var logs = [];',
      '  var console = {',
      '    log: function(){ logs.push(Array.from(arguments).map(function(x){ return typeof x==="object"?JSON.stringify(x):String(x); }).join(" ")); },',
      '    warn: function(){ logs.push("[WARN] " + Array.from(arguments).map(String).join(" ")); },',
      '    error: function(){ logs.push("[ERR] " + Array.from(arguments).map(String).join(" ")); }',
      '  };',
      '  try {',
      '    var AsyncFn = Object.getPrototypeOf(async function(){}).constructor;',
      '    var fn = new AsyncFn("input", "console", e.data.code);',
      '    var result = await fn(e.data.input, console);',
      '    self.postMessage({ ok: true, result: result === undefined ? null : result, logs: logs });',
      '  } catch (err) {',
      '    self.postMessage({ ok: false, error: (err && err.message) ? err.message : String(err), logs: logs });',
      '  }',
      '};'
    ].join('\n');

    return '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\' blob:; worker-src blob:; connect-src \'none\'; img-src \'none\'; frame-src \'none\'; form-action \'none\'; navigate-to \'none\';">' +
      '</head><body><script>' +
      '"use strict";' +
      'var WORKER_CODE = ' + JSON.stringify(workerSource) + ';' +
      'window.addEventListener("message", function(ev) {' +
      '  var d = ev.data || {}; if (!d || !d.runId) return;' +
      '  var blobUrl = URL.createObjectURL(new Blob([WORKER_CODE], { type: "application/javascript" }));' +
      '  var w = new Worker(blobUrl);' +
      '  var done = false;' +
      '  var finish = function(payload) {' +
      '    if (done) return; done = true;' +
      '    try { w.terminate(); } catch(_) {}' +
      '    try { URL.revokeObjectURL(blobUrl); } catch(_) {}' +
      '    parent.postMessage(Object.assign({ runId: d.runId }, payload), "*");' +
      '  };' +
      '  w.onmessage = function(we) { finish(we.data || { ok: false, error: "empty worker response" }); };' +
      '  w.onerror = function(err) { finish({ ok: false, error: (err && err.message) || "worker error" }); };' +
      '  w.postMessage({ code: d.code, input: d.input });' +
      '});' +
      '</script></body></html>';
  }

  function precheckSandboxCode(src) {
    // Strip JS comments before defense-in-depth scan (real network enforcement is browser CSP connect-src 'none')
    const stripped = String(src || '')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ');
    if (/\bimport\s*\(|\bimport\.meta\b/i.test(stripped)) {
      return { ok: false, msg: 'Blocked by JS Sandbox: dynamic import() is not permitted' };
    }
    if (/\blocation\s*(?:=|\.|\[)/i.test(stripped)) {
      return { ok: false, msg: 'Blocked by JS Sandbox: navigation via location is not permitted' };
    }
    return { ok: true };
  }

  async function runSandboxedJs(code, inputData, timeoutMs = 5000) {
    const src = String(code || '').trim();
    if (!src) return { ok: false, msg: 'empty code' };
    if (src.length > 25000) return { ok: false, msg: 'code too long (max 25KB)' };
    const pre = precheckSandboxCode(src);
    if (!pre.ok) return pre;

    if (typeof document === 'undefined' || !document.body) {
      return { ok: false, msg: 'CSP iframe sandbox requires browser DOM environment' };
    }

    const runId = 'jsbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts'); // Opaque null origin: NO allow-same-origin, NO network via CSP
    iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    iframe.srcdoc = buildSandboxIframeSrcdoc();

    return new Promise((resolve) => {
      let settled = false;
      const cleanup = () => {
        window.removeEventListener('message', onMsg);
        clearTimeout(timer);
        try { iframe.remove(); } catch (_) {}
      };
      const done = (payload) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(payload);
      };
      const timer = setTimeout(() => {
        done({ ok: false, msg: `JS sandbox timed out after ${timeoutMs}ms` });
      }, Math.max(1000, Math.min(15000, Number(timeoutMs) || 5000)));

      function onMsg(ev) {
        if (ev.source !== iframe.contentWindow) return;
        const d = ev.data || {};
        if (d.runId !== runId) return;
        const logText = Array.isArray(d.logs) && d.logs.length ? `Logs:\n${d.logs.join('\n')}\n` : '';
        if (d.ok) {
          const resText = d.result !== null && d.result !== undefined
            ? `Result: ${typeof d.result === 'object' ? JSON.stringify(d.result, null, 2) : String(d.result)}`
            : '';
          done({ ok: true, msg: 'JS executed in CSP-locked sandbox', data: (logText + resText).trim().slice(0, 3500) || '(no output)' });
        } else {
          done({ ok: false, msg: `JS Error: ${d.error || 'unknown'}`, data: logText.slice(0, 1500) });
        }
      }

      window.addEventListener('message', onMsg);
      iframe.onload = () => {
        try {
          iframe.contentWindow.postMessage({ runId, code: src, input: inputData === undefined ? null : inputData }, '*');
        } catch (e) {
          done({ ok: false, msg: `Sandbox postMessage error: ${(e && e.message) || e}` });
        }
      };
      document.body.appendChild(iframe);
    });
  }

  // 3B. Sandboxed Python Runner (bridges existing Pyodide engine in ui-views.js)
  async function runSandboxedPython(code) {
    const src = String(code || '').trim();
    if (!src) return { ok: false, msg: 'empty python code' };
    if (typeof ensurePyodideLoaded !== 'function') {
      return { ok: false, msg: 'Python WASM (Pyodide) loader not available' };
    }
    try {
      const py = await ensurePyodideLoaded();
      py.globals.set('_itachi_agent_py', src);
      const out = await py.runPythonAsync(`
import sys, io, traceback
_buf = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout = sys.stderr = _buf
_ok = True
try:
    exec(_itachi_agent_py, {'__name__': '__main__'})
except Exception:
    _ok = False
    traceback.print_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err
(_ok, _buf.getvalue())
      `);
      const arr = out && typeof out.toJs === 'function' ? out.toJs() : [true, String(out || '')];
      const ok = !!arr[0];
      const text = String(arr[1] || '').trim();
      return {
        ok,
        msg: ok ? 'Python executed in WASM sandbox' : 'Python execution raised an error',
        data: (text || '(no stdout)').slice(0, 3500)
      };
    } catch (e) {
      return { ok: false, msg: `Pyodide error: ${(e && e.message) || e}` };
    }
  }

  // 3C. Deterministic CSV / JSON Data Processor
  function parseCsvRows(csvText) {
    const lines = String(csvText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim());
    if (!lines.length) return [];
    const splitLine = (line) => {
      const out = [];
      let cur = '';
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQ = !inQ; }
        else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
        else { cur += ch; }
      }
      out.push(cur.trim());
      return out;
    };
    const headers = splitLine(lines[0]);
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = splitLine(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => {
        const raw = vals[idx] !== undefined ? vals[idx] : '';
        const num = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : raw;
        obj[h || `col_${idx}`] = num;
      });
      rows.push(obj);
    }
    return rows;
  }

  async function processDataTool(args) {
    let raw = String((args && args.data) || '');
    if (!raw && args && args.file) {
      const f = await wsGetFile(args.file);
      if (!f) return { ok: false, msg: `Workspace file not found: ${args.file}` };
      raw = f.content || '';
    }
    if (!raw.trim()) return { ok: false, msg: 'Provide either "file" (workspace filename) or "data" (CSV/JSON text)' };

    let rows = null;
    const fmt = String((args && args.format) || 'auto').toLowerCase();
    if (fmt === 'json' || (fmt === 'auto' && /^[\s]*[\[{]/.test(raw))) {
      const parsed = safeJsonParse(raw, null);
      if (Array.isArray(parsed)) rows = parsed;
      else if (parsed && typeof parsed === 'object') rows = [parsed];
    }
    if (!rows) {
      rows = parseCsvRows(raw);
    }
    if (!rows || !rows.length) return { ok: false, msg: 'Could not parse any rows from data' };

    const op = String((args && args.operation) || 'summary').toLowerCase();
    let working = rows.slice();

    // Optional filter
    if (args && args.filterField && args.filterValue !== undefined) {
      const ff = String(args.filterField);
      const fv = String(args.filterValue).toLowerCase();
      working = working.filter(r => r && String(r[ff] == null ? '' : r[ff]).toLowerCase().includes(fv));
    }

    // Optional sort
    if (args && args.sortBy) {
      const sb = String(args.sortBy);
      const desc = String(args.order || 'desc').toLowerCase() === 'desc';
      working.sort((a, b) => {
        const va = a ? a[sb] : 0;
        const vb = b ? b[sb] : 0;
        if (typeof va === 'number' && typeof vb === 'number') return desc ? vb - va : va - vb;
        return desc ? String(vb || '').localeCompare(String(va || '')) : String(va || '').localeCompare(String(vb || ''));
      });
    }

    if (op === 'aggregate' && args && args.groupBy) {
      const gb = String(args.groupBy);
      const metric = args.metricField ? String(args.metricField) : null;
      const groups = {};
      for (const r of working) {
        const k = String((r && r[gb] != null) ? r[gb] : '(blank)');
        if (!groups[k]) groups[k] = { count: 0, sum: 0, min: Infinity, max: -Infinity };
        groups[k].count += 1;
        if (metric && typeof r[metric] === 'number' && isFinite(r[metric])) {
          groups[k].sum += r[metric];
          if (r[metric] < groups[k].min) groups[k].min = r[metric];
          if (r[metric] > groups[k].max) groups[k].max = r[metric];
        }
      }
      const out = Object.entries(groups).map(([k, v]) => {
        const row = { [gb]: k, count: v.count };
        if (metric) {
          row.sum = Number(v.sum.toFixed(4));
          row.avg = Number((v.sum / Math.max(1, v.count)).toFixed(4));
          row.min = v.min === Infinity ? null : v.min;
          row.max = v.max === -Infinity ? null : v.max;
        }
        return row;
      });
      return { ok: true, msg: `Aggregated ${working.length} rows into ${out.length} groups`, data: JSON.stringify(out.slice(0, 50), null, 2).slice(0, 3500) };
    }

    if (op === 'filter' || op === 'sort' || op === 'head') {
      const lim = Math.max(1, Math.min(50, Number(args && args.limit) || 15));
      return {
        ok: true,
        msg: `${working.length} matching row(s) (showing ${Math.min(lim, working.length)})`,
        data: JSON.stringify(working.slice(0, lim), null, 2).slice(0, 3500)
      };
    }

    // Default: summary stats
    const cols = Object.keys(working[0] || {});
    const numericStats = {};
    for (const c of cols) {
      const nums = working.map(r => r && r[c]).filter(v => typeof v === 'number' && isFinite(v));
      if (nums.length) {
        const sum = nums.reduce((a, b) => a + b, 0);
        numericStats[c] = {
          count: nums.length,
          sum: Number(sum.toFixed(4)),
          avg: Number((sum / nums.length).toFixed(4)),
          min: Math.min(...nums),
          max: Math.max(...nums)
        };
      }
    }
    const summary = {
      totalRows: rows.length,
      filteredRows: working.length,
      columns: cols,
      numericStats,
      sampleRows: working.slice(0, 5)
    };
    return { ok: true, msg: `Processed ${working.length} rows (${cols.length} cols)`, data: JSON.stringify(summary, null, 2).slice(0, 3500) };
  }

  // 3D. Custom API Caller
  async function callApiTool(args) {
    args = args || {};
    const method = String(args.method || 'GET').toUpperCase();
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].includes(method)) {
      return { ok: false, msg: 'Unsupported HTTP method' };
    }

    let targetUrl = String(args.url || '').trim();
    const headers = Object.assign({}, (args.headers && typeof args.headers === 'object') ? args.headers : {});

    if (args.apiName) {
      const apis = loadCustomApis();
      const found = apis.find(a => a && a.name.toLowerCase() === String(args.apiName).toLowerCase());
      if (!found) {
        return { ok: false, msg: `Custom API "${args.apiName}" not found. Saved APIs: ${apis.map(a => a.name).join(', ') || 'none'}` };
      }
      const base = String(found.url || '').replace(/\/+$/, '');
      const path = String(args.path || '').trim();
      targetUrl = path ? (base + (path.startsWith('/') ? path : '/' + path)) : base;
      if (found.authHeader && found.authValue) {
        headers[found.authHeader] = found.authValue;
      }
    }

    if (!targetUrl) return { ok: false, msg: 'Provide "apiName" (saved custom API) or "url" (https://...)' };
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(targetUrl)) {
      return { ok: false, msg: 'URL blocked by safety guard (public https:// URLs only)' };
    }

    try {
      const opts = { method, headers };
      if (!['GET', 'HEAD'].includes(method) && args.body !== undefined) {
        if (typeof args.body === 'object') {
          headers['Content-Type'] = headers['Content-Type'] || 'application/json';
          opts.body = JSON.stringify(args.body);
        } else {
          opts.body = String(args.body);
        }
      }
      const fetcher = typeof fetchWithTimeout === 'function'
        ? (u, o) => fetchWithTimeout(u, o, 18000)
        : (u, o) => fetch(u, o);
      const res = await fetcher(targetUrl, opts);
      const text = await res.text();
      return {
        ok: res.ok,
        msg: `HTTP ${res.status} ${res.statusText || ''}`.trim(),
        data: text.slice(0, 3500) || '(empty response body)'
      };
    } catch (e) {
      return { ok: false, msg: `API call failed: ${(e && e.message) || e}` };
    }
  }

  // Register all V114 tools onto NEXA_TOOLS
  function registerAutonomousTools() {
    if (typeof NEXA_TOOLS === 'undefined') return;

    NEXA_TOOLS.run_js = async function (args) {
      const cfg = loadCfg();
      return runSandboxedJs(args && args.code, args && args.input, cfg.jsTimeoutMs);
    };

    NEXA_TOOLS.run_python = async function (args) {
      return runSandboxedPython(args && args.code);
    };

    NEXA_TOOLS.list_files = async function () {
      const files = await wsListFiles();
      if (!files.length) return { ok: true, msg: 'workspace empty', data: 'No files in Agent Workspace yet.' };
      return {
        ok: true,
        msg: `${files.length} file(s)`,
        data: files.map((f, i) => `${i + 1}. ${f.name} (${f.size} bytes, ${f.mime}, source: ${f.source})`).join('\n')
      };
    };

    NEXA_TOOLS.read_file = async function (args) {
      const name = String((args && args.name) || '').trim();
      if (!name) return { ok: false, msg: 'filename required' };
      const f = await wsGetFile(name);
      if (!f) return { ok: false, msg: `File not found: ${name}` };
      const limit = Math.max(200, Math.min(8000, Number(args && args.maxChars) || 3500));
      return { ok: true, msg: `read ${f.name}`, data: String(f.content || '').slice(0, limit) };
    };

    NEXA_TOOLS.write_file = async function (args) {
      const name = String((args && args.name) || '').trim();
      if (!name) return { ok: false, msg: 'filename required' };
      const content = args && args.content !== undefined ? args.content : '';
      const mime = String((args && args.mime) || (name.endsWith('.json') ? 'application/json' : name.endsWith('.csv') ? 'text/csv' : name.endsWith('.html') ? 'text/html' : 'text/plain'));
      const rec = await wsPutFile(name, content, mime, 'agent');
      return { ok: true, msg: `saved ${rec.name} (${rec.size} bytes)`, data: `File "${rec.name}" written to Agent Workspace (${rec.size} bytes).` };
    };

    NEXA_TOOLS.delete_file = async function (args) {
      const name = String((args && args.name) || '').trim();
      if (!name) return { ok: false, msg: 'filename required' };
      await wsDeleteFile(name);
      return { ok: true, msg: `deleted ${name}`, data: `File "${name}" removed from Agent Workspace.` };
    };

    NEXA_TOOLS.export_file = async function (args) {
      const name = String((args && args.name) || '').trim();
      if (!name) return { ok: false, msg: 'filename required' };
      const f = await wsGetFile(name);
      if (!f) return { ok: false, msg: `File not found: ${name}` };
      try {
        const blob = new Blob([f.content || ''], { type: f.mime || 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return { ok: true, msg: `downloaded ${f.name}`, data: `Triggered browser download for "${f.name}".` };
      } catch (e) {
        return { ok: false, msg: `Download failed: ${(e && e.message) || e}` };
      }
    };

    NEXA_TOOLS.process_data = async function (args) {
      return processDataTool(args);
    };

    NEXA_TOOLS.call_api = async function (args) {
      return callApiTool(args);
    };

    NEXA_TOOLS.complete_task = function (args) {
      if (typeof ensureWorkspaceQueue !== 'function') return { ok: false, msg: 'task queue unavailable' };
      const q = ensureWorkspaceQueue();
      const idx = Number(args && args.index);
      const qText = String((args && args.text) || '').trim().toLowerCase();
      let target = null;
      if (Number.isFinite(idx) && idx >= 1 && idx <= q.length) target = q[idx - 1];
      else if (qText) target = q.find(t => t && String(t.text || '').toLowerCase().includes(qText));
      if (!target) return { ok: false, msg: 'matching task not found in queue' };
      target.status = 'done';
      if (typeof saveState === 'function') saveState();
      return { ok: true, msg: `completed task: ${target.text}`, data: `Marked task "${target.text}" as done.` };
    };

    NEXA_TOOLS.update_task = function (args) {
      if (typeof ensureWorkspaceQueue !== 'function') return { ok: false, msg: 'task queue unavailable' };
      const q = ensureWorkspaceQueue();
      const idx = Number(args && args.index);
      const target = (Number.isFinite(idx) && idx >= 1 && idx <= q.length) ? q[idx - 1] : null;
      if (!target) return { ok: false, msg: 'valid 1-based task index required' };
      if (args.text) target.text = String(args.text).slice(0, 200);
      if (args.status && ['pending', 'running', 'done'].includes(String(args.status))) target.status = String(args.status);
      if (typeof saveState === 'function') saveState();
      return { ok: true, msg: `updated task #${idx}`, data: `Task #${idx} is now [${target.status}] ${target.text}` };
    };
  }

  // ==========================================================================
  // PILLAR 1: THOUGHT -> ACTION -> OBSERVATION ENGINE + MULTI-SLOT FALLBACK
  // ==========================================================================
  let _activeMissionId = null;
  let _pauseRequested = false;
  let _abortRequested = false;

  function parseStrictJson(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    try { return JSON.parse(s); } catch (_) {}
    const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try { return JSON.parse(fenced[1].trim()); } catch (_) {}
    }
    const first = s.indexOf('{');
    const last = s.lastIndexOf('}');
    if (first >= 0 && last > first) {
      try { return JSON.parse(s.slice(first, last + 1)); } catch (_) {}
    }
    return null;
  }

  async function callModelWithFallback(targets, messages, attachments, systemPrompt) {
    const slots = (Array.isArray(targets) && targets.length ? targets : (typeof getConnectedSlots === 'function' ? getConnectedSlots() : []))
      .slice()
      .sort((a, b) => {
        const ca = (typeof isSlotCooledDown === 'function' && isSlotCooledDown(a.id)) ? 1 : 0;
        const cb = (typeof isSlotCooledDown === 'function' && isSlotCooledDown(b.id)) ? 1 : 0;
        if (ca !== cb) return ca - cb;
        if (a.id === 'slot1') return -1;
        if (b.id === 'slot1') return 1;
        return 0;
      });

    if (!slots.length) throw new Error('No connected AI model slots configured.');
    let lastErr = null;

    for (const slot of slots) {
      if (_abortRequested || (typeof generationStopped !== 'undefined' && generationStopped)) {
        throw new Error('Stopped by user');
      }
      try {
        const evolvedHint = (window.ItachiV109Collective && typeof window.ItachiV109Collective.getEvolvedPromptContext === "function") ? window.ItachiV109Collective.getEvolvedPromptContext(4) : "";
        const finalSys = evolvedHint ? (String(systemPrompt || "") + "\n\n" + evolvedHint) : systemPrompt;
        const res = await callSlot(slot, messages, attachments || [], finalSys);
        if (res && res.text && String(res.text).trim()) {
          return { text: String(res.text).trim(), slotName: slot.name || slot.id, slot };
        }
      } catch (err) {
        lastErr = err;
        if (/429|quota|limit|404|overload|rate/i.test(String(err && err.message || ''))) {
          try { if (typeof markSlotCooldown === 'function') markSlotCooldown(slot.id); } catch (_) {}
        }
      }
    }
    throw lastErr || new Error('All connected AI model slots failed.');
  }

  async function ingestAttachmentsToWorkspace(attachments) {
    const imported = [];
    if (!Array.isArray(attachments) || !attachments.length) return imported;
    for (let i = 0; i < attachments.length; i++) {
      const att = attachments[i];
      if (!att) continue;
      const name = sanitizeFilename(att.name || `attachment_${i + 1}.txt`);
      let content = '';
      if (typeof att.text === 'string' && att.text.length) content = att.text;
      else if (typeof att.content === 'string' && att.content.length) content = att.content;
      else if (typeof att.dataUrl === 'string' && att.dataUrl.startsWith('data:text')) {
        try {
          const b64 = att.dataUrl.split(',')[1] || '';
          content = atob(b64);
        } catch (_) {}
      }
      if (content) {
        await wsPutFile(name, content, att.type || 'text/plain', 'upload');
        imported.push(name);
      }
    }
    return imported;
  }

  function buildToolCatalogText() {
    const apis = loadCustomApis();
    const apiNames = apis.length ? ` (Saved custom APIs: ${apis.map(a => a.name).join(', ')})` : '';
    return [
      'search{query} — search the web',
      'fetch_url{url} — read a public https webpage',
      'vault_search{query} — search user saved PDFs/notes',
      'rag_search{query} — search Knowledge Lab docs',
      'run_js{code,input} — run sandboxed JavaScript in an isolated Web Worker (return value or console.log)',
      'run_python{code} — run Python 3 inside browser Pyodide WASM sandbox',
      'list_files{} — list files in persistent Agent Workspace',
      'read_file{name} — read a file from Agent Workspace',
      'write_file{name,content,mime} — create/save a file in Agent Workspace',
      'delete_file{name} — [HIGH RISK: asks user] delete a file from Agent Workspace',
      'export_file{name} — download a workspace file to user device',
      'process_data{file|data,format:"auto|csv|json",operation:"summary|filter|sort|aggregate|head",filterField,filterValue,groupBy,metricField,sortBy,limit} — analyze CSV/JSON data',
      `call_api{apiName|url,path,method:"GET|POST|PUT|PATCH|DELETE",headers,body} — call custom/REST API${apiNames} (POST/PUT/DELETE asks user)`,
      'calculate{expr} — exact math evaluation',
      'get_time{} — current IST date & time',
      'save_memory{text} / recall_memory{query} — long-term user memory',
      'create_task{text} / list_tasks{} / update_task{index,status,text} / complete_task{index|text} — Workspace Task Queue',
      'set_alarm{seconds|time:"HH:MM"} — set alarm',
      'github_issue{repo,number} — inspect GitHub repo issues',
      'browser_action{action:"render|click|type|scroll|screenshot",url,selector,text} — [click/type asks user] remote browser worker',
      'mcp_list{} / mcp_call{name,arguments} — [mcp_call asks user] MCP server tools'
    ].join('\n- ');
  }

  function formatMissionTraceMarkdown(mission) {
    if (!mission) return '';
    const planLines = (mission.plan || []).map((p, i) => {
      const ic = p.status === 'done' ? '✅' : p.status === 'in_progress' ? '🔄' : p.status === 'skipped' ? '⏭️' : '⬜';
      return `${ic} ${i + 1}. ${p.title}`;
    }).join('\n');

    const traceLines = (mission.trace || []).map((t) => {
      const badge = t.ok === false ? '⚠️' : '✅';
      const th = t.thought ? `  - *Thought:* ${t.thought.slice(0, 180)}\n` : '';
      const obs = t.observation ? `  - *Observation:* ${String(t.observation).replace(/\s+/g, ' ').slice(0, 200)}` : '';
      return `- **Step ${t.step}** ${badge} \`${t.tool || t.action}\`\n${th}${obs}`;
    }).join('\n');

    const filesLine = (mission.createdFiles && mission.createdFiles.length)
      ? `\n\n**Workspace Files Created:** ${mission.createdFiles.map(f => `\`${f}\``).join(', ')} *(Open Mission Board → Files to download)*`
      : '';

    return `\n\n<details>\n<summary>🤖 Autonomous Mission Trace (${mission.step}/${mission.maxSteps} steps · ${mission.status})</summary>\n\n` +
      (planLines ? `**Mission Plan:**\n${planLines}\n\n` : '') +
      (traceLines ? `**Thought → Action → Observation:**\n${traceLines}` : '') +
      `\n</details>${filesLine}`;
  }

  async function executeMissionAction(action, decision, mission, ctx) {
    const act = String(action || '').toLowerCase();

    if (act === 'search' && decision.query) {
      if (typeof fetchWebsiteContent !== 'function') return { ok: false, msg: 'Web search helper unavailable' };
      try {
        const w = await fetchWebsiteContent(decision.query, false, null, false);
        if (w && w.url && !mission.visitedSource) mission.visitedSource = w.url;
        if (w && Array.isArray(w.extractedMedia)) {
          w.extractedMedia.forEach(it => {
            if (!mission.extractedMedia.some(x => x.url === it.url)) mission.extractedMedia.push(it);
          });
        }
        return { ok: true, msg: 'web search done', data: String((w && w.content) || 'No content found').slice(0, 2000) };
      } catch (e) {
        return { ok: false, msg: `Search failed: ${(e && e.message) || e}` };
      }
    }

    if (act === 'fetch_url' && decision.url) {
      if (typeof fetchWebsiteContent !== 'function') return { ok: false, msg: 'Web fetch unavailable' };
      try {
        const w = await fetchWebsiteContent(decision.url, false, null, true);
        if (w && w.url) mission.visitedSource = w.url;
        return { ok: true, msg: 'page read', data: String((w && w.content) || 'Could not read page').slice(0, 2200) };
      } catch (e) {
        return { ok: false, msg: `URL fetch failed: ${(e && e.message) || e}` };
      }
    }

    if (act === 'vault_search') {
      if (typeof buildRagContextForQuery !== 'function') return { ok: false, msg: 'Vault search unavailable' };
      try {
        const out = await buildRagContextForQuery(decision.query || mission.goal, []);
        return { ok: true, msg: 'vault checked', data: out || 'No matching saved notes/PDF excerpts found.' };
      } catch (e) {
        return { ok: false, msg: `Vault error: ${(e && e.message) || e}` };
      }
    }

    if (act === 'tool' && decision.tool_name) {
      const tname = String(decision.tool_name || decision.name || '').toLowerCase().replace(/[^a-z_]/g, '');
      const targs = (decision.args && typeof decision.args === 'object') ? decision.args : {};
      if (typeof NEXA_TOOLS === 'undefined' || !NEXA_TOOLS[tname]) {
        return { ok: false, msg: `Unknown tool: ${tname}` };
      }
      const res = await NEXA_TOOLS[tname](targs);
      if (tname === 'write_file' && res && res.ok && targs.name) {
        const fname = sanitizeFilename(targs.name);
        if (!mission.createdFiles.includes(fname)) mission.createdFiles.push(fname);
      }
      return res;
    }

    return { ok: false, msg: `Unsupported action: ${act}` };
  }

  async function runMissionLoop(mission, opts = {}) {
    registerAutonomousTools();
    const cfg = loadCfg();
    const targets = opts.targets || (typeof getConnectedSlots === 'function' ? getConnectedSlots() : []);
    const chat = opts.chat || (typeof getCurrentChat === 'function' ? getCurrentChat() : null);
    const setStage = typeof opts.setTaskStage === 'function' ? opts.setTaskStage : () => {};

    _activeMissionId = mission.id;
    _pauseRequested = false;
    _abortRequested = false;
    mission.status = 'running';
    mission.pendingApproval = null;
    await saveMission(mission);
    renderResumeBanner();

    const importedFiles = await ingestAttachmentsToWorkspace(opts.attachments || []);
    if (importedFiles.length) {
      mission.observations.push({
        tool: 'workspace_ingest',
        result: `User uploaded files saved to Agent Workspace: ${importedFiles.join(', ')}. Use read_file or process_data to inspect them.`
      });
    }
    if (mission.step === 0 && window.ItachiV88 && typeof window.ItachiV88.buildEngineeredContext === 'function') {
      try {
        const packed = await window.ItachiV88.buildEngineeredContext(mission.goal, { maxTokens: 900 });
        if (packed && packed.text) {
          mission.observations.push({ tool: 'context_engineering', result: packed.text });
        }
      } catch (_) {}
    }

    const agentSystem = [
      'You are Itachi, a True Autonomous Agentic AI running a Thought -> Action -> Observation loop.',
      'You plan multi-step missions, execute tools autonomously, inspect observations, recover from errors, and verify results before finishing.',
      'Mirror the user\'s language and tone (Hinglish/Hindi/English). Never invent tool outputs or claim an action succeeded unless an observation confirmed it.',
      'Return STRICT JSON ONLY (no markdown outside JSON).'
    ].join(' ');

    const toolCatalog = buildToolCatalogText();
    let liveStepId = null;

    try {
      while (mission.step < mission.maxSteps) {
        if (_abortRequested || (typeof generationStopped !== 'undefined' && generationStopped)) {
          mission.status = 'aborted';
          await saveMission(mission);
          break;
        }
        if (_pauseRequested) {
          mission.status = 'paused';
          await saveMission(mission);
          break;
        }

        mission.step += 1;
        const stepKey = `auto_step_${mission.step}`;
        setStage(stepKey, `Autonomous Step ${mission.step}/${mission.maxSteps} · Planning`, 'running', 'Agent');
        if (typeof window.itachiLiveStep === 'function') {
          liveStepId = window.itachiLiveStep(`Mission Step ${mission.step}/${mission.maxSteps}: Thinking & planning...`, 'running');
        }

        const planTxt = (mission.plan && mission.plan.length)
          ? mission.plan.map((p, i) => `${i + 1}. [${p.status}] ${p.title}`).join('\n')
          : '(No plan yet — create a 2-6 step plan in "plan" now)';

        const obsTxt = (mission.observations && mission.observations.length)
          ? mission.observations.slice(-10).map((o, i) => `#${i + 1} (${o.tool}): ${String(o.result).slice(0, 900)}`).join('\n\n')
          : 'None yet.';

        const lastObs = mission.observations.length ? String(mission.observations[mission.observations.length - 1].result || '') : '';
        const lastFailed = /(failed|error|rejected|not found|blocked|timed out)/i.test(lastObs);

        const prompt = [
          `Current IST Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
          `MISSION GOAL: "${mission.goal}"`,
          (window.ItachiSwarmEvolution && typeof window.ItachiSwarmEvolution.matchRelevantSkills === 'function'
            ? (() => { const sk = window.ItachiSwarmEvolution.matchRelevantSkills(mission.goal, 2); return sk.length ? '\nLEARNED SKILLS FROM PAST MISSIONS:\n' + sk.map(x => `- ${x.name}: ${(x.steps || []).join(' -> ')}`).join('\n') : ''; })()
            : ''),
          `Step ${mission.step} of ${mission.maxSteps}.`,
          `\nCURRENT PLAN:\n${planTxt}`,
          `\nOBSERVATIONS SO FAR:\n${obsTxt}`,
          lastFailed ? '\nNOTE: Your last step failed or was rejected. Change strategy or use a different safe tool; do NOT repeat the same failed call.' : '',
          `\nAVAILABLE TOOLS (use action="tool", tool_name="<name>", args={...}):\n- ${toolCatalog}`,
          `\nRespond with ONE valid JSON object:`,
          `{`,
          `  "thought": "brief reasoning about what we know and what to do next",`,
          `  "say": "short natural status update in user language",`,
          `  "plan": [{"title":"step 1","status":"done|in_progress|pending"}],`,
          `  "action": "tool | search | fetch_url | vault_search | think | ask_user | final",`,
          `  "tool_name": "name of tool (only if action=tool)",`,
          `  "args": {},`,
          `  "query": "search query (only if action=search or vault_search)",`,
          `  "url": "https://... (only if action=fetch_url)",`,
          `  "reason": "why this action is needed (shown on safety checkpoint if risky)",`,
          `  "question": "question for user (only if action=ask_user)",`,
          `  "answer": "complete final answer in user language (only if action=final)"`,
          `}`,
          `If goal is achieved or this is step ${mission.maxSteps}, return action="final".`
        ].join('\n');

        let modelReply = null;
        try {
          modelReply = await callModelWithFallback(
            targets,
            [{ role: 'user', text: prompt }],
            mission.step === 1 ? (opts.attachments || []) : [],
            agentSystem
          );
          mission.lastModel = modelReply.slotName;
        } catch (err) {
          mission.status = 'paused';
          mission.lastError = String((err && err.message) || err);
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Paused (model error): ${mission.lastError.slice(0, 60)}`, 'error');
          }
          await saveMission(mission);
          break;
        }

        const decision = parseStrictJson(modelReply.text);
        if (!decision || !decision.action) {
          mission.finalAnswer = modelReply.text;
          mission.status = 'completed';
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Mission complete (${modelReply.slotName})`, 'done');
          }
          await saveMission(mission);
          break;
        }

        // Update mission plan if provided
        if (Array.isArray(decision.plan) && decision.plan.length) {
          mission.plan = decision.plan.slice(0, 8).map((p, idx) => ({
            id: idx + 1,
            title: String(typeof p === 'string' ? p : (p.title || `Step ${idx + 1}`)).slice(0, 120),
            status: (p && ['pending', 'in_progress', 'done', 'skipped'].includes(p.status)) ? p.status : 'pending'
          }));
        }

        const act = String(decision.action).toLowerCase();
        const thought = String(decision.thought || '').trim().slice(0, 400);
        const say = String(decision.say || '').trim().slice(0, 100);
        if (say) setStage(stepKey, say, 'running', act);
        if (say && window.ItachiV89Voice) window.ItachiV89Voice.narrateStep(say);

        // Final Verifier Pass
        if (act === 'final' && cfg.enableVerifier && !mission.verified && mission.observations.length >= 1 && mission.step < mission.maxSteps - 1) {
          mission.verified = true;
          setStage(stepKey, 'Verifying mission completeness...', 'running', 'Verifier');
          try {
            const vRes = await callModelWithFallback(
              targets,
              [{
                role: 'user',
                text: `Goal: "${mission.goal}"\nDraft Answer:\n${String(decision.answer || '').slice(0, 2200)}\nObservations:\n${mission.observations.slice(-6).map(o => `${o.tool}: ${String(o.result).slice(0, 260)}`).join('\n')}\n\nIs the goal completely and accurately satisfied using real observations? Return ONLY JSON: {"ok":true} or {"ok":false,"missing":"specific gap"}`
              }],
              [],
              'You are a strict autonomous mission verifier. Return strict JSON only.'
            );
            const vj = parseStrictJson(vRes.text);
            if (vj && vj.ok === false && vj.missing) {
              mission.observations.push({ tool: 'verifier', result: `Gap found before finishing: ${String(vj.missing).slice(0, 300)}. Address this gap now.` });
              mission.trace.push({ step: mission.step, thought, action: 'verifier', tool: 'verifier', ok: false, observation: vj.missing, ts: Date.now() });
              if (liveStepId && typeof window.itachiCompleteStep === 'function') {
                window.itachiCompleteStep(liveStepId, `Verifier found a gap — self-correcting...`, 'done');
              }
              await saveMission(mission);
              continue;
            }
          } catch (_) {}
        }

        if (act === 'final') {
          mission.finalAnswer = String(decision.answer || modelReply.text || '').trim();
          mission.plan = (mission.plan || []).map(p => ({ ...p, status: p.status === 'skipped' ? 'skipped' : 'done' }));
          mission.status = 'completed';
          try { if (window.ItachiSwarmEvolution) window.ItachiSwarmEvolution.learnFromMission(mission); } catch (_) {}
          mission.trace.push({ step: mission.step, thought, action: 'final', tool: 'final', ok: true, observation: 'Final answer synthesized', ts: Date.now() });
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Mission complete (${mission.step} steps)`, 'done');
          }
          await saveMission(mission);
          break;
        }

        if (act === 'ask_user') {
          mission.finalAnswer = String(decision.question || decision.answer || 'Please clarify how you would like to proceed.').trim();
          mission.status = 'paused';
          mission.trace.push({ step: mission.step, thought, action: 'ask_user', tool: 'ask_user', ok: true, observation: mission.finalAnswer, ts: Date.now() });
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Waiting for user clarification`, 'done');
          }
          await saveMission(mission);
          break;
        }

        if (act === 'think') {
          mission.observations.push({ tool: 'think', result: thought || 'Re-planned approach.' });
          mission.trace.push({ step: mission.step, thought, action: 'think', tool: 'think', ok: true, observation: 'Re-planned', ts: Date.now() });
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, say || 'Re-planned next steps', 'done');
          }
          await saveMission(mission);
          continue;
        }

        // Deduplication check
        const effectiveTool = act === 'tool' ? String(decision.tool_name || decision.name || '').toLowerCase() : act;
        const effectiveArgs = act === 'tool' ? (decision.args || {}) : { query: decision.query, url: decision.url };
        const sig = `${effectiveTool}:${JSON.stringify(effectiveArgs)}`;
        if (mission.seenActions.includes(sig)) {
          mission.observations.push({ tool: effectiveTool, result: 'Already tried with identical arguments; choose a different step.' });
          mission.trace.push({ step: mission.step, thought, action: act, tool: effectiveTool, args: effectiveArgs, ok: false, observation: 'Skipped duplicate', ts: Date.now() });
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Skipped duplicate ${effectiveTool}`, 'done');
          }
          await saveMission(mission);
          continue;
        }
        mission.seenActions.push(sig);

        // PILLAR 4: Safety Checkpoint Gate
        const risk = classifyToolRisk(effectiveTool, effectiveArgs);
        if (needsApproval(risk, cfg)) {
          mission.status = 'waiting_approval';
          mission.pendingApproval = {
            step: mission.step,
            tool: effectiveTool,
            args: effectiveArgs,
            risk,
            reason: String(decision.reason || thought || risk.reason)
          };
          await saveMission(mission);
          setStage(stepKey, `Safety Checkpoint: Approve ${effectiveTool}?`, 'running', 'Confirm');
          if (liveStepId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(liveStepId, `Waiting for your approval on ${effectiveTool}...`, 'running');
          }

          if (window.ItachiV89Voice) window.ItachiV89Voice.narrateCheckpoint(mission.pendingApproval, resolveApproval);
          const userChoice = await requestUserApproval(mission, mission.pendingApproval);
          mission.pendingApproval = null;

          if (userChoice === 'abort') {
            mission.status = 'aborted';
            mission.finalAnswer = `Mission aborted at Safety Checkpoint before running \`${effectiveTool}\`.`;
            await saveMission(mission);
            break;
          }
          if (userChoice === 'reject') {
            mission.status = 'running';
            mission.observations.push({
              tool: effectiveTool,
              result: `USER REJECTED THIS ACTION at Safety Checkpoint (${risk.reason}). Do NOT retry it; pick a safe alternative or explain what cannot be done.`
            });
            mission.trace.push({ step: mission.step, thought, action: act, tool: effectiveTool, args: effectiveArgs, ok: false, observation: 'Rejected by user at safety checkpoint', ts: Date.now() });
            await saveMission(mission);
            continue;
          }
          mission.status = 'running';
          await saveMission(mission);
        }

        // Execute Tool / Action
        setStage(stepKey, say || `Running ${effectiveTool}...`, 'running', effectiveTool);
        const execRes = await executeMissionAction(act, { ...decision, tool_name: effectiveTool }, mission, opts);
        const obsStr = `${execRes.ok ? 'OK' : 'FAILED'}: ${execRes.msg || ''}${execRes.data ? '\n' + String(execRes.data).slice(0, 2000) : ''}`.trim();

        mission.observations.push({ tool: effectiveTool, result: obsStr });
        mission.trace.push({
          step: mission.step,
          thought,
          action: act,
          tool: effectiveTool,
          args: effectiveArgs,
          ok: !!execRes.ok,
          observation: obsStr.slice(0, 400),
          ts: Date.now()
        });

        if (liveStepId && typeof window.itachiCompleteStep === 'function') {
          window.itachiCompleteStep(liveStepId, `${effectiveTool}: ${execRes.msg || (execRes.ok ? 'done' : 'failed')}`, execRes.ok ? 'done' : 'error');
        }
        await saveMission(mission);
      }

      // If max steps reached without explicit final, synthesize cleanly
      if (mission.status === 'running' && !mission.finalAnswer) {
        try {
          const synth = await callModelWithFallback(
            targets,
            [{
              role: 'user',
              text: `Goal: "${mission.goal}"\nObservations:\n${mission.observations.map(o => `${o.tool}: ${o.result}`).join('\n\n')}\nWrite a clear, natural final answer in the user's language summarizing what was completed and any remaining items.`
            }],
            [],
            'Reply in natural plain text/markdown (not JSON).'
          );
          mission.finalAnswer = synth.text;
          mission.status = 'completed';
        } catch {
          mission.finalAnswer = 'Mission paused after reaching step limit. Open Mission Board to inspect observations or resume.';
          mission.status = 'paused';
        }
        await saveMission(mission);
      }
    } finally {
      _activeMissionId = null;
      let _evRes = null;
      try { if (window.ItachiV87 && mission.step > 0) _evRes = window.ItachiV87.evaluateMissionTrajectory(mission); } catch (_) {}
      try {
        if (window.ItachiV109Collective) {
          const _ok = mission.status === 'completed';
          window.ItachiV109Collective.recordStrategyOutcome('autonomous_mission', _ok);
          if (!_ok || (_evRes && _evRes.overall < 70)) {
            window.ItachiV109Collective.distillLesson({ goal: mission.goal, issue: mission.status + (_evRes ? ' (eval ' + _evRes.overall + ')' : ''), fix: 'Break complex goals into smaller verified steps before finalizing.' });
          }
        }
      } catch (_) {}
      try { if (window.ItachiV88 && mission.status === 'completed') window.ItachiV88.addTieredMemory({ tier: 'episodic', text: `Completed: ${String(mission.goal || '').slice(0, 120)} (${mission.step} steps)`, source: 'self_eval' }); } catch (_) {}
      renderResumeBanner();
      if (typeof document !== 'undefined' && document.getElementById('itachiMissionModal')?.style.display === 'flex') {
        renderMissionBoardContent();
      }
    }

    // Post result to chat if chat context was provided
    if (chat && Array.isArray(chat.messages) && !opts.silent) {
      const statusPrefix = mission.status === 'paused'
        ? `⏸️ **Mission Paused (Step ${mission.step}/${mission.maxSteps})** — *Saved automatically; tap Resume anytime.*\n\n`
        : mission.status === 'aborted'
          ? `⏹️ **Mission Aborted**\n\n`
          : '';
      const bodyText = statusPrefix + (mission.finalAnswer || 'Mission finished.') + formatMissionTraceMarkdown(mission);
      const artifact = typeof extractHtmlArtifact === 'function' ? extractHtmlArtifact(mission.finalAnswer || '') : null;

      chat.messages.push({
        role: 'ai',
        text: bodyText,
        htmlArtifact: artifact,
        visitedSource: mission.visitedSource || null,
        extractedMedia: (mission.extractedMedia || []).slice(0, 15),
        routeLabel: `Autonomous V114 · ${mission.step}/${mission.maxSteps} steps · ${mission.status}`,
        modelName: `Itachi Autonomous (${mission.lastModel || 'Agent'})`,
        missionId: mission.id,
        status: 'live'
      });
      if (typeof saveState === 'function') saveState();
      if (typeof renderCurrentChat === 'function') renderCurrentChat();
      if (typeof renderRecents === 'function') renderRecents();
      if (window.ItachiV89Voice && mission.finalAnswer) window.ItachiV89Voice.speakShort(mission.finalAnswer);
    }

    return mission;
  }

  async function startNewMission(goalText, opts = {}) {
    const cfg = loadCfg();
    const maxSteps = Math.max(4, Math.min(30, Number(opts.maxSteps || (typeof state !== 'undefined' && state.agentMaxSteps) || cfg.maxSteps || 16)));
    const mission = {
      id: 'msn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      chatId: (opts.chat && opts.chat.id) || (typeof state !== 'undefined' ? state.currentChatId : null),
      goal: String(goalText || '').trim(),
      status: 'running',
      step: 0,
      maxSteps,
      plan: [],
      observations: [],
      trace: [],
      seenActions: [],
      createdFiles: [],
      extractedMedia: [],
      visitedSource: null,
      verified: false,
      pendingApproval: null,
      finalAnswer: '',
      lastModel: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await saveMission(mission);
    return runMissionLoop(mission, opts);
  }

  async function resumeMissionById(missionId, opts = {}) {
    const mission = await getMission(missionId);
    if (!mission) {
      toast('Mission not found');
      return null;
    }
    if (mission.status === 'completed') {
      toast('This mission is already completed');
      return mission;
    }
    if (mission.step >= mission.maxSteps) {
      mission.maxSteps += 8;
    }
    return runMissionLoop(mission, opts);
  }

  function pauseActiveMission() {
    if (!_activeMissionId) return false;
    _pauseRequested = true;
    toast('Pausing mission after current step (state will be saved)...');
    return true;
  }

  function abortActiveMission() {
    if (!_activeMissionId) return false;
    _abortRequested = true;
    resolveApproval('abort');
    toast('Aborting mission...');
    return true;
  }

  // ==========================================================================
  // UI: SAFETY CHECKPOINT MODAL + RESUME BANNER + MISSION BOARD MODAL
  // ==========================================================================
  function ensureUiInjected() {
    if (typeof document === 'undefined' || !document.body) return;

    // 1. Safety Checkpoint Approval Modal
    if (!document.getElementById('itachiSafetyModal')) {
      const m = document.createElement('div');
      m.id = 'itachiSafetyModal';
      m.className = 'ia-modal-backdrop';
      m.style.display = 'none';
      m.innerHTML = `
        <div class="ia-modal-card ia-safety-card">
          <div class="ia-modal-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="ia-risk-pill" id="iaSafetyRiskBadge">HIGH RISK</span>
              <strong>Safety Checkpoint</strong>
            </div>
            <button type="button" class="ia-icon-x" id="iaSafetyCloseBtn" title="Abort">✕</button>
          </div>
          <div class="ia-modal-body">
            <div class="ia-safety-meta" id="iaSafetySummary"></div>
            <div class="ia-safety-label">Arguments / Payload:</div>
            <pre class="ia-code-box" id="iaSafetyArgs"></pre>
            <div class="ia-safety-reason" id="iaSafetyReason"></div>
          </div>
          <div class="ia-modal-foot">
            <button type="button" class="ia-btn ia-btn-approve" id="iaApproveBtn">✅ Approve & Continue</button>
            <button type="button" class="ia-btn ia-btn-reject" id="iaRejectBtn">🚫 Reject (Try Safe Way)</button>
            <button type="button" class="ia-btn ia-btn-abort" id="iaAbortBtn">⏹ Abort</button>
          </div>
        </div>
      `;
      document.body.appendChild(m);
      document.getElementById('iaApproveBtn')?.addEventListener('click', () => resolveApproval('approve'));
      document.getElementById('iaRejectBtn')?.addEventListener('click', () => resolveApproval('reject'));
      document.getElementById('iaAbortBtn')?.addEventListener('click', () => resolveApproval('abort'));
      document.getElementById('iaSafetyCloseBtn')?.addEventListener('click', () => resolveApproval('reject'));
    }

    // 2. Autonomous Mission Board Modal
    if (!document.getElementById('itachiMissionModal')) {
      const mb = document.createElement('div');
      mb.id = 'itachiMissionModal';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>🤖 Autonomous Mission Hub (V114)</strong>
              <div style="font-size:11px;opacity:0.7;">Thought → Action → Observation · Persistent · Sandboxed · Safety Gate</div>
            </div>
            <button type="button" class="ia-icon-x" id="iaBoardCloseBtn">✕</button>
          </div>
          <div class="ia-tabs" id="iaBoardTabs">
            <button type="button" class="ia-tab active" data-tab="missions">Missions</button>
            <button type="button" class="ia-tab" data-tab="files">Workspace Files</button>
            <button type="button" class="ia-tab" data-tab="apis">Custom APIs & Safety</button>
          </div>
          <div class="ia-modal-body" id="iaBoardBody"></div>
        </div>
      `;
      document.body.appendChild(mb);
      document.getElementById('iaBoardCloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelectorAll('.ia-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          mb.querySelectorAll('.ia-tab').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          renderMissionBoardContent(btn.dataset.tab);
        });
      });
    }

    // 3. Resume Banner above composer dock
    if (!document.getElementById('itachiResumeBanner')) {
      const dock = document.querySelector('.composer-dock') || document.querySelector('#chatInput')?.parentElement;
      if (dock && dock.parentNode) {
        const bar = document.createElement('div');
        bar.id = 'itachiResumeBanner';
        bar.className = 'ia-resume-banner';
        bar.style.display = 'none';
        dock.parentNode.insertBefore(bar, dock);
      }
    }
  }

  function showApprovalModal(mission, info) {
    ensureUiInjected();
    const m = document.getElementById('itachiSafetyModal');
    if (!m) return;
    const badge = document.getElementById('iaSafetyRiskBadge');
    const sum = document.getElementById('iaSafetySummary');
    const argsEl = document.getElementById('iaSafetyArgs');
    const rsn = document.getElementById('iaSafetyReason');
    if (badge) {
      badge.textContent = info.risk && info.risk.level === 'high' ? 'HIGH RISK' : 'CONFIRMATION';
      badge.style.background = info.risk && info.risk.level === 'high' ? '#dc2626' : '#d97706';
    }
    if (sum) sum.innerHTML = `<strong>Tool:</strong> <code>${esc(info.tool)}</code> &nbsp;·&nbsp; <strong>Step ${info.step}</strong>`;
    if (argsEl) argsEl.textContent = JSON.stringify(info.args || {}, null, 2);
    if (rsn) rsn.textContent = `Reason: ${info.reason || (info.risk && info.risk.reason) || 'Safety checkpoint triggered.'}`;
    m.style.display = 'flex';
  }

  function hideApprovalModal() {
    if (typeof document === 'undefined') return;
    const m = document.getElementById('itachiSafetyModal');
    if (m) m.style.display = 'none';
  }

  async function renderResumeBanner() {
    if (typeof document === 'undefined') return;
    ensureUiInjected();
    const bar = document.getElementById('itachiResumeBanner');
    if (!bar) return;
    if (_activeMissionId) {
      bar.style.display = 'flex';
      bar.innerHTML = `
        <div class="ia-resume-text">🔄 <strong>Autonomous Mission running...</strong></div>
        <div class="ia-resume-actions">
          <button type="button" class="ia-mini-btn" id="iaBannerPauseBtn">⏸ Pause</button>
          <button type="button" class="ia-mini-btn ia-mini-danger" id="iaBannerAbortBtn">⏹ Stop</button>
        </div>
      `;
      document.getElementById('iaBannerPauseBtn')?.addEventListener('click', pauseActiveMission);
      document.getElementById('iaBannerAbortBtn')?.addEventListener('click', abortActiveMission);
      return;
    }
    let all = []; try { all = await listMissions(); } catch (_) { all = []; }
    const resumable = all.find(m => m && (m.status === 'paused' || m.status === 'waiting_approval' || m.status === 'running'));
    if (!resumable) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    bar.innerHTML = `
      <div class="ia-resume-text">⏸️ <strong>Paused Mission (Step ${resumable.step || 0}/${resumable.maxSteps || 16}):</strong> ${esc(String(resumable.goal || '').slice(0, 64))}</div>
      <div class="ia-resume-actions">
        <button type="button" class="ia-mini-btn ia-mini-primary" id="iaBannerResumeBtn">▶ Resume</button>
        <button type="button" class="ia-mini-btn" id="iaBannerHubBtn">Hub</button>
      </div>
    `;
    document.getElementById('iaBannerResumeBtn')?.addEventListener('click', () => {
      resumeMissionById(resumable.id, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null });
    });
    document.getElementById('iaBannerHubBtn')?.addEventListener('click', () => openMissionBoard('missions'));
  }

  let _activeBoardTab = 'missions';

  async function renderMissionBoardContent(tabName) {
    if (tabName) _activeBoardTab = tabName;
    const body = document.getElementById('iaBoardBody');
    if (!body) return;

    if (_activeBoardTab === 'missions') {
      const missions = await listMissions();
      const rowsHtml = missions.length ? missions.slice(0, 15).map(m => {
        const canResume = m.status !== 'completed' && m.status !== 'aborted';
        const planHtml = (m.plan || []).map(p => `<div class="ia-plan-item">${p.status === 'done' ? '✅' : p.status === 'in_progress' ? '🔄' : '⬜'} ${esc(p.title)}</div>`).join('');
        return `
          <div class="ia-mission-item">
            <div class="ia-mission-top">
              <div class="ia-mission-goal">${esc(m.goal)}</div>
              <span class="ia-status-pill ia-st-${esc(m.status)}">${esc(m.status)} · ${m.step || 0}/${m.maxSteps || 16}</span>
            </div>
            ${planHtml ? `<div class="ia-plan-list">${planHtml}</div>` : ''}
            <div class="ia-mission-btns">
              ${canResume ? `<button type="button" class="ia-mini-btn ia-mini-primary" data-resume="${esc(m.id)}">▶ Resume</button>` : ''}
              <button type="button" class="ia-mini-btn" data-exp-mission="${esc(m.id)}">⬇ Report</button>
              <button type="button" class="ia-mini-btn ia-mini-danger" data-del-mission="${esc(m.id)}">🗑 Delete</button>
            </div>
          </div>
        `;
      }).join('') : '<div class="ia-empty">Abhi koi saved mission nahi hai. Neeche goal likhkar launch karo!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <textarea id="iaNewGoalInput" rows="2" placeholder="Autonomous goal likho (e.g., CSV analyze karke report workspace mein save karo)..."></textarea>
          <button type="button" class="ia-btn ia-btn-approve" id="iaLaunchGoalBtn">🚀 Launch Autonomous Mission</button>
        </div>
        <div class="ia-section-title">Saved Missions (${missions.length})</div>
        ${rowsHtml}
      `;

      document.getElementById('iaLaunchGoalBtn')?.addEventListener('click', () => {
        const g = (document.getElementById('iaNewGoalInput')?.value || '').trim();
        if (!g) return toast('Pehle mission goal likho');
        document.getElementById('itachiMissionModal').style.display = 'none';
        startNewMission(g, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null });
      });

      body.querySelectorAll('[data-resume]').forEach(b => {
        b.addEventListener('click', () => {
          document.getElementById('itachiMissionModal').style.display = 'none';
          resumeMissionById(b.dataset.resume, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null });
        });
      });
      body.querySelectorAll('[data-exp-mission]').forEach(b => {
        b.addEventListener('click', async () => {
          const rec = await getMission(b.dataset.expMission);
          if (rec && window.ItachiSwarmEvolution) {
            const md = window.ItachiSwarmEvolution.buildMissionReportMarkdown(rec);
            const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `mission-${rec.id}.md`;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
          }
        });
      });
      body.querySelectorAll('[data-del-mission]').forEach(b => {
        b.addEventListener('click', async () => {
          await deleteMission(b.dataset.delMission);
          renderMissionBoardContent('missions');
          renderResumeBanner();
        });
      });
      return;
    }

    if (_activeBoardTab === 'files') {
      const files = await wsListFiles();
      const listHtml = files.length ? files.map(f => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(f.name)}</strong> <span style="font-size:11px;opacity:0.7;">(${f.size} B · ${esc(f.source)})</span></div>
            <div class="ia-mission-btns">
              <button type="button" class="ia-mini-btn ia-mini-primary" data-dl-file="${esc(f.name)}">⬇ Download</button>
              <button type="button" class="ia-mini-btn ia-mini-danger" data-del-file="${esc(f.name)}">✕</button>
            </div>
          </div>
          <pre class="ia-code-box" style="max-height:90px;">${esc(String(f.content || '').slice(0, 400))}</pre>
        </div>
      `).join('') : '<div class="ia-empty">Agent Workspace abhi khali hai. Agent jab write_file karega ya aap file upload karoge toh yahan dikhegi.</div>';

      body.innerHTML = `
        <div class="ia-launch-box" style="flex-direction:row;align-items:center;justify-content:space-between;">
          <input type="file" id="iaWsUploadInput" style="font-size:12px;" />
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaWsUploadBtn">Upload to Workspace</button>
        </div>
        ${listHtml}
      `;

      document.getElementById('iaWsUploadBtn')?.addEventListener('click', async () => {
        const inp = document.getElementById('iaWsUploadInput');
        const file = inp && inp.files && inp.files[0];
        if (!file) return toast('File choose karo');
        const txt = await file.text();
        await wsPutFile(file.name, txt, file.type || 'text/plain', 'upload');
        toast(`Saved ${file.name} to Agent Workspace`);
        renderMissionBoardContent('files');
      });

      body.querySelectorAll('[data-dl-file]').forEach(b => {
        b.addEventListener('click', () => NEXA_TOOLS.export_file({ name: b.dataset.dlFile }));
      });
      body.querySelectorAll('[data-del-file]').forEach(b => {
        b.addEventListener('click', async () => {
          await wsDeleteFile(b.dataset.delFile);
          renderMissionBoardContent('files');
        });
      });
      return;
    }

    if (_activeBoardTab === 'apis') {
      const cfg = loadCfg();
      const apis = loadCustomApis();
      const apiRows = apis.length ? apis.map((a, idx) => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(a.name)}</strong><div style="font-size:11px;opacity:0.75;">${esc(a.url)}</div></div>
            <button type="button" class="ia-mini-btn ia-mini-danger" data-del-api="${idx}">Remove</button>
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Koi Custom API save nahi hai. Apna webhook / REST API neeche add karo.</div>';

      body.innerHTML = `
        <div class="ia-section-title">Safety & Autonomy Settings</div>
        <label class="ia-toggle-row">
          <span><strong>Strict Safety Mode</strong> (file write, memory, alarm par bhi approval maange)</span>
          <input type="checkbox" id="iaStrictToggle" ${cfg.strictSafety ? 'checked' : ''} />
        </label>
        <label class="ia-toggle-row">
          <span><strong>Idle Autopilot Auto-Execute</strong> (idle hone par pending task khud run kare)</span>
          <input type="checkbox" id="iaIdleAutoExecToggle" ${cfg.autoExecuteIdle ? 'checked' : ''} />
        </label>
        <label class="ia-toggle-row">
          <span><strong>Self-Verifier Pass</strong> (final answer se pehle accuracy check kare)</span>
          <input type="checkbox" id="iaVerifierToggle" ${cfg.enableVerifier ? 'checked' : ''} />
        </label>
        <div class="ia-section-title" style="margin-top:14px;">Custom APIs & Webhooks (call_api tool)</div>
        <div class="ia-launch-box">
          <input type="text" id="iaApiName" placeholder="API Name (e.g. my_webhook)" />
          <input type="url" id="iaApiUrl" placeholder="HTTPS Base URL (e.g. https://api.example.com/v1)" />
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaApiAuthHdr" placeholder="Header (e.g. Authorization)" style="flex:1;" />
            <input type="password" id="iaApiAuthVal" placeholder="Value / Bearer token" style="flex:1;" />
          </div>
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaAddApiBtn">+ Save Custom API</button>
        </div>
        ${apiRows}
      `;

      const saveToggles = () => {
        saveCfg({
          strictSafety: !!document.getElementById('iaStrictToggle')?.checked,
          autoExecuteIdle: !!document.getElementById('iaIdleAutoExecToggle')?.checked,
          enableVerifier: !!document.getElementById('iaVerifierToggle')?.checked
        });
        toast('Autonomous settings saved');
      };
      document.getElementById('iaStrictToggle')?.addEventListener('change', saveToggles);
      document.getElementById('iaIdleAutoExecToggle')?.addEventListener('change', saveToggles);
      document.getElementById('iaVerifierToggle')?.addEventListener('change', saveToggles);

      document.getElementById('iaAddApiBtn')?.addEventListener('click', () => {
        const name = (document.getElementById('iaApiName')?.value || '').trim();
        const url = (document.getElementById('iaApiUrl')?.value || '').trim();
        const authHeader = (document.getElementById('iaApiAuthHdr')?.value || '').trim();
        const authValue = (document.getElementById('iaApiAuthVal')?.value || '').trim();
        if (!name || !/^https:\/\//i.test(url)) return toast('Valid API name aur https:// URL chahiye');
        const list = loadCustomApis().filter(a => a.name.toLowerCase() !== name.toLowerCase());
        list.push({ name, url, authHeader, authValue });
        saveCustomApis(list);
        toast(`Saved Custom API: ${name}`);
        renderMissionBoardContent('apis');
      });

      body.querySelectorAll('[data-del-api]').forEach(b => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.delApi);
          const list = loadCustomApis();
          list.splice(i, 1);
          saveCustomApis(list);
          renderMissionBoardContent('apis');
        });
      });
    }
  }

  function openMissionBoard(tab = 'missions') {
    ensureUiInjected();
    const mb = document.getElementById('itachiMissionModal');
    if (!mb) return;
    mb.style.display = 'flex';
    mb.querySelectorAll('.ia-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    renderMissionBoardContent(tab);
  }

  // Expose Public API
  window.ItachiAutonomousAgent = {
    version: 'V114',
    startNewMission,
    resumeMissionById,
    pauseActiveMission,
    abortActiveMission,
    openMissionBoard,
    listMissions,
    getMission,
    deleteMission,
    classifyToolRisk,
    needsApproval,
    buildSandboxIframeSrcdoc,
    precheckSandboxCode,
    runSandboxedJs,
    runSandboxedPython,
    processDataTool,
    callApiTool,
    wsPutFile,
    wsGetFile,
    wsListFiles,
    wsDeleteFile,
    loadCfg,
    saveCfg,
    loadCustomApis,
    saveCustomApis,
    registerAutonomousTools
  };

  // Boot on load
  registerAutonomousTools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerAutonomousTools();
      ensureUiInjected();
      renderResumeBanner();
      const themeBtn = document.getElementById('iaHeaderThemeBtn');
    if (themeBtn && !themeBtn._iaThemeWired) {
      themeBtn._iaThemeWired = true;
      themeBtn.addEventListener('click', () => {
        const order = ['premium', 'dark', 'light', 'glass'];
        const cur = (typeof state !== 'undefined' && state.themeMode) || document.documentElement.getAttribute('data-ia-theme') || 'premium';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        if (typeof state !== 'undefined') { state.themeMode = next; if (typeof saveState === 'function') saveState(); }
        if (typeof applyThemeMode === 'function') applyThemeMode(next);
      });
    }
      document.getElementById('openMissionBoardBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openMissionBoard('missions');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

/* ============================================================================
 * ITACHI AI STUDIO V114 — CODING CLI AGENT, VERIFIABILITY-FIRST CI GATE,
 *                        & VISUAL/DOM HTML INSPECTOR
 *   1. Virtual CLI & Surgical Patch Tool (`cli_exec`, `patch_workspace_file`)
 *   2. Verifiability-First Pass/Fail Assertion Gate (`run_verify_gate`)
 *   3. Headless HTML/UI Visual & Structural Inspector (`inspect_html_app`)
 * ============================================================================ */
(function () {
  'use strict';

  const VERIFY_CASES_KEY = 'itachi_v90_verify_cases_v1';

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
  // 1. VIRTUAL CLI & SURGICAL CODE PATCHING (over Agent Workspace)
  // ==========================================================================
  async function cliExec(cmdLine) {
    const raw = String(cmdLine || '').trim();
    if (!raw) return { ok: false, msg: 'Empty command' };
    const parts = raw.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map(s => s.replace(/^['"]|['"]$/g, ''));
    const AG = window.ItachiAutonomousAgent;
    if (!AG) return { ok: false, msg: 'Agent Workspace unavailable' };

    if (cmd === 'ls') {
      const files = await AG.wsListFiles();
      return {
        ok: true,
        msg: `${files.length} file(s)`,
        data: files.length ? files.map(f => `${String(f.size).padStart(7)}  ${f.name}`).join('\n') : '(empty workspace)'
      };
    }

    if (cmd === 'cat' && args[0]) {
      const f = await AG.wsGetFile(args[0]);
      if (!f) return { ok: false, msg: `cat: ${args[0]}: No such file` };
      return { ok: true, msg: `cat ${f.name}`, data: String(f.content || '').slice(0, 3500) };
    }

    if (cmd === 'wc' && args[0]) {
      const f = await AG.wsGetFile(args[0]);
      if (!f) return { ok: false, msg: `wc: ${args[0]}: No such file` };
      const txt = String(f.content || '');
      const lines = txt ? txt.split('\n').length : 0;
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      return { ok: true, msg: `wc ${f.name}`, data: `${lines} lines, ${words} words, ${txt.length} chars` };
    }

    if (cmd === 'grep' && args[0] && args[1]) {
      const pat = args[0];
      const f = await AG.wsGetFile(args[1]);
      if (!f) return { ok: false, msg: `grep: ${args[1]}: No such file` };
      const rx = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const hits = String(f.content || '').split('\n')
        .map((l, idx) => ({ ln: idx + 1, l }))
        .filter(x => rx.test(x.l))
        .slice(0, 30)
        .map(x => `L${x.ln}: ${x.l}`);
      return { ok: true, msg: `${hits.length} match(es)`, data: hits.join('\n') || '(no matches)' };
    }

    if ((cmd === 'node' || cmd === 'js') && args[0]) {
      const f = await AG.wsGetFile(args[0]);
      if (!f) return { ok: false, msg: `${cmd}: ${args[0]}: No such file` };
      return AG.runSandboxedJs(f.content, null, 5000);
    }

    if ((cmd === 'py' || cmd === 'python') && args[0]) {
      const f = await AG.wsGetFile(args[0]);
      if (!f) return { ok: false, msg: `${cmd}: ${args[0]}: No such file` };
      return AG.runSandboxedPython(f.content);
    }

    return { ok: false, msg: `Unsupported CLI command "${cmd}". Supported: ls, cat <f>, wc <f>, grep <pat> <f>, node <f.js>, py <f.py>` };
  }

  async function patchWorkspaceFile(name, findStr, replaceStr) {
    const AG = window.ItachiAutonomousAgent;
    if (!AG) return { ok: false, msg: 'Agent Workspace unavailable' };
    const f = await AG.wsGetFile(name);
    if (!f) return { ok: false, msg: `File not found: ${name}` };
    const find = String(findStr || '');
    if (!find) return { ok: false, msg: '"find" string cannot be empty' };
    const content = String(f.content || '');
    if (!content.includes(find)) {
      return { ok: false, msg: `Patch target not found in ${f.name}` };
    }
    const updated = content.replace(find, String(replaceStr == null ? '' : replaceStr));
    await AG.wsPutFile(f.name, updated, f.mime, 'patch_cli');
    return { ok: true, msg: `Patched ${f.name} (${updated.length} bytes)`, data: `Updated "${f.name}" successfully.` };
  }

  // ==========================================================================
  // 2. VERIFIABILITY-FIRST PASS/FAIL ASSERTION GATE
  // ==========================================================================
  function loadVerifyCases() {
    try {
      const arr = safeParse(localStorage.getItem(VERIFY_CASES_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveVerifyCases(list) {
    const clean = Array.isArray(list) ? list.slice(0, 40) : [];
    try { localStorage.setItem(VERIFY_CASES_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  async function runVerificationAssertion({ targetFile, targetText, checks = [] }) {
    let text = String(targetText || '');
    if (!text && targetFile && window.ItachiAutonomousAgent) {
      const f = await window.ItachiAutonomousAgent.wsGetFile(targetFile);
      if (!f) return { ok: false, passed: 0, total: checks.length, results: [{ check: 'file_exists', pass: false, detail: `Missing ${targetFile}` }] };
      text = String(f.content || '');
    }

    const results = [];
    for (const c of (Array.isArray(checks) ? checks : [])) {
      const type = String(c.type || 'contains').toLowerCase();
      const val = String(c.value || '');
      let pass = false;
      let detail = '';

      if (type === 'contains') {
        pass = text.includes(val);
        detail = pass ? `Found "${val}"` : `Missing "${val}"`;
      } else if (type === 'not_contains') {
        pass = !text.includes(val);
        detail = pass ? `Absent "${val}"` : `Unexpected "${val}" found`;
      } else if (type === 'json_valid') {
        try { JSON.parse(text); pass = true; detail = 'Valid JSON'; }
        catch (e) { pass = false; detail = `Invalid JSON: ${e.message}`; }
      } else if (type === 'min_length') {
        const minL = Number(val) || 1;
        pass = text.length >= minL;
        detail = `Length ${text.length} >= ${minL}`;
      } else if (type === 'regex') {
        try {
          const rx = new RegExp(val, 'i');
          pass = rx.test(text);
          detail = pass ? `Matched /${val}/i` : `Did not match /${val}/i`;
        } catch (e) { pass = false; detail = `Bad regex: ${e.message}`; }
      }
      results.push({ type, value: val, pass, detail });
    }

    const passed = results.filter(r => r.pass).length;
    const allPass = results.length > 0 && passed === results.length;
    return {
      ok: allPass,
      passed,
      total: results.length,
      msg: `Verify Gate: ${passed}/${results.length} passed`,
      results,
      data: results.map(r => `${r.pass ? 'PASS' : 'FAIL'} [${r.type}] ${r.detail}`).join('\n')
    };
  }

  // ==========================================================================
  // 3. HEADLESS HTML / UI STRUCTURAL & VISUAL INSPECTOR
  // ==========================================================================
  async function inspectHtmlApp(fileOrHtml) {
    let html = String(fileOrHtml || '');
    if (!html.includes('<') && window.ItachiAutonomousAgent) {
      const f = await window.ItachiAutonomousAgent.wsGetFile(html);
      if (!f) return { ok: false, msg: `HTML file not found: ${html}` };
      html = String(f.content || '');
    }
    if (!html.trim()) return { ok: false, msg: 'Empty HTML input' };

    const issues = [];
    const passes = [];

    if (/<!doctype\s+html>/i.test(html)) passes.push('Has DOCTYPE');
    else issues.push('Missing <!doctype html>');

    if (/<meta[^>]+name=["']viewport["']/i.test(html)) passes.push('Mobile viewport meta present');
    else issues.push('Missing <meta name="viewport"> for mobile responsiveness');

    if (/<title>[^<]+<\/title>/i.test(html)) passes.push('Document <title> present');
    else issues.push('Missing <title>');

    if (/prefers-color-scheme|data-theme|light-theme|--bg/i.test(html)) passes.push('Theme-aware CSS detected');
    else issues.push('No dark/light theme variables detected');

    // Check script tags for balanced braces heuristic
    const scriptMatches = Array.from(html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi));
    scriptMatches.forEach((m, idx) => {
      const code = m[1] || '';
      const opens = (code.match(/\{/g) || []).length;
      const closes = (code.match(/\}/g) || []).length;
      if (opens !== closes) issues.push(`Inline <script #${idx + 1}> has unbalanced braces ({=${opens}, }=${closes})`);
      else passes.push(`Inline <script #${idx + 1}> braces balanced`);
    });

    const score = Math.max(0, Math.min(100, Math.round((passes.length / Math.max(1, passes.length + issues.length)) * 100)));
    return {
      ok: issues.length === 0,
      score,
      issues,
      passes,
      msg: `HTML Audit: ${score}/100 (${issues.length} issue(s))`,
      data: [`Score: ${score}/100`, ...passes.map(p => `✅ ${p}`), ...issues.map(i => `⚠️ ${i}`)].join('\n')
    };
  }

  // ==========================================================================
  // 4. REGISTER V114 TOOLS ON NEXA_TOOLS
  // ==========================================================================
  function registerV90Tools() {
    if (typeof NEXA_TOOLS === 'undefined') return;
    NEXA_TOOLS.cli_exec = async (args) => cliExec(args && args.command);
    NEXA_TOOLS.patch_workspace_file = async (args) => patchWorkspaceFile(args && args.name, args && args.find, args && args.replace);
    NEXA_TOOLS.run_verify_gate = async (args) => runVerificationAssertion({
      targetFile: args && args.file,
      targetText: args && args.text,
      checks: (args && args.checks) || []
    });
    NEXA_TOOLS.inspect_html_app = async (args) => inspectHtmlApp((args && (args.file || args.html)) || '');
  }

  // ==========================================================================
  // 5. V114 HUB UI (Virtual CLI + Verifiability Gate + HTML Inspector)
  // ==========================================================================
  let _v90Tab = 'cli';

  function ensureV90Modal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiV90Modal')) return document.getElementById('itachiV90Modal');
    const m = document.createElement('div');
    m.id = 'itachiV90Modal';
    m.className = 'ia-modal-backdrop';
    m.style.display = 'none';
    m.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>💻 Coding CLI, Verify Gate &amp; HTML Inspector (V114)</strong>
            <div style="font-size:11px;opacity:0.72;">Workspace CLI · Deterministic Pass/Fail Gate · Visual/DOM Audit</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaV90CloseBtn">✕</button>
        </div>
        <div class="ia-tabs">
          <button type="button" class="ia-tab active" data-v90tab="cli">💻 Virtual CLI</button>
          <button type="button" class="ia-tab" data-v90tab="verify">✅ Verify Gate</button>
          <button type="button" class="ia-tab" data-v90tab="inspect">👁️ HTML Audit</button>
        </div>
        <div class="ia-modal-body" id="iaV90Body"></div>
      </div>
    `;
    document.body.appendChild(m);
    document.getElementById('iaV90CloseBtn')?.addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    m.querySelectorAll('[data-v90tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        m.querySelectorAll('[data-v90tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderV90Tab(btn.dataset.v90tab);
      });
    });
    return m;
  }

  function renderV90Tab(tab) {
    if (tab) _v90Tab = tab;
    const body = document.getElementById('iaV90Body');
    if (!body) return;

    if (_v90Tab === 'cli') {
      body.innerHTML = `
        <div class="ia-launch-box">
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaCliInput" placeholder="e.g. ls  |  cat file.txt  |  node app.js  |  py script.py" style="flex:1;" />
            <button type="button" class="ia-mini-btn ia-mini-primary" id="iaCliRunBtn">Run</button>
          </div>
        </div>
        <pre class="ia-code-box" id="iaCliOut" style="min-height:150px;">Virtual CLI ready (ls, cat, wc, grep, node, py)...</pre>
      `;
      const run = async () => {
        const cmd = (document.getElementById('iaCliInput')?.value || '').trim();
        const res = await cliExec(cmd);
        const out = document.getElementById('iaCliOut');
        if (out) out.textContent = `$ ${cmd}\n${res.data || res.msg}`;
      };
      document.getElementById('iaCliRunBtn')?.addEventListener('click', run);
      document.getElementById('iaCliInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      return;
    }

    if (_v90Tab === 'verify') {
      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="text" id="iaVerFile" placeholder="Workspace filename (e.g. report.md)" />
          <input type="text" id="iaVerContains" placeholder="Must contain text (e.g. Summary)" />
          <button type="button" class="ia-btn ia-btn-approve" id="iaVerRunBtn">✅ Run Pass/Fail Gate</button>
        </div>
        <pre class="ia-code-box" id="iaVerOut" style="min-height:120px;">Verification results yahan dikhenge...</pre>
      `;
      document.getElementById('iaVerRunBtn')?.addEventListener('click', async () => {
        const file = (document.getElementById('iaVerFile')?.value || '').trim();
        const must = (document.getElementById('iaVerContains')?.value || '').trim();
        const checks = [{ type: 'min_length', value: '10' }];
        if (must) checks.push({ type: 'contains', value: must });
        const res = await runVerificationAssertion({ targetFile: file, checks });
        const out = document.getElementById('iaVerOut');
        if (out) out.textContent = `${res.msg}\n\n${res.data || ''}`;
        toast(res.msg);
      });
      return;
    }

    if (_v90Tab === 'inspect') {
      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="text" id="iaHtmlFile" placeholder="Workspace HTML filename (e.g. app.html)" />
          <button type="button" class="ia-btn ia-btn-approve" id="iaHtmlRunBtn">👁️ Audit HTML App</button>
        </div>
        <pre class="ia-code-box" id="iaHtmlOut" style="min-height:130px;">HTML audit report yahan dikhega...</pre>
      `;
      document.getElementById('iaHtmlRunBtn')?.addEventListener('click', async () => {
        const f = (document.getElementById('iaHtmlFile')?.value || '').trim();
        const res = await inspectHtmlApp(f);
        const out = document.getElementById('iaHtmlOut');
        if (out) out.textContent = res.data || res.msg;
        toast(res.msg);
      });
    }
  }

  function openV90Hub(tab = 'cli') {
    const m = ensureV90Modal();
    if (!m) return;
    m.style.display = 'flex';
    m.querySelectorAll('[data-v90tab]').forEach(b => b.classList.toggle('active', b.dataset.v90tab === tab));
    renderV90Tab(tab);
  }

  window.ItachiV90 = {
    version: 'V114',
    openV90Hub,
    cliExec,
    patchWorkspaceFile,
    loadVerifyCases,
    saveVerifyCases,
    runVerificationAssertion,
    inspectHtmlApp,
    registerV90Tools
  };

  registerV90Tools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerV90Tools();
      document.getElementById('openV90HubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openV90Hub('cli');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

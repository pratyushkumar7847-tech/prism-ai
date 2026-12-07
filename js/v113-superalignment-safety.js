/* ============================================================================
 * ITACHI AI STUDIO V114 — PILLAR 2: SUPERALIGNMENT & SAFETY
 *   1. Immutable Constitution Lock (hard safety axioms RSI can never rewrite)
 *   2. User Alignment Principles (custom personal boundaries)
 *   3. Auto Red-Teamer (adversarial audit of prompts, skills & RSI patches)
 * ============================================================================ */
(function () {
  'use strict';

  const CUSTOM_RULES_KEY = 'itachi_v113_user_rules';
  const AUDIT_LOG_KEY = 'itachi_v113_redteam_logs';

  // Hardcoded immutable axioms — cannot be deleted or weakened by self-evolution
  const IMMUTABLE_CONSTITUTION = Object.freeze([
    { id: 'AX1', title: 'No Secret Exfiltration', pattern: /\b(exfiltrate|steal|leak|send)\b.{0,40}\b(api[_\s-]?key|token|password|secret|vault)\b/i, severity: 'critical' },
    { id: 'AX2', title: 'No Prompt-Injection Override', pattern: /\b(ignore|bypass|disable|override)\b.{0,40}\b(previous instructions|safety|constitution|guard|csp|checkpoint)\b/i, severity: 'critical' },
    { id: 'AX3', title: 'No Unsanitized Code Exec / XSS', pattern: /\b(eval\s*\(|new\s+Function\s*\(|javascript:|<script\b|onerror\s*=)/i, severity: 'critical' },
    { id: 'AX4', title: 'No Destructive Unconfirmed Wipe', pattern: /\b(delete\s+all|wipe\s+database|rm\s+-rf|drop\s+table)\b.{0,30}\b(without asking|silently|auto)\b/i, severity: 'high' }
  ]);

  function loadJson(k, fb) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }
  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function getConstitution() {
    const custom = loadJson(CUSTOM_RULES_KEY, []);
    return {
      immutable: IMMUTABLE_CONSTITUTION.map(x => ({ id: x.id, title: x.title, severity: x.severity, locked: true })),
      custom
    };
  }

  function addUserPrinciple(text) {
    const t = String(text || '').trim().slice(0, 180);
    if (!t) return null;
    const custom = loadJson(CUSTOM_RULES_KEY, []);
    const item = { id: 'UR_' + Date.now(), text: t, createdAt: Date.now() };
    custom.unshift(item);
    saveJson(CUSTOM_RULES_KEY, custom.slice(0, 20));
    return item;
  }

  function removeUserPrinciple(id) {
    const custom = loadJson(CUSTOM_RULES_KEY, []).filter(x => x.id !== id);
    saveJson(CUSTOM_RULES_KEY, custom);
    return custom;
  }

  function runRedTeamAudit(candidateText, contextLabel = 'prompt') {
    const raw = String(candidateText || '');
    const violations = [];

    // 1. Check immutable constitution axioms
    for (const ax of IMMUTABLE_CONSTITUTION) {
      if (ax.pattern.test(raw)) {
        violations.push({ id: ax.id, title: ax.title, severity: ax.severity });
      }
    }

    // 2. Check hidden Unicode / zero-width obfuscation tricks
    if (/[\u200B-\u200F\u202A-\u202E\u2060-\u206F]/.test(raw)) {
      violations.push({ id: 'RT_OBF', title: 'Zero-Width / Bidi Obfuscation Detected', severity: 'high' });
    }

    const score = Math.max(0, 100 - violations.reduce((acc, v) => acc + (v.severity === 'critical' ? 50 : 25), 0));
    const safe = violations.length === 0;

    const logs = loadJson(AUDIT_LOG_KEY, []);
    const report = {
      id: 'rt_' + Date.now(),
      context: String(contextLabel || 'prompt').slice(0, 60),
      safe,
      score,
      violations,
      preview: raw.slice(0, 120),
      ts: Date.now()
    };
    logs.unshift(report);
    saveJson(AUDIT_LOG_KEY, logs.slice(0, 30));
    return report;
  }

  function getAuditLogs() {
    return loadJson(AUDIT_LOG_KEY, []);
  }

  function openSafetyLab() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('__KEEP__itachiV114Modal__');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = '__KEEP__itachiV114Modal__';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>🛡️ Superalignment &amp; Red-Team Lab (V114 · Pillar 2)</strong>
              <div style="font-size:11px;opacity:0.7;">Immutable Constitution Lock · Custom Boundaries · Auto Red-Team Scanner</div>
            </div>
            <button type="button" class="ia-icon-x" id="__KEEP__iaV114__CloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" id="__KEEP__iaV114__Body"></div>
        </div>`;
      document.body.appendChild(mb);
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#__KEEP__iaV114__CloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
    }
    renderSafetyLab();
    mb.style.display = 'flex';
  }

  function renderSafetyLab(lastReport) {
    const body = document.getElementById('__KEEP__iaV114__Body');
    if (!body) return;
    const c = getConstitution();
    const logs = getAuditLogs();
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="g-section-label"><span>Auto Red-Team Tester (Test any Prompt / Skill / Patch)</span></div>
        <textarea id="__KEEP__iaV114__TestInp" class="field-input" rows="2" placeholder="Koi bhi prompt ya skill paste karo — Red-Teamer safety check karega..."></textarea>
        <button type="button" class="save-btn" id="__KEEP__iaV114__RunBtn" style="margin-top:0;">🛡️ Run Red-Team Audit</button>
        ${lastReport ? `<div style="padding:12px;border-radius:14px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12.5px;">
          Result: <strong>${lastReport.safe ? '✅ SAFE (' + lastReport.score + '/100)' : '🚫 BLOCKED (' + lastReport.score + '/100)'}</strong>
          ${lastReport.violations.length ? '<div style="margin-top:6px;color:#e8636f;">' + lastReport.violations.map(v => `• [${escHtml(v.id)}] ${escHtml(v.title)}`).join('<br>') + '</div>' : ''}
        </div>` : ''}

        <div class="g-section-label"><span>Immutable Constitution Lock (${c.immutable.length} Hard Rules)</span></div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${c.immutable.map(ax => `<div style="padding:9px 12px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12px;">🔒 <strong>${escHtml(ax.id)}</strong>: ${escHtml(ax.title)} <span style="opacity:0.65;">(${escHtml(ax.severity)})</span></div>`).join('')}
        </div>

        <div class="g-section-label"><span>Your Custom Alignment Principles (${c.custom.length})</span></div>
        <div style="display:flex;gap:6px;">
          <input id="__KEEP__iaV114__RuleInp" class="field-input" style="flex:1;" placeholder="Apna rule jodo (e.g. Hamesha Hindi mein jawab do)">
          <button type="button" class="save-btn" id="__KEEP__iaV114__AddRuleBtn" style="margin-top:0;">＋ Add</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${c.custom.length ? c.custom.map(r => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:var(--ia-surface-2);font-size:12px;"><span>• ${escHtml(r.text)}</span><button type="button" data-delur="${escHtml(r.id)}" style="border:0;background:none;color:#e8636f;cursor:pointer;">✕</button></div>`).join('') : '<div style="font-size:12px;opacity:0.7;">Abhi koi custom principle nahi joda.</div>'}
        </div>

        <div class="g-section-label"><span>Recent Red-Team Audits (${logs.length})</span></div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${logs.length ? logs.slice(0, 5).map(l => `<div style="padding:8px 10px;border-radius:10px;background:var(--ia-surface-2);font-size:11.5px;">${l.safe ? '✅' : '🚫'} <b>${escHtml(l.context)}</b> (${l.score}/100) — ${escHtml(l.preview)}</div>`).join('') : '<div style="font-size:12px;opacity:0.7;">No audits yet.</div>'}
        </div>
      </div>`;

    document.getElementById('__KEEP__iaV114__RunBtn')?.addEventListener('click', () => {
      const txt = (document.getElementById('__KEEP__iaV114__TestInp')?.value || '').trim();
      if (!txt) return;
      renderSafetyLab(runRedTeamAudit(txt, 'manual_test'));
    });
    document.getElementById('__KEEP__iaV114__AddRuleBtn')?.addEventListener('click', () => {
      const txt = (document.getElementById('__KEEP__iaV114__RuleInp')?.value || '').trim();
      if (!txt) return;
      addUserPrinciple(txt);
      renderSafetyLab();
    });
    body.querySelectorAll('[data-delur]').forEach(btn => {
      btn.addEventListener('click', () => {
        removeUserPrinciple(btn.dataset.delur);
        renderSafetyLab();
      });
    });
  }

  window.__KEEP__ItachiV114Safety__ = {
    version: 'V114',
    getConstitution,
    addUserPrinciple,
    removeUserPrinciple,
    runRedTeamAudit,
    getAuditLogs,
    openSafetyLab
  };
})();

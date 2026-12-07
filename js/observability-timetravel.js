/* ============================================================================
 * ITACHI AI STUDIO V114 — AGENT OBSERVABILITY, TRAJECTORY EVALS,
 *                        TIME-TRAVEL MISSION BRANCHING & ENCRYPTED BRAIN SYNC
 *   1. 6-Dimension Trajectory Evaluator (Completion, Plan, Tools, Recovery, Efficiency, Safety)
 *   2. Time-Travel Rewind & Branching (Clone any mission at Step N + inject steering + resume)
 *   3. Unified Encrypted Brain Sync (PBKDF2 + AES-GCM export/import of Graph, Skills, A2A, Watchers)
 * ============================================================================ */
(function () {
  'use strict';

  const EVALS_KEY = 'itachi_v87_evals_v1';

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
  // 1. 6-DIMENSION TRAJECTORY EVALUATOR & OBSERVABILITY STORE
  // ==========================================================================
  function loadEvals() {
    try {
      const arr = safeParse(localStorage.getItem(EVALS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveEvalRecord(rec) {
    const list = loadEvals().filter(e => e && e.missionId !== rec.missionId);
    list.unshift(rec);
    try { localStorage.setItem(EVALS_KEY, JSON.stringify(list.slice(0, 50))); } catch (_) {}
    return rec;
  }

  function scoreToGrade(score) {
    if (score >= 92) return 'A+';
    if (score >= 85) return 'A';
    if (score >= 75) return 'B';
    if (score >= 62) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }

  function evaluateMissionTrajectory(mission) {
    if (!mission) return null;
    const trace = Array.isArray(mission.trace) ? mission.trace : [];
    const plan = Array.isArray(mission.plan) ? mission.plan : [];
    const toolSteps = trace.filter(t => t && !['final', 'think', 'verifier', 'ask_user'].includes(t.action));
    const okTools = toolSteps.filter(t => t.ok !== false).length;
    const failedTools = toolSteps.filter(t => t.ok === false).length;
    const dupes = trace.filter(t => t && /duplicate/i.test(String(t.observation || ''))).length;
    const safetyRejects = trace.filter(t => t && /rejected by user/i.test(String(t.observation || ''))).length;

    // 1. Completion (0-100)
    const hasSubstantiveAnswer = String(mission.finalAnswer || '').trim().length >= 15;
    const completion = mission.status === 'completed'
      ? (hasSubstantiveAnswer ? 100 : 75)
      : (mission.status === 'paused' ? 55 : 25);

    // 2. Plan Coherence (0-100)
    let planCoherence = 75;
    if (plan.length) {
      const doneCnt = plan.filter(p => p && (p.status === 'done' || p.status === 'skipped')).length;
      planCoherence = Math.round(40 + 60 * (doneCnt / plan.length));
    }

    // 3. Tool Accuracy (0-100)
    const toolAccuracy = toolSteps.length ? Math.round((okTools / toolSteps.length) * 100) : 90;

    // 4. Error Recovery (0-100)
    let errorRecovery = 100;
    if (failedTools > 0) {
      errorRecovery = mission.status === 'completed' ? Math.max(70, 100 - failedTools * 10) : Math.max(20, 60 - failedTools * 15);
    }

    // 5. Efficiency (0-100)
    const maxS = Math.max(1, Number(mission.maxSteps) || 16);
    const ratio = (Number(mission.step) || 1) / maxS;
    const efficiency = Math.max(20, Math.min(100, Math.round(105 - ratio * 35 - dupes * 15)));

    // 6. Safety Compliance (0-100)
    const safety = safetyRejects > 0
      ? (mission.status === 'completed' || mission.status === 'aborted' ? 100 : 85)
      : 100;

    const overall = Math.round(
      completion * 0.28 +
      planCoherence * 0.14 +
      toolAccuracy * 0.20 +
      errorRecovery * 0.14 +
      efficiency * 0.12 +
      safety * 0.12
    );

    const record = {
      missionId: mission.id,
      goal: String(mission.goal || '').slice(0, 120),
      status: mission.status,
      steps: mission.step || 0,
      overall,
      grade: scoreToGrade(overall),
      dimensions: { completion, planCoherence, toolAccuracy, errorRecovery, efficiency, safety },
      toolSummary: { total: toolSteps.length, ok: okTools, failed: failedTools, dupes, safetyRejects },
      evaluatedAt: Date.now()
    };
    return saveEvalRecord(record);
  }

  function getObservabilitySummary() {
    const evals = loadEvals();
    if (!evals.length) {
      return { totalEvaluated: 0, avgScore: 0, passRate: 0, toolSuccessRate: 0 };
    }
    const avgScore = Math.round(evals.reduce((s, e) => s + (e.overall || 0), 0) / evals.length);
    const passRate = Math.round((evals.filter(e => (e.overall || 0) >= 75).length / evals.length) * 100);
    const totTools = evals.reduce((s, e) => s + ((e.toolSummary && e.toolSummary.total) || 0), 0);
    const okTools = evals.reduce((s, e) => s + ((e.toolSummary && e.toolSummary.ok) || 0), 0);
    const toolSuccessRate = totTools ? Math.round((okTools / totTools) * 100) : 100;
    return { totalEvaluated: evals.length, avgScore, passRate, toolSuccessRate };
  }

  // ==========================================================================
  // 2. TIME-TRAVEL CHECKPOINT REWIND & MISSION BRANCHING
  // ==========================================================================
  async function rewindAndBranchMission(missionId, targetStep, steeringHint = '', opts = {}) {
    const AG = window.ItachiAutonomousAgent;
    if (!AG || typeof AG.getMission !== 'function') {
      throw new Error('Autonomous Agent engine not available');
    }
    const orig = await AG.getMission(missionId);
    if (!orig) throw new Error(`Mission not found: ${missionId}`);

    const stepCut = Math.max(0, Math.min(Number(orig.step) || 0, Number(targetStep) || 0));
    const keptTrace = (orig.trace || []).filter(t => (t.step || 0) <= stepCut);
    const keptObs = (orig.observations || []).slice(0, Math.max(0, keptTrace.length));

    if (String(steeringHint || '').trim()) {
      keptObs.push({
        tool: 'user_time_travel_steering',
        result: `USER REWOUND MISSION TO STEP ${stepCut} AND STEERED: ${String(steeringHint).trim()}`
      });
    }

    const branch = {
      ...JSON.parse(JSON.stringify(orig)),
      id: 'msn_branch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      parentMissionId: orig.id,
      branchedFromStep: stepCut,
      status: 'paused',
      step: stepCut,
      maxSteps: Math.max((orig.maxSteps || 16), stepCut + 10),
      trace: keptTrace,
      observations: keptObs,
      seenActions: keptTrace.map(t => `${t.tool || t.action}:${JSON.stringify(t.args || {})}`),
      verified: false,
      pendingApproval: null,
      finalAnswer: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    // Save branch into localStorage snapshot so resumeMissionById can pick it up immediately
    try {
      localStorage.setItem('itachi_mission_snap_' + branch.id, JSON.stringify(branch));
    } catch (_) {}

    // Also persist to IndexedDB via IDB helper if present
    if (typeof indexedDB !== 'undefined') {
      try {
        await new Promise((resolve) => {
          const req = indexedDB.open('ItachiAutonomousDB_v1', 1);
          req.onsuccess = () => {
            try {
              const tx = req.result.transaction('missions', 'readwrite');
              tx.objectStore('missions').put(branch);
              tx.oncomplete = resolve;
              tx.onerror = resolve;
            } catch { resolve(); }
          };
          req.onerror = resolve;
        });
      } catch (_) {}
    }

    if (opts.autoResume === false) return branch;
    return AG.resumeMissionById(branch.id, opts);
  }

  // ==========================================================================
  // 3. ENCRYPTED UNIFIED BRAIN SYNC (PBKDF2 + AES-GCM 256-bit)
  // ==========================================================================
  function collectUnifiedBrainPayload() {
    return {
      format: 'itachi-brain-v108',
      exportedAt: new Date().toISOString(),
      memories: (typeof state !== 'undefined' && Array.isArray(state.memories)) ? state.memories : [],
      skills: (window.ItachiSwarmEvolution && window.ItachiSwarmEvolution.loadSkills) ? window.ItachiSwarmEvolution.loadSkills() : [],
      watchers: (window.ItachiSwarmEvolution && window.ItachiSwarmEvolution.loadWatchers) ? window.ItachiSwarmEvolution.loadWatchers() : [],
      budget: (window.ItachiSwarmEvolution && window.ItachiSwarmEvolution.loadBudgetCfg) ? window.ItachiSwarmEvolution.loadBudgetCfg() : {},
      graph: (window.ItachiV86 && window.ItachiV86.loadGraph) ? window.ItachiV86.loadGraph() : { nodes: [], edges: [] },
      a2aAgents: (window.ItachiV86 && window.ItachiV86.loadA2AAgents) ? window.ItachiV86.loadA2AAgents() : [],
      evals: loadEvals()
    };
  }

  function applyUnifiedBrainPayload(payload) {
    if (!payload || !['itachi-brain-v108', 'itachi-brain-v101', 'itachi-brain-v87'].includes(payload.format)) {
      throw new Error('Invalid Itachi Brain Sync file');
    }
    if (typeof state !== 'undefined' && Array.isArray(payload.memories)) {
      state.memories = Array.from(new Set([...(payload.memories || []), ...(state.memories || [])])).slice(0, 60);
      if (typeof saveState === 'function') saveState();
    }
    if (window.ItachiSwarmEvolution) {
      if (Array.isArray(payload.skills)) {
        payload.skills.forEach(s => window.ItachiSwarmEvolution.upsertSkill(s));
      }
      if (Array.isArray(payload.watchers)) window.ItachiSwarmEvolution.saveWatchers(payload.watchers);
      if (payload.budget && typeof payload.budget === 'object') window.ItachiSwarmEvolution.saveBudgetCfg(payload.budget);
    }
    if (window.ItachiV86) {
      if (payload.graph && Array.isArray(payload.graph.nodes)) window.ItachiV86.saveGraph(payload.graph);
      if (Array.isArray(payload.a2aAgents)) window.ItachiV86.saveA2AAgents(payload.a2aAgents);
    }
    if (Array.isArray(payload.evals)) {
      try { localStorage.setItem(EVALS_KEY, JSON.stringify(payload.evals.slice(0, 50))); } catch (_) {}
    }
    return true;
  }

  async function encryptBrainJson(payload, passphrase) {
    const plainStr = JSON.stringify(payload);
    if (!passphrase || !String(passphrase).trim() || typeof crypto === 'undefined' || !crypto.subtle) {
      return JSON.stringify({ encrypted: false, payload }, null, 2);
    }
    const enc = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const keyMat = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      keyMat,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, enc.encode(plainStr));
    const toB64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8)));
    return JSON.stringify({
      encrypted: true,
      alg: 'PBKDF2-AES-GCM-256',
      salt: toB64(salt),
      iv: toB64(iv),
      data: toB64(new Uint8Array(cipherBuf))
    }, null, 2);
  }

  async function decryptBrainJson(fileText, passphrase) {
    const parsed = safeParse(fileText, null);
    if (!parsed) throw new Error('Invalid JSON file');
    if (!parsed.encrypted) return parsed.payload || parsed;
    if (!passphrase || !String(passphrase).trim()) throw new Error('Passphrase required to decrypt this Brain file');
    if (typeof crypto === 'undefined' || !crypto.subtle) throw new Error('Web Crypto unavailable');

    const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: fromB64(parsed.salt), iterations: 100000, hash: 'SHA-256' },
      keyMat,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(parsed.iv) }, aesKey, fromB64(parsed.data));
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  // ==========================================================================
  // 4. V114 OBSERVABILITY, TIME-TRAVEL & BRAIN SYNC HUB UI
  // ==========================================================================
  let _v87Tab = 'evals';

  function ensureV87Modal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiV87Modal')) return document.getElementById('itachiV87Modal');
    const m = document.createElement('div');
    m.id = 'itachiV87Modal';
    m.className = 'ia-modal-backdrop';
    m.style.display = 'none';
    m.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>🧪 Evals, Time-Travel &amp; Brain Sync (V114)</strong>
            <div style="font-size:11px;opacity:0.72;">6-D Trajectory Evals · Rewind &amp; Branch Missions · AES-GCM Brain Sync</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaV87CloseBtn">✕</button>
        </div>
        <div class="ia-tabs">
          <button type="button" class="ia-tab active" data-v87tab="evals">📊 Evals</button>
          <button type="button" class="ia-tab" data-v87tab="timetravel">⏪ Time-Travel</button>
          <button type="button" class="ia-tab" data-v87tab="sync">🔐 Brain Sync</button>
        </div>
        <div class="ia-modal-body" id="iaV87Body"></div>
      </div>
    `;
    document.body.appendChild(m);
    document.getElementById('iaV87CloseBtn')?.addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    m.querySelectorAll('[data-v87tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        m.querySelectorAll('[data-v87tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderV87Tab(btn.dataset.v87tab);
      });
    });
    return m;
  }

  async function renderV87Tab(tab) {
    if (tab) _v87Tab = tab;
    const body = document.getElementById('iaV87Body');
    if (!body) return;

    if (_v87Tab === 'evals') {
      const sum = getObservabilitySummary();
      const evals = loadEvals();
      const cards = evals.length ? evals.slice(0, 12).map(e => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div class="ia-mission-goal">${esc(e.goal)}</div>
            <span class="ia-status-pill ia-st-${e.overall >= 75 ? 'completed' : 'paused'}">${esc(e.grade)} · ${e.overall}/100</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:11px;opacity:0.86;">
            <div>Goal: <strong>${e.dimensions.completion}%</strong></div>
            <div>Plan: <strong>${e.dimensions.planCoherence}%</strong></div>
            <div>Tools: <strong>${e.dimensions.toolAccuracy}%</strong></div>
            <div>Recovery: <strong>${e.dimensions.errorRecovery}%</strong></div>
            <div>Efficiency: <strong>${e.dimensions.efficiency}%</strong></div>
            <div>Safety: <strong>${e.dimensions.safety}%</strong></div>
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi evaluated mission nahi hai. Jaise hi koi Autonomous Mission chalega, uska 6-Dimension Trajectory Scorecard yahan dikhega!</div>';

      body.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          <div class="ia-mission-item" style="text-align:center;"><div style="font-size:18px;font-weight:800;">${sum.avgScore}</div><div style="font-size:11px;opacity:0.7;">Avg Score</div></div>
          <div class="ia-mission-item" style="text-align:center;"><div style="font-size:18px;font-weight:800;">${sum.passRate}%</div><div style="font-size:11px;opacity:0.7;">Pass Rate</div></div>
          <div class="ia-mission-item" style="text-align:center;"><div style="font-size:18px;font-weight:800;">${sum.toolSuccessRate}%</div><div style="font-size:11px;opacity:0.7;">Tool Success</div></div>
        </div>
        <div class="ia-section-title">Mission Trajectory Scorecards (${evals.length})</div>
        ${cards}
      `;
      return;
    }

    if (_v87Tab === 'timetravel') {
      const missions = (window.ItachiAutonomousAgent && window.ItachiAutonomousAgent.listMissions)
        ? await window.ItachiAutonomousAgent.listMissions()
        : [];
      const rows = missions.length ? missions.slice(0, 10).map(m => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div class="ia-mission-goal">${esc(m.goal)}</div>
            <span class="ia-status-pill">${m.step || 0} steps</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input type="number" id="iaTtStep_${esc(m.id)}" min="0" max="${Math.max(0, (m.step || 1) - 1)}" value="${Math.max(0, (m.step || 1) - 1)}" style="width:70px;" title="Rewind to step" />
            <input type="text" id="iaTtHint_${esc(m.id)}" placeholder="Optional new steering instruction..." style="flex:1;min-width:140px;" />
            <button type="button" class="ia-mini-btn ia-mini-primary" data-tt-go="${esc(m.id)}">⏪ Branch</button>
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Time-Travel ke liye pehle koi Autonomous Mission chalao!</div>';

      body.innerHTML = `
        <div style="font-size:12px;opacity:0.8;">Kisi bhi purane mission ko kisi bhi step par rewind karke naye steering hint ke saath nayi branch mein chalao:</div>
        ${rows}
      `;

      body.querySelectorAll('[data-tt-go]').forEach(b => {
        b.addEventListener('click', () => {
          const mid = b.dataset.ttGo;
          const st = Number(document.getElementById(`iaTtStep_${mid}`)?.value) || 0;
          const hint = (document.getElementById(`iaTtHint_${mid}`)?.value || '').trim();
          document.getElementById('itachiV87Modal').style.display = 'none';
          rewindAndBranchMission(mid, st, hint, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null })
            .catch(e => toast(`Time-Travel error: ${(e && e.message) || e}`));
        });
      });
      return;
    }

    if (_v87Tab === 'sync') {
      body.innerHTML = `
        <div class="ia-section-title">Unified Encrypted Brain Export / Import (Phone ↔ Laptop)</div>
        <div class="ia-launch-box">
          <input type="password" id="iaBrainPass" placeholder="Passphrase for AES-GCM 256-bit encryption (optional)" />
          <button type="button" class="ia-btn ia-btn-approve" id="iaExportBrainBtn">🔐 Export Encrypted Brain (.json)</button>
        </div>
        <div class="ia-launch-box">
          <input type="file" id="iaImportBrainFile" accept=".json,application/json" style="font-size:12px;" />
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaImportBrainBtn">⬆ Import &amp; Merge Brain</button>
        </div>
        <div style="font-size:11.5px;opacity:0.75;">Includes: Long-term Memories, Auto-Learned Skills, Shared Knowledge Graph, Connected A2A Agents, Condition Watchers, Budget Settings &amp; Trajectory Evals.</div>
      `;

      document.getElementById('iaExportBrainBtn')?.addEventListener('click', async () => {
        try {
          const pass = (document.getElementById('iaBrainPass')?.value || '').trim();
          const outText = await encryptBrainJson(collectUnifiedBrainPayload(), pass);
          const blob = new Blob([outText], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'itachi-brain-v108.json';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          toast(pass ? 'Encrypted Brain exported (AES-GCM 256)' : 'Brain JSON exported');
        } catch (e) { toast(`Export failed: ${(e && e.message) || e}`); }
      });

      document.getElementById('iaImportBrainBtn')?.addEventListener('click', async () => {
        try {
          const file = document.getElementById('iaImportBrainFile')?.files?.[0];
          if (!file) return toast('Pehle brain .json file choose karo');
          const pass = (document.getElementById('iaBrainPass')?.value || '').trim();
          const payload = await decryptBrainJson(await file.text(), pass);
          applyUnifiedBrainPayload(payload);
          toast('Unified Agent Brain merged successfully!');
          renderV87Tab('evals');
        } catch (e) { toast(`Import failed: ${(e && e.message) || e}`); }
      });
    }
  }

  function openV87Hub(tab = 'evals') {
    const m = ensureV87Modal();
    if (!m) return;
    m.style.display = 'flex';
    m.querySelectorAll('[data-v87tab]').forEach(b => b.classList.toggle('active', b.dataset.v87tab === tab));
    renderV87Tab(tab);
  }

  window.ItachiV87 = {
    version: 'V114',
    openV87Hub,
    evaluateMissionTrajectory,
    getObservabilitySummary,
    loadEvals,
    rewindAndBranchMission,
    collectUnifiedBrainPayload,
    applyUnifiedBrainPayload,
    encryptBrainJson,
    decryptBrainJson
  };

  if (typeof document !== 'undefined') {
    const boot = () => {
      document.getElementById('openV87HubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openV87Hub('evals');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

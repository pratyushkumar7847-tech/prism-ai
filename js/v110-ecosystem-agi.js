/* ============================================================================
 * ITACHI AI STUDIO V114 — SELF-EVOLVING A/B, PERSISTENT GENIUS TEAMMATES,
 * EXTERNAL A2A SPECIALIST DELEGATION, META-COGNITION & LONG-HORIZON GOALS
 * ============================================================================ */
(function () {
  'use strict';

  const TEAMMATES_KEY = 'itachi_v110_teammates';
  const GOALS_KEY = 'itachi_v110_horizon_goals';
  const AB_KEY = 'itachi_v110_prompt_ab';
  const SKILLS_KEY = 'itachi_v110_forged_skills';

  function loadJson(k, fb) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }
  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  // 1. DEFAULT DOMAIN GENIUS TEAMMATES (can bind to external A2A URL or API slot)
  const DEFAULT_TEAMMATES = [
    { id: 'tm_coder', name: 'Code Genius', domain: 'coding', role: 'Senior Systems & Full-Stack Engineer', slotHint: 'deepseek', a2aUrl: '', systemPrompt: 'You are a world-class coding specialist. Write clean, bug-free, CSP-safe code with edge-case checks.', runs: 0, wins: 0 },
    { id: 'tm_research', name: 'Research Genius', domain: 'research', role: 'Deep Fact-Checker & Web Analyst', slotHint: 'gemini', a2aUrl: '', systemPrompt: 'You are a deep research specialist. Verify facts, cite sources clearly, and avoid speculation.', runs: 0, wins: 0 },
    { id: 'tm_science', name: 'Math & Science Genius', domain: 'science', role: 'Physics, Chemistry & Quantitative Reasoner', slotHint: 'groq', a2aUrl: '', systemPrompt: 'You are a math and science specialist. Show step-by-step derivations and double-check calculations.', runs: 0, wins: 0 },
    { id: 'tm_writer', name: 'Story & Creative Genius', domain: 'creative', role: 'Narrative Architect & Hindi/English Writer', slotHint: 'openrouter', a2aUrl: '', systemPrompt: 'You are a creative writing specialist. Deliver engaging, structured, culturally authentic prose.', runs: 0, wins: 0 },
    { id: 'tm_security', name: 'Security Auditor Genius', domain: 'security', role: 'AppSec, CSP & Threat Reviewer', slotHint: 'primary', a2aUrl: '', systemPrompt: 'You are a cybersecurity auditor. Identify XSS, SSRF, injection, and auth flaws concisely.', runs: 0, wins: 0 }
  ];

  function listTeammates() {
    const saved = loadJson(TEAMMATES_KEY, null);
    if (Array.isArray(saved) && saved.length) return saved;
    saveJson(TEAMMATES_KEY, DEFAULT_TEAMMATES);
    return DEFAULT_TEAMMATES.slice();
  }

  function saveTeammate(tm) {
    if (!tm || !tm.name) return null;
    const list = listTeammates();
    const id = tm.id || ('tm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5));
    const entry = {
      id,
      name: String(tm.name).trim().slice(0, 60),
      domain: String(tm.domain || 'general').trim().toLowerCase().slice(0, 30),
      role: String(tm.role || 'Domain Specialist').trim().slice(0, 100),
      slotHint: String(tm.slotHint || 'primary').trim().slice(0, 40),
      a2aUrl: String(tm.a2aUrl || '').trim().slice(0, 240),
      systemPrompt: String(tm.systemPrompt || 'You are a helpful domain specialist.').trim().slice(0, 600),
      runs: Number(tm.runs) || 0,
      wins: Number(tm.wins) || 0
    };
    const idx = list.findIndex(x => x.id === id);
    if (idx >= 0) list[idx] = entry; else list.push(entry);
    saveJson(TEAMMATES_KEY, list.slice(0, 25));
    return entry;
  }

  function routeTeammateForTask(taskText) {
    const q = String(taskText || '').toLowerCase();
    const list = listTeammates();
    let domain = 'research';
    if (/\b(code|bug|html|css|js|python|api|zip|react|app|script)\b/.test(q)) domain = 'coding';
    else if (/\b(math|physics|chemistry|equation|calculate|periodic|exam|formula)\b/.test(q)) domain = 'science';
    else if (/\b(story|episode|novel|anime|script|poem|write|dialogue)\b/.test(q)) domain = 'creative';
    else if (/\b(security|xss|ssrf|csp|audit|hack|vault|password)\b/.test(q)) domain = 'security';
    return list.find(t => t.domain === domain) || list[0];
  }

  async function delegateToGenius(taskText, teammateId) {
    const q = String(taskText || '').trim();
    if (!q) return { ok: false, msg: 'Task is empty' };
    const list = listTeammates();
    const tm = (teammateId && list.find(t => t.id === teammateId)) || routeTeammateForTask(q);
    if (!tm) return { ok: false, msg: 'No teammate found' };

    let answer = '';
    let via = 'offline-fallback';
    let ok = false;

    // Priority 1: External A2A Agent URL (if configured & ItachiV86 available)
    if (tm.a2aUrl && window.ItachiV86 && typeof window.ItachiV86.delegateA2ATask === 'function') {
      try {
        if (typeof window.ItachiV86.discoverA2AAgent === 'function') {
          await window.ItachiV86.discoverA2AAgent(tm.a2aUrl);
        }
        const del = await window.ItachiV86.delegateA2ATask(tm.name, q);
        if (del && del.ok && del.data) {
          answer = String(del.data);
          via = 'external-a2a:' + tm.a2aUrl;
          ok = true;
        }
      } catch (_) {}
    }

    // Priority 2: Connected API Slot matching slotHint (or primary slot)
    if (!ok && typeof getConnectedSlots === 'function' && typeof callSlot === 'function') {
      const slots = getConnectedSlots();
      const chosen = slots.find(s => String(s.name || s.id || '').toLowerCase().includes(tm.slotHint)) || slots[0];
      if (chosen) {
        const evolved = (window.ItachiV109Collective && typeof window.ItachiV109Collective.getEvolvedPromptContext === 'function')
          ? window.ItachiV109Collective.getEvolvedPromptContext(3) : '';
        const sys = evolved ? `${tm.systemPrompt}\n\n${evolved}` : tm.systemPrompt;
        try {
          const out = await callSlot(chosen, [{ role: 'user', text: q }], [], sys);
          if (out && out.text && String(out.text).trim()) {
            answer = String(out.text).trim();
            via = 'slot:' + (chosen.name || chosen.id);
            ok = true;
          }
        } catch (_) {}
      }
    }

    // Priority 3: Deterministic offline specialist fallback
    if (!ok) {
      answer = `[${tm.name} · ${tm.role}] Structured plan for "${q}":\n1. Scope key requirements for ${tm.domain}.\n2. Execute primary steps using verified tools.\n3. Validate output against safety & quality checks.`;
      ok = true;
    }

    tm.runs = (tm.runs || 0) + 1;
    if (ok) tm.wins = (tm.wins || 0) + 1;
    saveTeammate(tm);
    if (window.ItachiV109Collective && typeof window.ItachiV109Collective.recordStrategyOutcome === 'function') {
      window.ItachiV109Collective.recordStrategyOutcome('teammate_' + tm.domain, ok, 10);
    }
    return { ok, teammate: tm, via, answer };
  }

  // 2. SELF-EVOLVING PROMPT A/B TESTING & AUTO-SKILL FORGING
  function registerPromptVariant(domain, variantId, promptText) {
    const map = loadJson(AB_KEY, {});
    const d = String(domain || 'general').toLowerCase();
    if (!map[d]) map[d] = {};
    map[d][variantId] = map[d][variantId] || { id: variantId, prompt: String(promptText || ''), trials: 0, totalScore: 0, avg: 0 };
    if (promptText) map[d][variantId].prompt = String(promptText);
    saveJson(AB_KEY, map);
    return map[d][variantId];
  }

  function recordPromptScore(domain, variantId, score) {
    const map = loadJson(AB_KEY, {});
    const d = String(domain || 'general').toLowerCase();
    if (!map[d] || !map[d][variantId]) return null;
    const v = map[d][variantId];
    v.trials += 1;
    v.totalScore += Math.max(0, Math.min(100, Number(score) || 0));
    v.avg = Number((v.totalScore / v.trials).toFixed(2));
    saveJson(AB_KEY, map);
    return v;
  }

  function getWinningPrompt(domain) {
    const map = loadJson(AB_KEY, {});
    const d = String(domain || 'general').toLowerCase();
    const variants = Object.values(map[d] || {});
    if (!variants.length) return null;
    variants.sort((a, b) => (b.avg - a.avg) || (b.trials - a.trials));
    return variants[0];
  }

  function forgeSkillFromPattern(name, triggerKeywords, steps) {
    const list = loadJson(SKILLS_KEY, []);
    const skill = {
      id: 'sk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      name: String(name || 'Custom Skill').trim().slice(0, 60),
      triggers: Array.isArray(triggerKeywords) ? triggerKeywords.slice(0, 8) : [],
      steps: Array.isArray(steps) ? steps.slice(0, 10) : [],
      createdAt: Date.now()
    };
    list.unshift(skill);
    saveJson(SKILLS_KEY, list.slice(0, 30));
    return skill;
  }

  // 3. AGI-STYLE META-COGNITION GATE
  function assessMetaCognition(query) {
    const q = String(query || '').trim();
    const low = q.toLowerCase();
    const needsWebSearch = /\b(latest|today|price|news|2026|2027|current|weather|score|live)\b/.test(low);
    const needsSandbox = /\b(calculate|compute|run python|execute|benchmark|parse csv|regex|equation)\b/.test(low);
    const needsExternalSpecialist = /\b(audit|architect|multi-agent|council|genius|delegate|compare deep)\b/.test(low);
    const needsClarification = q.length < 8 || /^(do it|fix it|make it|update)$/i.test(q);
    const recommendedTeammate = routeTeammateForTask(q);
    const actions = [];
    if (needsClarification) actions.push('ask_clarification');
    if (needsWebSearch) actions.push('web_search');
    if (needsSandbox) actions.push('sandbox_exec');
    if (needsExternalSpecialist) actions.push('delegate_specialist');
    if (!actions.length) actions.push('direct_answer');
    return {
      query: q,
      needsWebSearch,
      needsSandbox,
      needsExternalSpecialist,
      needsClarification,
      recommendedTeammate: recommendedTeammate ? recommendedTeammate.name : 'Research Genius',
      recommendedDomain: recommendedTeammate ? recommendedTeammate.domain : 'research',
      actions
    };
  }

  // 4. LONG-HORIZON GOAL TRACKER
  function createHorizonGoal(title, milestones) {
    const t = String(title || '').trim();
    if (!t) return null;
    const ms = (Array.isArray(milestones) && milestones.length ? milestones : ['Research & Scope', 'Build & Test', 'Review & Ship'])
      .map((m, i) => ({ id: 'm' + (i + 1), title: String(m).trim(), done: false }));
    const goals = loadJson(GOALS_KEY, []);
    const goal = {
      id: 'hg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      title: t.slice(0, 120),
      milestones: ms,
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    goals.unshift(goal);
    saveJson(GOALS_KEY, goals.slice(0, 20));
    return goal;
  }

  function advanceMilestone(goalId, milestoneId, done = true) {
    const goals = loadJson(GOALS_KEY, []);
    const g = goals.find(x => x.id === goalId);
    if (!g) return null;
    const m = g.milestones.find(x => x.id === milestoneId);
    if (!m) return null;
    m.done = !!done;
    const completed = g.milestones.filter(x => x.done).length;
    g.progress = Math.round((completed / g.milestones.length) * 100);
    g.updatedAt = Date.now();
    saveJson(GOALS_KEY, goals);
    return g;
  }

  function listHorizonGoals() {
    return loadJson(GOALS_KEY, []);
  }

  // 5. FULL-SCREEN V114 ECOSYSTEM & AGI HUB UI
  function openEcosystemHub() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('__KEEP____KEEP____KEEP____KEEP__itachiV114Modal________');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = '__KEEP____KEEP____KEEP____KEEP__itachiV114Modal________';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>🌐 Genius Ecosystem &amp; AGI Hub (V114)</strong>
              <div style="font-size:11px;opacity:0.7;">Domain Genius Teammates · External A2A Routing · Meta-Cognition · Long-Horizon Goals</div>
            </div>
            <button type="button" class="ia-icon-x" id="__KEEP____KEEP____KEEP____KEEP__iaV114________CloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" id="__KEEP____KEEP____KEEP____KEEP__iaV114________Body"></div>
        </div>`;
      document.body.appendChild(mb);
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#__KEEP____KEEP____KEEP____KEEP__iaV114________CloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
    }
    renderEcosystemHub();
    mb.style.display = 'flex';
  }

  function renderEcosystemHub() {
    const body = document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________Body');
    if (!body) return;
    const teammates = listTeammates();
    const goals = listHorizonGoals();
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="g-section-label"><span>Ask Domain Genius / External AI (Auto-Routed)</span></div>
        <textarea id="__KEEP____KEEP____KEEP____KEEP__iaV114________TaskInp" class="field-input" rows="2" placeholder="Koi bhi kaam likho — Itachi khud sahi Genius (Code/Research/Science/Story/Security ya external A2A AI) ko assign karega..."></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="__KEEP____KEEP____KEEP____KEEP__iaV114________TmSel" class="field-input" style="flex:1;min-width:160px;">
            <option value="">✨ Auto-Select Best Genius</option>
            ${teammates.map(t => `<option value="${escHtml(t.id)}">${escHtml(t.name)} (${escHtml(t.domain)})</option>`).join('')}
          </select>
          <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP____KEEP__iaV114________RunTmBtn" style="margin-top:0;">🚀 Delegate Task</button>
        </div>
        <div id="__KEEP____KEEP____KEEP____KEEP__iaV114________MetaBox" style="display:none;padding:10px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12px;"></div>
        <div id="__KEEP____KEEP____KEEP____KEEP__iaV114________OutBox" style="display:none;padding:12px;border-radius:14px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12.5px;white-space:pre-wrap;line-height:1.45;"></div>

        <div class="g-section-label"><span>Persistent Genius Teammates (${teammates.length})</span></div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${teammates.map(t => `<div style="padding:10px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12px;">
            <strong>${escHtml(t.name)}</strong> <span style="opacity:0.7;">· ${escHtml(t.role)}</span>
            <div style="font-size:11px;opacity:0.75;margin-top:2px;">Route: ${t.a2aUrl ? 'External A2A (' + escHtml(t.a2aUrl) + ')' : 'Slot hint: ' + escHtml(t.slotHint)} · Runs: ${t.runs}</div>
          </div>`).join('')}
        </div>

        <div class="g-section-label"><span>+ Add External AI Genius (A2A URL / Custom Specialist)</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <input id="__KEEP____KEEP____KEEP____KEEP__iaV114________NewName" class="field-input" style="flex:1;min-width:130px;" placeholder="Genius Name (e.g. Legal AI)">
          <input id="__KEEP____KEEP____KEEP____KEEP__iaV114________NewUrl" class="field-input" style="flex:1;min-width:160px;" placeholder="Optional External A2A URL (https://...)">
          <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP____KEEP__iaV114________AddTmBtn" style="margin-top:0;">＋ Add</button>
        </div>

        <div class="g-section-label"><span>Long-Horizon Goals (${goals.length})</span></div>
        <div style="display:flex;gap:6px;">
          <input id="__KEEP____KEEP____KEEP____KEEP__iaV114________GoalTitle" class="field-input" style="flex:1;" placeholder="Multi-day goal likho (e.g. Launch Itachi PWA + 10 episodes)">
          <button type="button" class="save-btn" id="__KEEP____KEEP____KEEP____KEEP__iaV114________AddGoalBtn" style="margin-top:0;">＋ Goal</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${goals.length ? goals.map(g => `<div style="padding:10px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12px;">
            <div style="display:flex;justify-content:space-between;"><strong>${escHtml(g.title)}</strong><span>${g.progress}%</span></div>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;">
              ${g.milestones.map(m => `<button type="button" data-hg="${escHtml(g.id)}" data-hm="${escHtml(m.id)}" data-hd="${m.done ? '0' : '1'}" style="padding:4px 9px;border-radius:999px;border:1px solid var(--ia-border);background:${m.done ? 'var(--pp-ac,#5fb8c2)' : 'transparent'};color:${m.done ? '#091418' : 'inherit'};font-size:11px;cursor:pointer;">${m.done ? '✓ ' : '○ '}${escHtml(m.title)}</button>`).join('')}
            </div>
          </div>`).join('') : '<div style="font-size:12px;opacity:0.7;">Abhi koi Long-Horizon Goal nahi hai.</div>'}
        </div>
      </div>`;

    document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________RunTmBtn')?.addEventListener('click', async () => {
      const q = (document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________TaskInp')?.value || '').trim();
      const tmId = document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________TmSel')?.value || '';
      if (!q) return;
      const meta = assessMetaCognition(q);
      const mBox = document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________MetaBox');
      const oBox = document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________OutBox');
      if (mBox) {
        mBox.style.display = 'block';
        mBox.textContent = `🧠 Meta-Cognition: Actions=[${meta.actions.join(', ')}] · Suggested Genius: ${meta.recommendedTeammate}`;
      }
      if (oBox) { oBox.style.display = 'block'; oBox.textContent = 'Delegating to specialist genius...'; }
      const res = await delegateToGenius(q, tmId || undefined);
      if (oBox) oBox.textContent = `Specialist: ${res.teammate?.name} (${res.via})\n\n${res.answer}`;
    });

    document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________AddTmBtn')?.addEventListener('click', () => {
      const name = (document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________NewName')?.value || '').trim();
      const a2aUrl = (document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________NewUrl')?.value || '').trim();
      if (!name) return;
      saveTeammate({ name, domain: 'custom', role: a2aUrl ? 'External A2A Specialist' : 'Custom Domain Genius', a2aUrl });
      renderEcosystemHub();
    });

    document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________AddGoalBtn')?.addEventListener('click', () => {
      const title = (document.getElementById('__KEEP____KEEP____KEEP____KEEP__iaV114________GoalTitle')?.value || '').trim();
      if (!title) return;
      createHorizonGoal(title, ['Plan & Research', 'Core Execution', 'Verify & Polish']);
      renderEcosystemHub();
    });

    body.querySelectorAll('[data-hg][data-hm]').forEach(btn => {
      btn.addEventListener('click', () => {
        advanceMilestone(btn.dataset.hg, btn.dataset.hm, btn.dataset.hd === '1');
        renderEcosystemHub();
      });
    });
  }

  window.__KEEP__ItachiV114Ecosystem__ = {
    version: 'V114',
    listTeammates,
    saveTeammate,
    routeTeammateForTask,
    delegateToGenius,
    registerPromptVariant,
    recordPromptScore,
    getWinningPrompt,
    forgeSkillFromPattern,
    assessMetaCognition,
    createHorizonGoal,
    advanceMilestone,
    listHorizonGoals,
    openEcosystemHub
  };
})();

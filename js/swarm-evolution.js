/* ============================================================================
 * ITACHI AI STUDIO V114 — MULTI-AGENT SWARM & SELF-EVOLVING EVOLUTION ENGINE
 * Beyond Single Autonomous Agents:
 *   1. Multi-Agent Swarm Orchestrator (Orchestrator -> Parallel Specialists -> Synthesizer)
 *   2. Self-Evolving Skill / Playbook Registry (Auto-learns & reuses winning workflows)
 *   3. Per-Mission Token & API Call Budget Guardrails (prevents quota burn)
 *   4. Event-Driven Condition Watchers (proactive polling triggers -> auto-mission)
 *   5. 1-Click Mission Report Export (Styled HTML & Markdown) + Voice Mission Launch
 * ============================================================================ */
(function () {
  'use strict';

  const SKILLS_KEY = 'itachi_v85_skills_v1';
  const WATCHERS_KEY = 'itachi_v85_watchers_v1';
  const BUDGET_KEY = 'itachi_v85_budget_v1';
  const SWARMS_KEY = 'itachi_v85_swarms_v1';

  const DEFAULT_BUDGET = {
    maxTokensPerRun: 40000,
    maxCallsPerRun: 20,
    autoLearnSkills: true,
    voiceReadout: false
  };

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

  function estTokens(text) {
    return Math.max(1, Math.ceil(String(text || '').length / 4));
  }

  function loadBudgetCfg() {
    try {
      const s = safeParse(localStorage.getItem(BUDGET_KEY) || '{}', {});
      return Object.assign({}, DEFAULT_BUDGET, s && typeof s === 'object' ? s : {});
    } catch { return Object.assign({}, DEFAULT_BUDGET); }
  }

  function saveBudgetCfg(cfg) {
    const merged = Object.assign({}, DEFAULT_BUDGET, cfg || {});
    try { localStorage.setItem(BUDGET_KEY, JSON.stringify(merged)); } catch (_) {}
    return merged;
  }

  // ==========================================================================
  // 1. SELF-EVOLVING SKILL / PLAYBOOK REGISTRY (PROCEDURAL MEMORY)
  // ==========================================================================
  function loadSkills() {
    try {
      const arr = safeParse(localStorage.getItem(SKILLS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveSkills(list) {
    const clean = Array.isArray(list) ? list.slice(0, 60) : [];
    try { localStorage.setItem(SKILLS_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  function tokenizeKeywords(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\s]+/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3);
  }

  function matchRelevantSkills(goalText, limit = 3) {
    const qTokens = new Set(tokenizeKeywords(goalText));
    if (!qTokens.size) return [];
    const skills = loadSkills();
    const scored = skills.map(sk => {
      const sTokens = tokenizeKeywords(`${sk.name} ${sk.triggerHint || ''} ${(sk.tools || []).join(' ')}`);
      let overlap = 0;
      for (const w of sTokens) if (qTokens.has(w)) overlap++;
      const score = sTokens.length ? (overlap / Math.sqrt(sTokens.length)) : 0;
      return { skill: sk, score };
    }).filter(x => x.score >= 0.35);
    scored.sort((a, b) => (b.score - a.score) || ((b.skill.uses || 0) - (a.skill.uses || 0)));
    return scored.slice(0, limit).map(x => x.skill);
  }

  function upsertSkill(skillObj) {
    const list = loadSkills();
    const nameClean = String(skillObj.name || '').trim().slice(0, 80);
    if (!nameClean) return null;
    const existingIdx = list.findIndex(s => s && s.name.toLowerCase() === nameClean.toLowerCase());
    const now = Date.now();
    if (existingIdx >= 0) {
      const prev = list[existingIdx];
      list[existingIdx] = {
        ...prev,
        triggerHint: skillObj.triggerHint || prev.triggerHint,
        steps: (Array.isArray(skillObj.steps) && skillObj.steps.length) ? skillObj.steps.slice(0, 8) : prev.steps,
        tools: (Array.isArray(skillObj.tools) && skillObj.tools.length) ? skillObj.tools.slice(0, 10) : prev.tools,
        uses: (prev.uses || 1) + 1,
        updatedAt: now
      };
      saveSkills(list);
      return list[existingIdx];
    }
    const created = {
      id: 'sk_' + now + '_' + Math.random().toString(36).slice(2, 5),
      name: nameClean,
      triggerHint: String(skillObj.triggerHint || nameClean).slice(0, 180),
      steps: Array.isArray(skillObj.steps) ? skillObj.steps.slice(0, 8) : [],
      tools: Array.isArray(skillObj.tools) ? skillObj.tools.slice(0, 10) : [],
      autoLearned: !!skillObj.autoLearned,
      uses: 1,
      createdAt: now,
      updatedAt: now
    };
    list.unshift(created);
    saveSkills(list);
    return created;
  }

  function deleteSkill(id) {
    saveSkills(loadSkills().filter(s => s && s.id !== id));
    return true;
  }

  function learnFromMission(mission) {
    const cfg = loadBudgetCfg();
    if (!cfg.autoLearnSkills || !mission || mission.status !== 'completed') return null;
    const toolsUsed = Array.from(new Set((mission.trace || []).map(t => t.tool).filter(t => t && !['final', 'think', 'verifier'].includes(t))));
    const planSteps = (mission.plan || []).map(p => (typeof p === 'string' ? p : p.title)).filter(Boolean);
    if (!toolsUsed.length && planSteps.length < 2) return null;
    const shortName = String(mission.goal || 'Learned Workflow').trim().slice(0, 56);
    return upsertSkill({
      name: shortName,
      triggerHint: String(mission.goal || '').slice(0, 160),
      steps: planSteps.length ? planSteps : toolsUsed.map(t => `Use ${t}`),
      tools: toolsUsed,
      autoLearned: true
    });
  }

  // ==========================================================================
  // 2. BUDGET-TRACKED MULTI-SLOT MODEL CALLER
  // ==========================================================================
  function createBudgetTracker(overrides = {}) {
    const cfg = Object.assign({}, loadBudgetCfg(), overrides || {});
    return {
      maxTokens: Math.max(4000, Number(cfg.maxTokensPerRun) || 40000),
      maxCalls: Math.max(3, Number(cfg.maxCallsPerRun) || 20),
      tokensUsed: 0,
      callsUsed: 0,
      exceeded: false,
      reason: ''
    };
  }

  function parseJsonBlock(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    try { return JSON.parse(s); } catch (_) {}
    const m = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (m) { try { return JSON.parse(m[1].trim()); } catch (_) {} }
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (_) {} }
    return null;
  }

  async function callBudgetedModel(targets, promptText, systemPrompt, budget) {
    if (budget) {
      if (budget.callsUsed >= budget.maxCalls) {
        budget.exceeded = true;
        budget.reason = `Model call cap reached (${budget.callsUsed}/${budget.maxCalls})`;
        throw new Error(budget.reason);
      }
      if (budget.tokensUsed >= budget.maxTokens) {
        budget.exceeded = true;
        budget.reason = `Token budget reached (${budget.tokensUsed}/${budget.maxTokens})`;
        throw new Error(budget.reason);
      }
    }

    const slots = (Array.isArray(targets) && targets.length
      ? targets
      : (typeof getConnectedSlots === 'function' ? getConnectedSlots() : [])
    ).slice().sort((a, b) => {
      const ca = (typeof isSlotCooledDown === 'function' && isSlotCooledDown(a.id)) ? 1 : 0;
      const cb = (typeof isSlotCooledDown === 'function' && isSlotCooledDown(b.id)) ? 1 : 0;
      return ca - cb;
    });
    if (!slots.length) throw new Error('No connected AI model slots found.');

    let lastErr = null;
    for (const slot of slots) {
      try {
        const res = await callSlot(slot, [{ role: 'user', text: promptText }], [], systemPrompt);
        if (res && res.text && String(res.text).trim()) {
          const out = String(res.text).trim();
          if (budget) {
            budget.callsUsed += 1;
            budget.tokensUsed += estTokens(promptText) + estTokens(systemPrompt) + estTokens(out);
            if (budget.tokensUsed >= budget.maxTokens || budget.callsUsed >= budget.maxCalls) {
              budget.exceeded = true;
              budget.reason = `Budget limit reached (${budget.tokensUsed} tok, ${budget.callsUsed} calls)`;
            }
          }
          return { text: out, slotName: slot.name || slot.id };
        }
      } catch (e) {
        lastErr = e;
        if (/429|quota|limit|404|rate/i.test(String(e && e.message || ''))) {
          try { if (typeof markSlotCooldown === 'function') markSlotCooldown(slot.id); } catch (_) {}
        }
      }
    }
    throw lastErr || new Error('All connected AI model slots failed.');
  }

  // ==========================================================================
  // 3. MULTI-AGENT SWARM ORCHESTRATOR (Parallel Specialists + Shared Workspace)
  // ==========================================================================
  const SPECIALIST_PROFILES = {
    researcher: {
      title: 'Researcher Agent',
      icon: '🔎',
      sys: 'You are the Researcher Specialist in an AI Swarm. Gather concrete facts, structured findings, and verify details clearly. Return concise, evidence-grounded notes.'
    },
    coder: {
      title: 'Coder Agent',
      icon: '💻',
      sys: 'You are the Coder Specialist in an AI Swarm. Design clean, bug-free code, algorithms, or technical architecture. Keep solutions modular and ready to run.'
    },
    analyst: {
      title: 'Data & Strategy Analyst',
      icon: '📊',
      sys: 'You are the Analyst Specialist in an AI Swarm. Break down quantitative trade-offs, comparisons, risks, and structured tables clearly.'
    },
    critic: {
      title: 'Critic & Verifier Agent',
      icon: '🛡️',
      sys: 'You are the Critic & Quality Verifier in an AI Swarm. Audit specialist outputs for gaps, contradictions, edge cases, and safety issues. Be direct and constructive.'
    }
  };

  function loadSwarmHistory() {
    try {
      const arr = safeParse(localStorage.getItem(SWARMS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveSwarmRecord(rec) {
    const list = loadSwarmHistory().filter(x => x && x.id !== rec.id);
    list.unshift(rec);
    try { localStorage.setItem(SWARMS_KEY, JSON.stringify(list.slice(0, 25))); } catch (_) {}
    return rec;
  }

  async function runSwarmMission(goalText, opts = {}) {
    const goal = String(goalText || '').trim();
    if (!goal) throw new Error('Swarm goal cannot be empty');

    const targets = opts.targets || (typeof getConnectedSlots === 'function' ? getConnectedSlots() : []);
    const chat = opts.chat || (typeof getCurrentChat === 'function' ? getCurrentChat() : null);
    const budget = createBudgetTracker(opts.budget);
    const matchedSkills = matchRelevantSkills(goal, 2);

    const swarmRec = {
      id: 'swm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      goal,
      status: 'running',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      specialists: [],
      criticNotes: '',
      finalAnswer: '',
      budget: { tokensUsed: 0, callsUsed: 0, maxTokens: budget.maxTokens, maxCalls: budget.maxCalls },
      matchedSkills: matchedSkills.map(s => s.name)
    };
    saveSwarmRecord(swarmRec);

    let liveId = null;
    if (typeof window.itachiLiveStep === 'function') {
      liveId = window.itachiLiveStep(`🐝 Swarm Orchestrator: Planning specialist team for "${goal.slice(0, 42)}"...`, 'running');
    }

    try {
      // Phase 1: Orchestrator decomposes goal into 2-3 parallel specialist subtasks
      const skillHint = matchedSkills.length
        ? `\nRelevant Learned Skills from past missions:\n${matchedSkills.map(s => `- ${s.name}: ${(s.steps || []).join(' -> ')}`).join('\n')}\n`
        : '';

      const orchPrompt = [
        `MISSION GOAL: "${goal}"`,
        skillHint,
        `Decompose this mission into 2 to 3 parallel specialist subtasks using roles from: researcher, coder, analyst.`,
        `Return STRICT JSON ONLY:`,
        `{"plan":["high-level step 1","step 2"],"tasks":[{"role":"researcher|coder|analyst","subgoal":"specific actionable subtask","outputFile":"optional_workspace_filename.md"}]}`
      ].join('\n');

      let tasks = [
        { role: 'researcher', subgoal: `Research key facts and options for: ${goal}` },
        { role: 'analyst', subgoal: `Analyze structure, trade-offs, and action plan for: ${goal}` }
      ];
      let plan = ['Decompose goal across specialists', 'Execute parallel specialist work', 'Critic review & final synthesis'];

      try {
        const orchRes = await callBudgetedModel(targets, orchPrompt, 'You are a Multi-Agent Swarm Orchestrator. Return strict JSON only.', budget);
        const parsed = parseJsonBlock(orchRes.text);
        if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length) {
          tasks = parsed.tasks.slice(0, 3).map(t => ({
            role: SPECIALIST_PROFILES[String(t.role || '').toLowerCase()] ? String(t.role).toLowerCase() : 'researcher',
            subgoal: String(t.subgoal || goal).slice(0, 300),
            outputFile: t.outputFile ? String(t.outputFile).slice(0, 64) : ''
          }));
        }
        if (parsed && Array.isArray(parsed.plan) && parsed.plan.length) {
          plan = parsed.plan.slice(0, 6).map(x => String(x).slice(0, 120));
        }
      } catch (e) {
        if (budget.exceeded) throw e;
      }

      if (liveId && typeof window.itachiCompleteStep === 'function') {
        window.itachiCompleteStep(liveId, `🐝 Orchestrator assigned ${tasks.length} parallel specialists`, 'done');
      }

      // Phase 2: Run Specialists in Parallel
      const specLiveId = typeof window.itachiLiveStep === 'function'
        ? window.itachiLiveStep(`⚡ Running ${tasks.map(t => t.role).join(' + ')} in parallel...`, 'running')
        : null;

      const settled = await Promise.allSettled(tasks.map(async (t, idx) => {
        const prof = SPECIALIST_PROFILES[t.role] || SPECIALIST_PROFILES.researcher;
        const t0 = Date.now();
        // Provide shared workspace context if available
        let wsContext = '';
        try {
          if (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.wsListFiles === 'function') {
            const files = await window.ItachiAutonomousAgent.wsListFiles();
            if (files.length) wsContext = `\nShared Workspace Files: ${files.map(f => f.name).join(', ')}`;
          }
        } catch (_) {}

        const sPrompt = `Overall Swarm Goal: "${goal}"\nYour Specialist Role: ${prof.title}\nYour Assigned Subtask: "${t.subgoal}"${wsContext}\n\nDeliver a thorough, concrete, self-contained output for your subtask in the user's language.`;
        const res = await callBudgetedModel(targets, sPrompt, prof.sys, budget);

        // Save specialist artifact to Shared Workspace if requested
        let savedFile = '';
        if (t.outputFile && window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.wsPutFile === 'function') {
          const rec = await window.ItachiAutonomousAgent.wsPutFile(t.outputFile, res.text, 'text/markdown', `swarm:${t.role}`);
          savedFile = rec.name;
        }
        return {
          role: t.role,
          title: prof.title,
          icon: prof.icon,
          subgoal: t.subgoal,
          output: res.text,
          model: res.slotName,
          savedFile,
          durationMs: Date.now() - t0,
          ok: true
        };
      }));

      swarmRec.specialists = settled.map((r, i) => {
        if (r.status === 'fulfilled') return r.value;
        return {
          role: tasks[i].role,
          title: (SPECIALIST_PROFILES[tasks[i].role] || SPECIALIST_PROFILES.researcher).title,
          icon: '⚠️',
          subgoal: tasks[i].subgoal,
          output: `Failed: ${(r.reason && r.reason.message) || r.reason}`,
          ok: false
        };
      });

      if (specLiveId && typeof window.itachiCompleteStep === 'function') {
        const okCnt = swarmRec.specialists.filter(s => s.ok).length;
        window.itachiCompleteStep(specLiveId, `⚡ Specialists finished (${okCnt}/${swarmRec.specialists.length} OK)`, okCnt ? 'done' : 'error');
      }

      // Phase 3: Critic Review (if budget permits)
      const specialistDigest = swarmRec.specialists
        .map(s => `### ${s.icon} ${s.title} (${s.subgoal})\n${String(s.output || '').slice(0, 1800)}`)
        .join('\n\n');

      if (!budget.exceeded) {
        const critLiveId = typeof window.itachiLiveStep === 'function'
          ? window.itachiLiveStep(`🛡️ Critic Agent auditing specialist outputs...`, 'running')
          : null;
        try {
          const critRes = await callBudgetedModel(
            targets,
            `Goal: "${goal}"\n\nSpecialist Outputs:\n${specialistDigest}\n\nList any gaps, conflicts, or improvements in 3-5 concise bullet points.`,
            SPECIALIST_PROFILES.critic.sys,
            budget
          );
          swarmRec.criticNotes = critRes.text;
          if (critLiveId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(critLiveId, `🛡️ Critic audit complete`, 'done');
          }
        } catch (_) {
          if (critLiveId && typeof window.itachiCompleteStep === 'function') {
            window.itachiCompleteStep(critLiveId, `🛡️ Critic skipped (budget/slot limit)`, 'done');
          }
        }
      }

      // Phase 4: Final Synthesizer
      const synthLiveId = typeof window.itachiLiveStep === 'function'
        ? window.itachiLiveStep(`✨ Synthesizing final Swarm answer...`, 'running')
        : null;

      if (!budget.exceeded) {
        const synthRes = await callBudgetedModel(
          targets,
          `Goal: "${goal}"\n\nSpecialist Contributions:\n${specialistDigest}\n\nCritic Audit Notes:\n${swarmRec.criticNotes || 'None'}\n\nSynthesize one cohesive, high-quality final response in the user's language that merges the best insights and resolves any Critic notes.`,
          'You are the Swarm Lead Synthesizer. Produce a clear, structured, natural final answer.',
          budget
        );
        swarmRec.finalAnswer = synthRes.text;
      } else {
        swarmRec.finalAnswer = `*(Budget limit reached: ${budget.reason} — showing specialist results directly)*\n\n` + specialistDigest;
      }

      if (synthLiveId && typeof window.itachiCompleteStep === 'function') {
        window.itachiCompleteStep(synthLiveId, `✨ Swarm Mission complete (~${budget.tokensUsed} tokens)`, 'done');
      }

      swarmRec.status = 'completed';
      swarmRec.plan = plan;
      swarmRec.budget = {
        tokensUsed: budget.tokensUsed,
        callsUsed: budget.callsUsed,
        maxTokens: budget.maxTokens,
        maxCalls: budget.maxCalls,
        exceeded: budget.exceeded
      };
      swarmRec.updatedAt = Date.now();
      saveSwarmRecord(swarmRec);

      // Auto-learn reusable skill from Swarm mission
      const learned = learnFromMission({
        goal,
        status: 'completed',
        plan,
        trace: swarmRec.specialists.map(s => ({ tool: `swarm_${s.role}` }))
      });

      // Post to chat
      if (chat && Array.isArray(chat.messages) && !opts.silent) {
        const breakdown = swarmRec.specialists
          .map(s => `- ${s.icon} **${s.title}** (${s.ok ? '✓' : '✕'}${s.savedFile ? ` · saved \`${s.savedFile}\`` : ''}): ${s.subgoal}`)
          .join('\n');
        const traceBlock = `\n\n<details>\n<summary>🐝 Multi-Agent Swarm Report (${swarmRec.specialists.length} specialists · ~${budget.tokensUsed} tokens · ${budget.callsUsed} calls)</summary>\n\n${breakdown}${swarmRec.criticNotes ? `\n\n**🛡️ Critic Audit:**\n${swarmRec.criticNotes}` : ''}${learned ? `\n\n**🧠 Auto-Learned Skill:** \`${learned.name}\`` : ''}\n</details>`;
        chat.messages.push({
          role: 'ai',
          text: swarmRec.finalAnswer + traceBlock,
          routeLabel: `Swarm V114 · ${swarmRec.specialists.length} Agents · ~${budget.tokensUsed} tok`,
          modelName: `Itachi Swarm Orchestrator (V114)`,
          swarmId: swarmRec.id,
          status: 'live'
        });
        if (typeof saveState === 'function') saveState();
        if (typeof renderCurrentChat === 'function') renderCurrentChat();
        if (typeof renderRecents === 'function') renderRecents();
        if (loadBudgetCfg().voiceReadout && typeof speakTextWithCharacter === 'function') {
          speakTextWithCharacter(swarmRec.finalAnswer.slice(0, 600));
        }
      }

      return swarmRec;
    } catch (err) {
      swarmRec.status = 'failed';
      swarmRec.error = String((err && err.message) || err);
      swarmRec.updatedAt = Date.now();
      saveSwarmRecord(swarmRec);
      throw err;
    }
  }

  // ==========================================================================
  // 4. EVENT-DRIVEN CONDITION WATCHERS (PROACTIVE TRIGGERS)
  // ==========================================================================
  function loadWatchers() {
    try {
      const arr = safeParse(localStorage.getItem(WATCHERS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveWatchers(list) {
    const clean = Array.isArray(list) ? list.slice(0, 20) : [];
    try { localStorage.setItem(WATCHERS_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  function evaluateCondition(bodyText, op, targetVal, prevHash) {
    const txt = String(bodyText || '');
    const curHash = `${txt.length}:${txt.slice(0, 120)}:${txt.slice(-80)}`;
    if (op === 'changed') {
      return { matched: Boolean(prevHash && prevHash !== curHash), hash: curHash };
    }
    if (op === 'contains') {
      return { matched: txt.toLowerCase().includes(String(targetVal || '').toLowerCase()), hash: curHash };
    }
    if (op === 'not_contains') {
      return { matched: !txt.toLowerCase().includes(String(targetVal || '').toLowerCase()), hash: curHash };
    }
    if (op === 'json_gt' || op === 'json_lt') {
      const parsed = safeParse(txt, null);
      const parts = String(targetVal || '').split(':'); // format: "field.path:threshold"
      const path = (parts[0] || '').trim().split('.').filter(Boolean);
      const threshold = Number(parts[1]);
      if (parsed && path.length && isFinite(threshold)) {
        let cur = parsed;
        for (const k of path) cur = cur && cur[k];
        const num = Number(cur);
        if (isFinite(num)) {
          return { matched: op === 'json_gt' ? num > threshold : num < threshold, hash: curHash };
        }
      }
    }
    return { matched: false, hash: curHash };
  }

  async function runWatcherCheck(watcherId) {
    const list = loadWatchers();
    const w = list.find(x => x && x.id === watcherId);
    if (!w || !w.url) return { ok: false, msg: 'Watcher not found' };
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(w.url)) {
      return { ok: false, msg: 'Watcher URL blocked (public https:// only)' };
    }
    try {
      const fetcher = typeof fetchWithTimeout === 'function' ? (u) => fetchWithTimeout(u, {}, 12000) : fetch;
      const res = await fetcher(w.url);
      const body = await res.text();
      const ev = evaluateCondition(body, w.op || 'changed', w.value || '', w.lastHash || '');
      w.lastHash = ev.hash;
      w.lastCheckedAt = Date.now();
      if (ev.matched) {
        w.triggerCount = (w.triggerCount || 0) + 1;
        w.lastTriggeredAt = Date.now();
        saveWatchers(list);
        toast(`⚡ Watcher triggered: ${w.name}`);
        if (w.missionGoal && window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.startNewMission === 'function') {
          window.ItachiAutonomousAgent.startNewMission(
            `[Watcher Triggered: ${w.name}] ${w.missionGoal}\n\nLatest Data Snippet:\n${body.slice(0, 800)}`,
            { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null }
          );
        }
        return { ok: true, triggered: true, msg: 'Condition matched & mission launched' };
      }
      saveWatchers(list);
      return { ok: true, triggered: false, msg: 'Checked — no trigger' };
    } catch (e) {
      return { ok: false, msg: `Watcher fetch error: ${(e && e.message) || e}` };
    }
  }

  let _watcherTimer = null;
  function startWatcherLoop() {
    if (_watcherTimer || typeof setInterval === 'undefined') return;
    _watcherTimer = setInterval(() => {
      const now = Date.now();
      const list = loadWatchers();
      for (const w of list) {
        if (!w || !w.enabled) continue;
        const intervalMs = Math.max(5, Number(w.intervalMin) || 15) * 60 * 1000;
        if (!w.lastCheckedAt || (now - w.lastCheckedAt) >= intervalMs) {
          runWatcherCheck(w.id);
        }
      }
    }, 60000);
  }

  // ==========================================================================
  // 5. 1-CLICK MISSION REPORT EXPORT (MARKDOWN & STYLED HTML)
  // ==========================================================================
  function buildMissionReportMarkdown(rec) {
    const isSwarm = Array.isArray(rec.specialists);
    const lines = [
      `# ${isSwarm ? 'Itachi Swarm Mission Report (V114)' : 'Itachi Autonomous Mission Report'}`,
      ``,
      `- **Goal:** ${rec.goal || ''}`,
      `- **Status:** ${rec.status || 'completed'}`,
      `- **Date:** ${new Date(rec.updatedAt || Date.now()).toLocaleString()}`,
      rec.budget ? `- **Budget Used:** ~${rec.budget.tokensUsed} tokens (${rec.budget.callsUsed} model calls)` : '',
      ``
    ].filter(x => x !== '');

    if (Array.isArray(rec.plan) && rec.plan.length) {
      lines.push(`## Plan`);
      rec.plan.forEach((p, i) => lines.push(`${i + 1}. ${typeof p === 'string' ? p : `[${p.status}] ${p.title}`}`));
      lines.push('');
    }
    if (isSwarm) {
      lines.push(`## Specialist Contributions`);
      rec.specialists.forEach(s => {
        lines.push(`### ${s.title} (${s.subgoal})`, '', s.output || '', '');
      });
      if (rec.criticNotes) lines.push(`## Critic Audit`, '', rec.criticNotes, '');
    } else if (Array.isArray(rec.trace) && rec.trace.length) {
      lines.push(`## Thought → Action → Observation Trace`);
      rec.trace.forEach(t => {
        lines.push(`- **Step ${t.step}** (\`${t.tool || t.action}\` · ${t.ok === false ? 'FAIL' : 'OK'}): ${t.thought || ''}`);
      });
      lines.push('');
    }
    lines.push(`## Final Output`, '', rec.finalAnswer || '(No final output)', '');
    return lines.join('\n');
  }

  function buildMissionReportHtml(rec) {
    const md = buildMissionReportMarkdown(rec);
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Itachi Mission Report</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:820px;margin:32px auto;padding:0 18px;line-height:1.6;background:#0b0b0f;color:#f4f4f5}h1,h2,h3{color:#fff}pre{background:#14141a;padding:14px;border-radius:12px;overflow:auto;border:1px solid rgba(255,255,255,.1);white-space:pre-wrap}@media(prefers-color-scheme:light){body{background:#fff;color:#09090b}h1,h2,h3{color:#09090b}pre{background:#f7f7f9;border-color:#e4e4e7}}</style></head><body><pre>${esc(md)}</pre></body></html>`;
  }

  function downloadTextFile(filename, content, mime) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }

  // ==========================================================================
  // 6. SWARM & EVOLUTION HUB UI (Dual-Theme Black/White Ready)
  // ==========================================================================
  let _activeTab = 'swarm';

  function ensureSwarmModal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiSwarmModal')) return document.getElementById('itachiSwarmModal');
    const modal = document.createElement('div');
    modal.id = 'itachiSwarmModal';
    modal.className = 'ia-modal-backdrop';
    modal.style.display = 'none';
    modal.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>🐝 Swarm & Evolution Hub (V114)</strong>
            <div style="font-size:11px;opacity:0.72;">Multi-Agent Swarm · Self-Learning Skills · Watchers · Budget</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaSwarmCloseBtn">✕</button>
        </div>
        <div class="ia-tabs" id="iaSwarmTabs">
          <button type="button" class="ia-tab active" data-stab="swarm">🐝 Swarm</button>
          <button type="button" class="ia-tab" data-stab="skills">🧠 Skills</button>
          <button type="button" class="ia-tab" data-stab="watchers">⚡ Watchers</button>
          <button type="button" class="ia-tab" data-stab="budget">🎛️ Budget</button>
        </div>
        <div class="ia-modal-body" id="iaSwarmBody"></div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('iaSwarmCloseBtn')?.addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    modal.querySelectorAll('[data-stab]').forEach(btn => {
      btn.addEventListener('click', () => {
        modal.querySelectorAll('[data-stab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderSwarmHubTab(btn.dataset.stab);
      });
    });
    return modal;
  }

  function startVoiceInputInto(textareaId) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast('Voice recognition is not supported on this browser');
    const rec = new SR();
    rec.lang = 'hi-IN';
    rec.interimResults = false;
    toast('🎙️ Bolna shuru karo...');
    rec.onresult = (ev) => {
      const txt = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
      const el = document.getElementById(textareaId);
      if (el && txt) el.value = (el.value ? el.value + ' ' : '') + txt;
    };
    rec.onerror = () => toast('Voice input cancel ya error hua');
    rec.start();
  }

  function renderSwarmHubTab(tab) {
    if (tab) _activeTab = tab;
    const body = document.getElementById('iaSwarmBody');
    if (!body) return;

    if (_activeTab === 'swarm') {
      const history = loadSwarmHistory();
      const rows = history.length ? history.slice(0, 10).map(h => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div class="ia-mission-goal">${esc(h.goal)}</div>
            <span class="ia-status-pill ia-st-${esc(h.status)}">${esc(h.status)} · ~${(h.budget && h.budget.tokensUsed) || 0} tok</span>
          </div>
          <div style="font-size:11.5px;opacity:0.75;">Agents: ${(h.specialists || []).map(s => `${s.icon} ${s.role}`).join(' · ') || 'none'}</div>
          <div class="ia-mission-btns">
            <button type="button" class="ia-mini-btn ia-mini-primary" data-exp-md="${esc(h.id)}">⬇ Markdown</button>
            <button type="button" class="ia-mini-btn" data-exp-html="${esc(h.id)}">⬇ HTML Report</button>
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi Swarm run nahi hua. Neeche complex goal likhkar parallel specialist team launch karo!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <textarea id="iaSwarmGoalInput" rows="2" placeholder="Complex goal likho (Orchestrator khud Researcher + Coder + Analyst + Critic ko parallel chalayega)..."></textarea>
          <div style="display:flex;gap:8px;">
            <button type="button" class="ia-btn ia-btn-approve" id="iaLaunchSwarmBtn">🐝 Launch Multi-Agent Swarm</button>
            <button type="button" class="ia-mini-btn" id="iaVoiceSwarmBtn" title="Speak goal">🎙️ Speak</button>
          </div>
        </div>
        <div class="ia-section-title">Recent Swarm Missions (${history.length})</div>
        ${rows}
      `;

      document.getElementById('iaVoiceSwarmBtn')?.addEventListener('click', () => startVoiceInputInto('iaSwarmGoalInput'));
      document.getElementById('iaLaunchSwarmBtn')?.addEventListener('click', () => {
        const g = (document.getElementById('iaSwarmGoalInput')?.value || '').trim();
        if (!g) return toast('Pehle Swarm goal likho');
        document.getElementById('itachiSwarmModal').style.display = 'none';
        runSwarmMission(g, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null })
          .catch(e => toast(`Swarm error: ${(e && e.message) || e}`));
      });
      body.querySelectorAll('[data-exp-md]').forEach(b => {
        b.addEventListener('click', () => {
          const rec = loadSwarmHistory().find(x => x.id === b.dataset.expMd);
          if (rec) downloadTextFile(`swarm-report-${rec.id}.md`, buildMissionReportMarkdown(rec), 'text/markdown');
        });
      });
      body.querySelectorAll('[data-exp-html]').forEach(b => {
        b.addEventListener('click', () => {
          const rec = loadSwarmHistory().find(x => x.id === b.dataset.expHtml);
          if (rec) downloadTextFile(`swarm-report-${rec.id}.html`, buildMissionReportHtml(rec), 'text/html');
        });
      });
      return;
    }

    if (_activeTab === 'skills') {
      const skills = loadSkills();
      const rows = skills.length ? skills.map(s => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(s.name)}</strong> <span style="font-size:11px;opacity:0.7;">(${s.autoLearned ? 'Auto-Learned' : 'Custom'} · used ${s.uses || 1}×)</span></div>
            <div class="ia-mission-btns">
              <button type="button" class="ia-mini-btn ia-mini-primary" data-run-skill="${esc(s.id)}">▶ Run</button>
              <button type="button" class="ia-mini-btn ia-mini-danger" data-del-skill="${esc(s.id)}">✕</button>
            </div>
          </div>
          <div style="font-size:11.5px;opacity:0.8;">Steps: ${esc((s.steps || []).join(' → '))}</div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi Learned Skill nahi hai. Jaise hi missions complete honge, agent khud skills seekh kar yahan save karega!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="text" id="iaSkName" placeholder="Skill Name (e.g. Daily Tech News Digest)" />
          <input type="text" id="iaSkSteps" placeholder="Steps separated by > (e.g. search news > summarize > write_file)" />
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaAddSkillBtn">+ Save Playbook Skill</button>
        </div>
        <div class="ia-section-title">Learned & Saved Skills (${skills.length})</div>
        ${rows}
      `;

      document.getElementById('iaAddSkillBtn')?.addEventListener('click', () => {
        const name = (document.getElementById('iaSkName')?.value || '').trim();
        const stepsRaw = (document.getElementById('iaSkSteps')?.value || '').trim();
        if (!name) return toast('Skill name likho');
        const steps = stepsRaw ? stepsRaw.split('>').map(x => x.trim()).filter(Boolean) : [name];
        upsertSkill({ name, triggerHint: name, steps, autoLearned: false });
        toast(`Saved skill: ${name}`);
        renderSwarmHubTab('skills');
      });
      body.querySelectorAll('[data-run-skill]').forEach(b => {
        b.addEventListener('click', () => {
          const sk = loadSkills().find(x => x.id === b.dataset.runSkill);
          if (!sk) return;
          document.getElementById('itachiSwarmModal').style.display = 'none';
          const goal = `Execute saved playbook "${sk.name}" following these steps: ${(sk.steps || []).join(' -> ')}`;
          if (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.startNewMission === 'function') {
            window.ItachiAutonomousAgent.startNewMission(goal, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null });
          }
        });
      });
      body.querySelectorAll('[data-del-skill]').forEach(b => {
        b.addEventListener('click', () => {
          deleteSkill(b.dataset.delSkill);
          renderSwarmHubTab('skills');
        });
      });
      return;
    }

    if (_activeTab === 'watchers') {
      const list = loadWatchers();
      const rows = list.length ? list.map(w => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(w.name)}</strong> <span style="font-size:11px;opacity:0.7;">(every ${w.intervalMin || 15}m · ${esc(w.op)})</span></div>
            <div class="ia-mission-btns">
              <button type="button" class="ia-mini-btn ia-mini-primary" data-chk-w="${esc(w.id)}">Test Now</button>
              <button type="button" class="ia-mini-btn ia-mini-danger" data-del-w="${esc(w.id)}">✕</button>
            </div>
          </div>
          <div style="font-size:11px;opacity:0.75;">URL: ${esc(w.url)} · Triggers: ${w.triggerCount || 0}</div>
        </div>
      `).join('') : '<div class="ia-empty">Koi Condition Watcher active nahi hai. Kisi HTTPS API/page par condition set karo — match hote hi mission khud chalega!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="text" id="iaWName" placeholder="Watcher Name (e.g. Price / API Alert)" />
          <input type="url" id="iaWUrl" placeholder="Public HTTPS URL to watch" />
          <div style="display:flex;gap:6px;">
            <select id="iaWOp" style="flex:1;padding:8px;border-radius:9px;">
              <option value="changed">Content Changed</option>
              <option value="contains">Contains Text</option>
              <option value="not_contains">Does Not Contain</option>
              <option value="json_gt">JSON Field &gt; Number (field:num)</option>
              <option value="json_lt">JSON Field &lt; Number (field:num)</option>
            </select>
            <input type="text" id="iaWVal" placeholder="Match text or field:num" style="flex:1;" />
          </div>
          <input type="text" id="iaWGoal" placeholder="Mission to auto-run when triggered..." />
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaAddWatcherBtn">+ Add Condition Watcher</button>
        </div>
        ${rows}
      `;

      document.getElementById('iaAddWatcherBtn')?.addEventListener('click', () => {
        const name = (document.getElementById('iaWName')?.value || '').trim();
        const url = (document.getElementById('iaWUrl')?.value || '').trim();
        const op = document.getElementById('iaWOp')?.value || 'changed';
        const value = (document.getElementById('iaWVal')?.value || '').trim();
        const missionGoal = (document.getElementById('iaWGoal')?.value || '').trim() || `Summarize alert from ${name}`;
        if (!name || !/^https:\/\//i.test(url)) return toast('Valid watcher name aur https:// URL chahiye');
        const arr = loadWatchers();
        arr.unshift({ id: 'w_' + Date.now(), name, url, op, value, missionGoal, intervalMin: 15, enabled: true, triggerCount: 0 });
        saveWatchers(arr);
        toast(`Watcher added: ${name}`);
        renderSwarmHubTab('watchers');
      });
      body.querySelectorAll('[data-chk-w]').forEach(b => {
        b.addEventListener('click', async () => {
          const res = await runWatcherCheck(b.dataset.chkW);
          toast(res.msg || 'Checked');
          renderSwarmHubTab('watchers');
        });
      });
      body.querySelectorAll('[data-del-w]').forEach(b => {
        b.addEventListener('click', () => {
          saveWatchers(loadWatchers().filter(x => x.id !== b.dataset.delW));
          renderSwarmHubTab('watchers');
        });
      });
      return;
    }

    if (_activeTab === 'budget') {
      const cfg = loadBudgetCfg();
      body.innerHTML = `
        <div class="ia-section-title">Per-Mission Token & Quota Guardrails</div>
        <div class="ia-launch-box">
          <label style="font-size:12px;">Max Estimated Tokens per Swarm/Mission:
            <input type="number" id="iaMaxTokInput" value="${cfg.maxTokensPerRun}" min="4000" max="200000" step="2000" />
          </label>
          <label style="font-size:12px;">Max Model API Calls per Run:
            <input type="number" id="iaMaxCallsInput" value="${cfg.maxCallsPerRun}" min="3" max="60" />
          </label>
        </div>
        <label class="ia-toggle-row">
          <span><strong>Auto-Learn Reusable Skills</strong> (har successful mission se playbook seekhe)</span>
          <input type="checkbox" id="iaAutoLearnToggle" ${cfg.autoLearnSkills ? 'checked' : ''} />
        </label>
        <label class="ia-toggle-row">
          <span><strong>Voice Summary Readout</strong> (Swarm complete hone par result sunaye)</span>
          <input type="checkbox" id="iaVoiceReadoutToggle" ${cfg.voiceReadout ? 'checked' : ''} />
        </label>
        <button type="button" class="ia-btn ia-btn-approve" id="iaSaveBudgetBtn">Save Guardrails</button>
      `;
      document.getElementById('iaSaveBudgetBtn')?.addEventListener('click', () => {
        saveBudgetCfg({
          maxTokensPerRun: Number(document.getElementById('iaMaxTokInput')?.value) || 40000,
          maxCallsPerRun: Number(document.getElementById('iaMaxCallsInput')?.value) || 20,
          autoLearnSkills: !!document.getElementById('iaAutoLearnToggle')?.checked,
          voiceReadout: !!document.getElementById('iaVoiceReadoutToggle')?.checked
        });
        toast('V114 Budget & Evolution settings saved');
      });
    }
  }

  function openSwarmHub(tab = 'swarm') {
    const m = ensureSwarmModal();
    if (!m) return;
    m.style.display = 'flex';
    m.querySelectorAll('[data-stab]').forEach(b => b.classList.toggle('active', b.dataset.stab === tab));
    renderSwarmHubTab(tab);
  }

  // Register V114 Swarm & Skill tools onto NEXA_TOOLS so single agents can also spawn swarms or save skills!
  function registerV85Tools() {
    if (typeof NEXA_TOOLS === 'undefined') return;
    NEXA_TOOLS.save_skill = function (args) {
      const sk = upsertSkill({
        name: args && args.name,
        triggerHint: (args && args.triggerHint) || (args && args.name),
        steps: Array.isArray(args && args.steps) ? args.steps : [],
        tools: Array.isArray(args && args.tools) ? args.tools : [],
        autoLearned: false
      });
      return sk ? { ok: true, msg: `saved skill: ${sk.name}`, data: JSON.stringify(sk) } : { ok: false, msg: 'skill name required' };
    };
    NEXA_TOOLS.list_skills = function () {
      const list = loadSkills();
      return { ok: true, msg: `${list.length} skill(s)`, data: list.map((s, i) => `${i + 1}. ${s.name} (${(s.steps || []).join(' -> ')})`).join('\n') || 'No saved skills yet.' };
    };
  }

  // Expose Public API
  window.ItachiSwarmEvolution = {
    version: 'V114',
    runSwarmMission,
    openSwarmHub,
    loadSkills,
    upsertSkill,
    deleteSkill,
    matchRelevantSkills,
    learnFromMission,
    loadWatchers,
    saveWatchers,
    evaluateCondition,
    runWatcherCheck,
    loadBudgetCfg,
    saveBudgetCfg,
    createBudgetTracker,
    buildMissionReportMarkdown,
    buildMissionReportHtml,
    loadSwarmHistory,
    registerV85Tools
  };

  registerV85Tools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerV85Tools();
      startWatcherLoop();
      document.getElementById('openSwarmHubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openSwarmHub('swarm');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

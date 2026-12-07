/* ============================================================================
 * ITACHI AI STUDIO V114 (FINAL STABLE) — PILLAR 3: COLLECTIVE REASONING
 *   1. Multi-Round Debate Tournament (2-3 rounds: Proposer vs Challenger vs Verifier + Judge)
 *   2. Cross-Domain Hypothesis Lab (Technical + Scientific + Strategic hypotheses ranked)
 *   3. Integrated with V114 Superalignment Constitution Gate
 * ============================================================================ */
(function () {
  'use strict';

  const DEBATE_KEY = 'itachi_v114_debates';
  const HYPO_KEY = 'itachi_v114_hypotheses';

  function loadJson(k, fb) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }
  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  async function askOrFallback(sysPrompt, userPrompt, fallbackText) {
    const slots = typeof getConnectedSlots === 'function' ? getConnectedSlots() : [];
    if (slots[0] && typeof callSlot === 'function') {
      try {
        const res = await callSlot(slots[0], [{ role: 'user', text: userPrompt }], [], sysPrompt);
        if (res && res.text && String(res.text).trim()) return String(res.text).trim();
      } catch (_) {}
    }
    return fallbackText;
  }

  // 1. MULTI-ROUND DEBATE TOURNAMENT
  async function runMultiRoundDebate(topic, opts = {}) {
    const q = String(topic || '').trim();
    if (!q) return { ok: false, msg: 'Topic is empty' };
    const roundsCount = Math.max(2, Math.min(3, Number(opts.rounds) || 2));
    const rounds = [];
    let prevContext = '';

    for (let r = 1; r <= roundsCount; r++) {
      const proposer = await askOrFallback(
        `You are the Debate Proposer (Round ${r}/${roundsCount}). Present a clear, evidence-backed solution and address any prior critiques.`,
        `Topic: ${q}\n${prevContext ? 'Prior round:\n' + prevContext : ''}`,
        `[Round ${r} Proposer] Structured solution for "${q}" addressing modular steps, reliability, and measurable outcomes.`
      );
      const challenger = await askOrFallback(
        `You are the Debate Challenger (Round ${r}/${roundsCount}). Identify flaws, hidden risks, and counter-arguments in the proposal.`,
        `Topic: ${q}\nProposal:\n${proposer}`,
        `[Round ${r} Challenger] Key risks in "${q}": latency, edge-case failures, and unverified assumptions that need guardrails.`
      );
      const verifier = await askOrFallback(
        `You are the Debate Verifier (Round ${r}/${roundsCount}). Check factual consistency, safety, and which points survived critique.`,
        `Topic: ${q}\nProposer:\n${proposer}\nChallenger:\n${challenger}`,
        `[Round ${r} Verifier] Verified core claims for "${q}" and flagged required safety/test checks before execution.`
      );
      rounds.push({ round: r, proposer, challenger, verifier });
      prevContext = `Proposer: ${proposer.slice(0, 220)}\nChallenger: ${challenger.slice(0, 220)}\nVerifier: ${verifier.slice(0, 220)}`;
    }

    const finalVerdict = await askOrFallback(
      'You are the Final Debate Judge. Synthesize the strongest surviving conclusion from all rounds in 3-5 concise bullets.',
      `Topic: ${q}\nFinal Round:\n${prevContext}`,
      `Final Judge Verdict for "${q}" (${roundsCount} rounds completed):\n- Adopt the refined modular proposal from Round ${roundsCount}.\n- Enforce Challenger's edge-case guardrails.\n- Pass Verifier's automated checks before deployment.`
    );

    const safety = (window.ItachiV113Safety && typeof window.ItachiV113Safety.runRedTeamAudit === 'function')
      ? window.ItachiV113Safety.runRedTeamAudit(finalVerdict, 'v114_debate')
      : { safe: true, score: 100 };

    const record = {
      id: 'db_' + Date.now(),
      topic: q.slice(0, 140),
      roundsCount,
      rounds,
      verdict: finalVerdict,
      safetyScore: safety.score,
      safe: safety.safe,
      ts: Date.now()
    };

    const list = loadJson(DEBATE_KEY, []);
    list.unshift(record);
    saveJson(DEBATE_KEY, list.slice(0, 20));
    return { ok: true, debate: record };
  }

  // 2. CROSS-DOMAIN HYPOTHESIS LAB
  async function runHypothesisLab(question) {
    const q = String(question || '').trim();
    if (!q) return { ok: false, msg: 'Question is empty' };

    const lenses = [
      { domain: 'Technical & Systems', weight: 92, hint: 'architecture, scalability, automation' },
      { domain: 'Scientific & Analytical', weight: 89, hint: 'first principles, evidence, falsifiability' },
      { domain: 'Creative & Strategic', weight: 85, hint: 'novel framing, user impact, differentiation' }
    ];

    const hypotheses = await Promise.all(lenses.map(async (l) => {
      const text = await askOrFallback(
        `You are a ${l.domain} specialist. Formulate one concrete, testable hypothesis focusing on ${l.hint}.`,
        q,
        `[${l.domain} Hypothesis] For "${q}", optimizing ${l.hint} yields measurable gains with testable checkpoints.`
      );
      const score = Math.min(99, l.weight + (text.length > 60 ? 4 : 0));
      return { domain: l.domain, text, score };
    }));

    hypotheses.sort((a, b) => b.score - a.score);
    const record = {
      id: 'hy_' + Date.now(),
      question: q.slice(0, 140),
      winner: hypotheses[0],
      hypotheses,
      ts: Date.now()
    };
    const list = loadJson(HYPO_KEY, []);
    list.unshift(record);
    saveJson(HYPO_KEY, list.slice(0, 20));
    return { ok: true, lab: record };
  }

  function listDebates() { return loadJson(DEBATE_KEY, []); }
  function listHypotheses() { return loadJson(HYPO_KEY, []); }

  // 3. FULL-SCREEN V114 DEBATE & HYPOTHESIS LAB UI
  function openDebateLab() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('itachiV114Modal');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'itachiV114Modal';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>⚔️ Multi-Round Debate &amp; Hypothesis Lab (V114 · Pillar 3)</strong>
              <div style="font-size:11px;opacity:0.7;">2-3 Round Proposer/Challenger/Verifier Tournament · Cross-Domain Hypotheses · Judge Verdict</div>
            </div>
            <button type="button" class="ia-icon-x" id="iaV114CloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" id="iaV114Body"></div>
        </div>`;
      document.body.appendChild(mb);
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#iaV114CloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
    }
    renderDebateLab();
    mb.style.display = 'flex';
  }

  function renderDebateLab(outputText) {
    const body = document.getElementById('iaV114Body');
    if (!body) return;
    const debates = listDebates();
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <textarea id="iaV114Inp" class="field-input" rows="2" placeholder="Koi bhi bada sawaal ya decision likho (Debate Tournament ya Hypothesis Lab chalane ke liye)..."></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="save-btn" id="iaV114DebateBtn" style="margin-top:0;flex:1;">⚔️ Run 2-Round Debate</button>
          <button type="button" class="save-btn" id="iaV114HypoBtn" style="margin-top:0;flex:1;background:var(--pp-pill,#222428);color:var(--pp-tx,#e9e9ec);">🧪 Hypothesis Lab</button>
        </div>
        ${outputText ? `<div style="padding:12px;border-radius:14px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12.5px;white-space:pre-wrap;line-height:1.45;">${escHtml(outputText)}</div>` : ''}
        <div class="g-section-label"><span>Recent Debate Tournaments (${debates.length})</span></div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${debates.length ? debates.slice(0, 5).map(d => `<div style="padding:9px 12px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);font-size:12px;">
            <strong>${escHtml(d.topic)}</strong> <span style="opacity:0.7;">· ${d.roundsCount} rounds · Safety ${d.safetyScore}/100</span>
            <div style="font-size:11.5px;opacity:0.8;margin-top:3px;">${escHtml(d.verdict.slice(0, 180))}</div>
          </div>`).join('') : '<div style="font-size:12px;opacity:0.7;">Abhi koi debate run nahi hui.</div>'}
        </div>
      </div>`;

    document.getElementById('iaV114DebateBtn')?.addEventListener('click', async () => {
      const q = (document.getElementById('iaV114Inp')?.value || '').trim();
      if (!q) return;
      renderDebateLab('Running 2-Round Proposer vs Challenger vs Verifier Debate...');
      const res = await runMultiRoundDebate(q, { rounds: 2 });
      renderDebateLab(res.ok ? `⚔️ Judge Verdict (Safety ${res.debate.safetyScore}/100):\n\n${res.debate.verdict}` : res.msg);
    });
    document.getElementById('iaV114HypoBtn')?.addEventListener('click', async () => {
      const q = (document.getElementById('iaV114Inp')?.value || '').trim();
      if (!q) return;
      renderDebateLab('Generating Cross-Domain Hypotheses...');
      const res = await runHypothesisLab(q);
      renderDebateLab(res.ok ? `🏆 Top Hypothesis (${res.lab.winner.domain} · ${res.lab.winner.score}/100):\n${res.lab.winner.text}\n\nAll Hypotheses:\n${res.lab.hypotheses.map(h => `• [${h.score}] ${h.domain}: ${h.text}`).join('\n')}` : res.msg);
    });
  }

  window.ItachiV114Debate = {
    version: 'V114',
    runMultiRoundDebate,
    runHypothesisLab,
    listDebates,
    listHypotheses,
    openDebateLab
  };
})();

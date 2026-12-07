/* ============================================================================
 * ITACHI AI STUDIO V114 — INTERNET OF AGENTS (A2A) + SHARED KNOWLEDGE GRAPH + DYNAMIC DAG
 *   1. Agent-to-Agent (A2A) Protocol Client & Local Agent Card Generator
 *      (Discovery via /.well-known/agent-card.json + JSON-RPC 2.0 message/send)
 *   2. Shared Knowledge / Context Graph (Typed Nodes, Directed Edges, 2-Hop Traversal, SVG View)
 *   3. Dynamic DAG Mission Orchestrator (Dependency-Aware Wave Execution + Recovery)
 * ============================================================================ */
(function () {
  'use strict';

  const A2A_AGENTS_KEY = 'itachi_v86_a2a_agents_v1';
  const GRAPH_KEY = 'itachi_v86_context_graph_v1';
  const DAGS_KEY = 'itachi_v86_dag_runs_v1';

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
  // 1. SHARED KNOWLEDGE / CONTEXT GRAPH (Multi-Agent Shared Truth + Provenance)
  // ==========================================================================
  function loadGraph() {
    try {
      const g = safeParse(localStorage.getItem(GRAPH_KEY) || 'null', null);
      if (g && Array.isArray(g.nodes) && Array.isArray(g.edges)) return g;
    } catch (_) {}
    return {
      nodes: [
        { id: 'itachi_studio', label: 'Itachi AI Studio', type: 'project', notes: 'Modular Autonomous + Swarm + A2A PWA (V114)', source: 'system', updatedAt: Date.now() }
      ],
      edges: []
    };
  }

  function saveGraph(g) {
    const clean = {
      nodes: (Array.isArray(g.nodes) ? g.nodes : []).slice(0, 200),
      edges: (Array.isArray(g.edges) ? g.edges : []).slice(0, 400)
    };
    try { localStorage.setItem(GRAPH_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  function slugId(label) {
    return String(label || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || ('node_' + Date.now());
  }

  function addGraphNode({ id, label, type = 'concept', notes = '', source = 'agent' }) {
    const cleanLabel = String(label || id || '').trim().slice(0, 80);
    if (!cleanLabel) return null;
    const nid = slugId(id || cleanLabel);
    const g = loadGraph();
    const idx = g.nodes.findIndex(n => n.id === nid);
    const rec = {
      id: nid,
      label: cleanLabel,
      type: ['person', 'project', 'concept', 'file', 'agent', 'fact'].includes(type) ? type : 'concept',
      notes: String(notes || '').slice(0, 300),
      source: String(source || 'agent').slice(0, 60),
      updatedAt: Date.now()
    };
    if (idx >= 0) g.nodes[idx] = Object.assign({}, g.nodes[idx], rec);
    else g.nodes.unshift(rec);
    saveGraph(g);
    return rec;
  }

  function addGraphEdge({ from, relation, to, source = 'agent', confidence = 1.0 }) {
    const g = loadGraph();
    const resolveNodeId = (ref) => {
      const raw = String(ref || '').trim();
      const s = slugId(raw);
      const hit = g.nodes.find(n => n.id === raw || n.id === s || n.label.toLowerCase() === raw.toLowerCase());
      return hit ? hit.id : s;
    };
    const fId = resolveNodeId(from);
    const tId = resolveNodeId(to);
    const rel = String(relation || 'related_to').trim().toLowerCase().replace(/\s+/g, '_').slice(0, 40);
    if (!fId || !tId || fId === tId) return null;
    if (!g.nodes.some(n => n.id === fId)) {
      g.nodes.push({ id: fId, label: String(from).slice(0, 80), type: 'concept', notes: '', source, updatedAt: Date.now() });
    }
    if (!g.nodes.some(n => n.id === tId)) {
      g.nodes.push({ id: tId, label: String(to).slice(0, 80), type: 'concept', notes: '', source, updatedAt: Date.now() });
    }
    const eid = `${fId}__${rel}__${tId}`;
    const idx = g.edges.findIndex(e => e.id === eid);
    const edge = { id: eid, from: fId, relation: rel, to: tId, source: String(source || 'agent').slice(0, 60), confidence: Number(confidence) || 1, updatedAt: Date.now() };
    if (idx >= 0) g.edges[idx] = edge;
    else g.edges.unshift(edge);
    saveGraph(g);
    return edge;
  }

  function queryGraph(queryText, maxHops = 2) {
    const g = loadGraph();
    const q = String(queryText || '').trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(w => w.length >= 2);
    if (!tokens.length) {
      return { nodes: g.nodes.slice(0, 15), edges: g.edges.slice(0, 20) };
    }

    const matchedIds = new Set();
    for (const n of g.nodes) {
      const hay = `${n.id} ${n.label} ${n.type} ${n.notes}`.toLowerCase();
      if (tokens.some(t => hay.includes(t))) matchedIds.add(n.id);
    }

    // Expand N hops through connected edges
    let frontier = new Set(matchedIds);
    for (let h = 0; h < Math.max(1, Math.min(3, maxHops)); h++) {
      const next = new Set();
      for (const e of g.edges) {
        if (frontier.has(e.from) && !matchedIds.has(e.to)) { matchedIds.add(e.to); next.add(e.to); }
        if (frontier.has(e.to) && !matchedIds.has(e.from)) { matchedIds.add(e.from); next.add(e.from); }
      }
      frontier = next;
      if (!frontier.size) break;
    }

    const nodes = g.nodes.filter(n => matchedIds.has(n.id));
    const edges = g.edges.filter(e => matchedIds.has(e.from) && matchedIds.has(e.to));
    return { nodes, edges };
  }

  function formatGraphContext(queryText) {
    const res = queryGraph(queryText, 2);
    if (!res.nodes.length) return '';
    const nodeMap = Object.fromEntries(res.nodes.map(n => [n.id, n]));
    const nLines = res.nodes.slice(0, 10).map(n => `- [${n.type}] ${n.label}${n.notes ? ': ' + n.notes : ''}`);
    const eLines = res.edges.slice(0, 12).map(e => `- ${(nodeMap[e.from]?.label || e.from)} --[${e.relation}]--> ${(nodeMap[e.to]?.label || e.to)} (src: ${e.source})`);
    return `Nodes:\n${nLines.join('\n')}` + (eLines.length ? `\nRelationships:\n${eLines.join('\n')}` : '');
  }

  // ==========================================================================
  // 2. AGENT-TO-AGENT (A2A) PROTOCOL CLIENT & LOCAL AGENT CARD
  // ==========================================================================
  function loadA2AAgents() {
    try {
      const arr = safeParse(localStorage.getItem(A2A_AGENTS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveA2AAgents(list) {
    const clean = Array.isArray(list) ? list.slice(0, 30) : [];
    try { localStorage.setItem(A2A_AGENTS_KEY, JSON.stringify(clean)); } catch (_) {}
    return clean;
  }

  function buildLocalAgentCard(publicOrigin) {
    const origin = String(publicOrigin || (typeof location !== 'undefined' && /^https?:/.test(location.origin) ? location.origin + location.pathname.replace(/\/[^/]*$/, '') : 'https://your-username.github.io/itachi-ai-studio')).replace(/\/+$/, '');
    const skills = (window.ItachiSwarmEvolution && typeof window.ItachiSwarmEvolution.loadSkills === 'function')
      ? window.ItachiSwarmEvolution.loadSkills().slice(0, 10).map(s => ({ id: s.id, name: s.name, description: (s.steps || []).join(' -> ') }))
      : [];
    return {
      protocolVersion: '1.0',
      name: 'Itachi AI Studio Agent',
      description: 'Autonomous, Multi-Agent Swarm & Knowledge-Graph PWA Agent (V114)',
      url: origin,
      version: '86.0.0',
      capabilities: {
        streaming: false,
        pushNotifications: false,
        stateTransitionHistory: true
      },
      defaultInputModes: ['text/plain'],
      defaultOutputModes: ['text/plain', 'text/markdown'],
      skills: [
        { id: 'autonomous_mission', name: 'Autonomous Mission Runner', description: 'Multi-step Thought->Action->Observation planning with sandboxed tools & safety checkpoints' },
        { id: 'swarm_orchestrator', name: 'Multi-Agent Swarm', description: 'Parallel Researcher + Coder + Analyst + Critic orchestration' },
        { id: 'dag_orchestrator', name: 'Dynamic DAG Execution', description: 'Dependency-aware wave execution across local and remote A2A agents' },
        ...skills
      ]
    };
  }

  async function discoverA2AAgent(rawBaseUrl, authHeader = '', authValue = '') {
    const base = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
    if (!base) return { ok: false, msg: 'Remote agent base URL required' };
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(base)) {
      return { ok: false, msg: 'URL blocked by safety guard (public https:// URLs only)' };
    }

    const candidates = base.endsWith('.json')
      ? [base]
      : [`${base}/.well-known/agent-card.json`, `${base}/.well-known/agent.json`];

    const headers = { Accept: 'application/json' };
    if (authHeader && authValue) headers[authHeader] = authValue;

    let card = null;
    let cardUrl = '';
    let lastErr = '';
    for (const u of candidates) {
      try {
        const fetcher = typeof fetchWithTimeout === 'function' ? (url, o) => fetchWithTimeout(url, o, 12000) : fetch;
        const res = await fetcher(u, { method: 'GET', headers });
        if (!res.ok) { lastErr = `HTTP ${res.status}`; continue; }
        const json = await res.json();
        if (json && typeof json === 'object' && (json.name || json.url || json.skills)) {
          card = json;
          cardUrl = u;
          break;
        }
      } catch (e) {
        lastErr = (e && e.message) || String(e);
      }
    }

    if (!card) return { ok: false, msg: `Could not fetch A2A Agent Card (${lastErr || 'not found'})` };

    const record = {
      id: 'a2a_' + slugId(card.name || base),
      name: String(card.name || 'Remote A2A Agent').slice(0, 80),
      description: String(card.description || '').slice(0, 220),
      endpoint: String(card.url || base).replace(/\/+$/, ''),
      cardUrl,
      version: String(card.version || card.protocolVersion || '1.0'),
      skills: Array.isArray(card.skills) ? card.skills.slice(0, 12).map(s => ({ id: s.id || s.name, name: s.name || s.id, description: s.description || '' })) : [],
      authHeader: String(authHeader || ''),
      authValue: String(authValue || ''),
      discoveredAt: Date.now()
    };

    const list = loadA2AAgents().filter(a => a.id !== record.id);
    list.unshift(record);
    saveA2AAgents(list);

    // Sync discovered agent into Shared Knowledge Graph
    addGraphNode({ id: record.id, label: record.name, type: 'agent', notes: record.description || record.endpoint, source: 'a2a_discovery' });
    addGraphEdge({ from: 'itachi_studio', relation: 'connected_a2a', to: record.id, source: 'a2a_discovery' });

    return { ok: true, msg: `Discovered A2A agent: ${record.name}`, agent: record, data: JSON.stringify(record, null, 2).slice(0, 2800) };
  }

  async function delegateA2ATask(agentSelector, taskText, opts = {}) {
    const query = String(agentSelector || '').trim();
    const text = String(taskText || '').trim();
    if (!query || !text) return { ok: false, msg: 'Provide agentName/URL and task text' };

    const list = loadA2AAgents();
    let agent = list.find(a => a.id === query || a.name.toLowerCase() === query.toLowerCase() || a.endpoint === query);
    let endpoint = agent ? agent.endpoint : ( /^https:\/\//i.test(query) ? query : '' );
    if (!endpoint) return { ok: false, msg: `A2A agent "${query}" not found. Discover it first or pass an https:// endpoint.` };
    if (typeof isBlockedUrl === 'function' && isBlockedUrl(endpoint)) {
      return { ok: false, msg: 'Endpoint blocked by safety guard (public https:// only)' };
    }

    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (agent && agent.authHeader && agent.authValue) headers[agent.authHeader] = agent.authValue;

    const rpcBody = {
      jsonrpc: '2.0',
      id: 'itachi_a2a_' + Date.now(),
      method: 'message/send',
      params: {
        message: {
          role: 'user',
          messageId: 'msg_' + Date.now(),
          parts: [{ kind: 'text', text }]
        },
        metadata: { source: 'Itachi AI Studio V114' }
      }
    };

    try {
      const fetcher = typeof fetchWithTimeout === 'function' ? (u, o) => fetchWithTimeout(u, o, 25000) : fetch;
      const res = await fetcher(endpoint, { method: 'POST', headers, body: JSON.stringify(rpcBody) });
      const raw = await res.text();
      const parsed = safeParse(raw, null);
      if (!res.ok) {
        return { ok: false, msg: `Remote A2A HTTP ${res.status}`, data: raw.slice(0, 1200) };
      }
      if (parsed && parsed.error) {
        return { ok: false, msg: `A2A RPC Error: ${parsed.error.message || parsed.error.code}` };
      }

      // Extract text from standard A2A Task / Artifacts / Message parts
      let extracted = '';
      const result = parsed && parsed.result ? parsed.result : parsed;
      if (result) {
        const parts = [];
        if (Array.isArray(result.artifacts)) {
          result.artifacts.forEach(art => (art.parts || []).forEach(p => { if (p && p.text) parts.push(p.text); }));
        }
        if (result.status && result.status.message && Array.isArray(result.status.message.parts)) {
          result.status.message.parts.forEach(p => { if (p && p.text) parts.push(p.text); });
        }
        if (Array.isArray(result.parts)) {
          result.parts.forEach(p => { if (p && p.text) parts.push(p.text); });
        }
        if (typeof result.text === 'string') parts.push(result.text);
        extracted = parts.join('\n\n').trim() || JSON.stringify(result, null, 2);
      } else {
        extracted = raw;
      }

      return {
        ok: true,
        msg: `A2A task completed by ${agent ? agent.name : endpoint}`,
        data: extracted.slice(0, 3500)
      };
    } catch (e) {
      return { ok: false, msg: `A2A delegation failed: ${(e && e.message) || e}` };
    }
  }

  // ==========================================================================
  // 3. DYNAMIC DAG MISSION ORCHESTRATOR (Topological Waves + Dependency Handoff)
  // ==========================================================================
  function loadDagRuns() {
    try {
      const arr = safeParse(localStorage.getItem(DAGS_KEY) || '[]', []);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveDagRun(run) {
    const list = loadDagRuns().filter(x => x && x.id !== run.id);
    list.unshift(run);
    try { localStorage.setItem(DAGS_KEY, JSON.stringify(list.slice(0, 20))); } catch (_) {}
    return run;
  }

  function hasDagCycle(nodes) {
    const map = new Map(nodes.map(n => [n.id, n]));
    const stateMap = new Map(); // 0=unvisited, 1=visiting, 2=visited
    function dfs(id) {
      const st = stateMap.get(id) || 0;
      if (st === 1) return true;
      if (st === 2) return false;
      stateMap.set(id, 1);
      const node = map.get(id);
      for (const dep of (node && node.dependsOn) || []) {
        if (map.has(dep) && dfs(dep)) return true;
      }
      stateMap.set(id, 2);
      return false;
    }
    for (const n of nodes) if (dfs(n.id)) return true;
    return false;
  }

  async function runDagMission(goalText, opts = {}) {
    const goal = String(goalText || '').trim();
    if (!goal) throw new Error('DAG mission goal required');

    const targets = opts.targets || (typeof getConnectedSlots === 'function' ? getConnectedSlots() : []);
    const chat = opts.chat || (typeof getCurrentChat === 'function' ? getCurrentChat() : null);
    const Sw = window.ItachiSwarmEvolution;
    const budget = Sw ? Sw.createBudgetTracker(opts.budget) : { maxTokens: 40000, maxCalls: 20, tokensUsed: 0, callsUsed: 0, exceeded: false };

    const callModel = async (prompt, sys) => {
      if (budget.callsUsed >= budget.maxCalls || budget.tokensUsed >= budget.maxTokens) {
        budget.exceeded = true;
        throw new Error('DAG budget cap reached');
      }
      const slots = targets.slice();
      if (!slots.length) throw new Error('No connected AI model slots');
      let lastErr = null;
      for (const slot of slots) {
        try {
          const r = await callSlot(slot, [{ role: 'user', text: prompt }], [], sys);
          if (r && r.text && r.text.trim()) {
            const out = r.text.trim();
            budget.callsUsed += 1;
            budget.tokensUsed += Math.ceil((prompt.length + sys.length + out.length) / 4);
            return out;
          }
        } catch (e) { lastErr = e; }
      }
      throw lastErr || new Error('All slots failed');
    };

    const parseJson = (raw) => {
      const s = String(raw || '').trim();
      try { return JSON.parse(s); } catch (_) {}
      const a = s.indexOf('{'), b = s.lastIndexOf('}');
      if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (_) {} }
      return null;
    };

    const graphCtx = formatGraphContext(goal);
    const dagRun = {
      id: 'dag_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      goal,
      status: 'running',
      nodes: [],
      waves: 0,
      finalAnswer: '',
      budget: { tokensUsed: 0, callsUsed: 0 },
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    let liveId = typeof window.itachiLiveStep === 'function'
      ? window.itachiLiveStep(`🔀 Dynamic DAG Planner: Building dependency graph for "${goal.slice(0, 40)}"...`, 'running')
      : null;

    // 1. Plan DAG nodes with dependencies
    let plannedNodes = [
      { id: 'n1', role: 'researcher', title: 'Gather facts & constraints', dependsOn: [] },
      { id: 'n2', role: 'analyst', title: 'Evaluate structure & trade-offs', dependsOn: ['n1'] },
      { id: 'n3', role: 'coder', title: 'Produce concrete solution', dependsOn: ['n1', 'n2'] }
    ];

    try {
      const planPrompt = [
        `GOAL: "${goal}"`,
        graphCtx ? `\nSHARED KNOWLEDGE GRAPH CONTEXT:\n${graphCtx}\n` : '',
        `Design a Directed Acyclic Graph (DAG) of 3 to 5 subtasks with explicit dependencies.`,
        `Return STRICT JSON ONLY:`,
        `{"nodes":[{"id":"n1","role":"researcher|coder|analyst|critic","title":"concise subtask","dependsOn":[]}]}`
      ].join('\n');
      const rawPlan = await callModel(planPrompt, 'You are a Dynamic DAG Architect. Return strict JSON only.');
      const parsed = parseJson(rawPlan);
      if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length >= 2) {
        const candidate = parsed.nodes.slice(0, 6).map((n, idx) => ({
          id: String(n.id || `n${idx + 1}`).replace(/[^a-z0-9_]/gi, ''),
          role: String(n.role || 'researcher').toLowerCase(),
          title: String(n.title || `Subtask ${idx + 1}`).slice(0, 140),
          dependsOn: Array.isArray(n.dependsOn) ? n.dependsOn.map(String) : []
        }));
        if (!hasDagCycle(candidate)) plannedNodes = candidate;
      }
    } catch (_) {}

    dagRun.nodes = plannedNodes.map(n => ({ ...n, status: 'pending', output: '', wave: 0 }));
    saveDagRun(dagRun);
    if (liveId && typeof window.itachiCompleteStep === 'function') {
      window.itachiCompleteStep(liveId, `🔀 DAG planned: ${dagRun.nodes.length} nodes`, 'done');
    }

    // 2. Execute Topological Waves until all nodes done/blocked
    const nodeMap = new Map(dagRun.nodes.map(n => [n.id, n]));
    let wave = 0;
    while (wave < 8 && !budget.exceeded) {
      const ready = dagRun.nodes.filter(n =>
        n.status === 'pending' &&
        (n.dependsOn || []).every(depId => !nodeMap.has(depId) || nodeMap.get(depId).status === 'done')
      );
      if (!ready.length) break;
      wave += 1;
      dagRun.waves = wave;

      const wLive = typeof window.itachiLiveStep === 'function'
        ? window.itachiLiveStep(`🌊 DAG Wave ${wave}: Running ${ready.map(n => n.id).join(' + ')} in parallel...`, 'running')
        : null;

      await Promise.allSettled(ready.map(async (node) => {
        node.status = 'running';
        node.wave = wave;
        const upstreamTxt = (node.dependsOn || [])
          .map(depId => nodeMap.get(depId))
          .filter(Boolean)
          .map(u => `[Upstream ${u.id} · ${u.title}]:\n${String(u.output || '').slice(0, 1200)}`)
          .join('\n\n');

        try {
          const p = [
            `OVERALL GOAL: "${goal}"`,
            `YOUR DAG NODE: ${node.id} (${node.role}) — ${node.title}`,
            graphCtx ? `\nSHARED GRAPH CONTEXT:\n${graphCtx}` : '',
            upstreamTxt ? `\nUPSTREAM DEPENDENCY OUTPUTS:\n${upstreamTxt}` : '',
            `\nComplete this node cleanly and concretely in the user's language.`
          ].join('\n');
          node.output = await callModel(p, `You are the ${node.role} specialist executing node ${node.id} in a Dynamic DAG.`);
          node.status = 'done';
        } catch (err) {
          node.status = 'failed';
          node.output = `Error: ${(err && err.message) || err}`;
        }
      }));

      if (wLive && typeof window.itachiCompleteStep === 'function') {
        const okCnt = ready.filter(n => n.status === 'done').length;
        window.itachiCompleteStep(wLive, `🌊 DAG Wave ${wave} done (${okCnt}/${ready.length} OK)`, okCnt ? 'done' : 'error');
      }
      saveDagRun(dagRun);
    }

    // 3. Final Synthesis
    const allOutputs = dagRun.nodes
      .map(n => `### Wave ${n.wave} · ${n.id} (${n.role}) — ${n.title} [${n.status}]\n${String(n.output || '').slice(0, 1500)}`)
      .join('\n\n');

    try {
      if (!budget.exceeded) {
        dagRun.finalAnswer = await callModel(
          `Goal: "${goal}"\n\nDAG Node Outputs:\n${allOutputs}\n\nSynthesize one clear, complete final answer in the user's language.`,
          'You are the DAG Mission Synthesizer. Merge all dependency wave outputs cleanly.'
        );
      } else {
        dagRun.finalAnswer = allOutputs;
      }
    } catch {
      dagRun.finalAnswer = allOutputs;
    }

    dagRun.status = 'completed';
    dagRun.budget = { tokensUsed: budget.tokensUsed, callsUsed: budget.callsUsed };
    dagRun.updatedAt = Date.now();
    saveDagRun(dagRun);

    // Record completed DAG mission in Shared Knowledge Graph
    const mNode = addGraphNode({ label: goal.slice(0, 60), type: 'project', notes: `DAG (${dagRun.nodes.length} nodes, ${dagRun.waves} waves)`, source: 'dag_orchestrator' });
    if (mNode) addGraphEdge({ from: 'itachi_studio', relation: 'completed_dag', to: mNode.id, source: 'dag_orchestrator' });

    if (chat && Array.isArray(chat.messages) && !opts.silent) {
      const nodeList = dagRun.nodes.map(n => `- **Wave ${n.wave} · \`${n.id}\`** (${n.role}${n.dependsOn.length ? ` ← ${n.dependsOn.join(',')}` : ''}) ${n.status === 'done' ? '✅' : '⚠️'} ${n.title}`).join('\n');
      chat.messages.push({
        role: 'ai',
        text: `${dagRun.finalAnswer}\n\n<details>\n<summary>🔀 Dynamic DAG Execution (${dagRun.nodes.length} nodes · ${dagRun.waves} waves · ~${budget.tokensUsed} tok)</summary>\n\n${nodeList}\n</details>`,
        routeLabel: `DAG V114 · ${dagRun.waves} Waves · ${dagRun.nodes.length} Nodes`,
        modelName: 'Itachi Dynamic DAG (V114)',
        status: 'live'
      });
      if (typeof saveState === 'function') saveState();
      if (typeof renderCurrentChat === 'function') renderCurrentChat();
      if (typeof renderRecents === 'function') renderRecents();
    }

    return dagRun;
  }

  // ==========================================================================
  // 4. REGISTER V114 TOOLS ON NEXA_TOOLS + SAFETY HOOK
  // ==========================================================================
  function registerV86Tools() {
    if (typeof NEXA_TOOLS === 'undefined') return;

    NEXA_TOOLS.a2a_discover = async function (args) {
      return discoverA2AAgent(args && args.url, args && args.authHeader, args && args.authValue);
    };
    NEXA_TOOLS.a2a_list_agents = function () {
      const list = loadA2AAgents();
      return {
        ok: true,
        msg: `${list.length} A2A agent(s)`,
        data: list.length ? list.map((a, i) => `${i + 1}. ${a.name} (${a.endpoint}) — skills: ${a.skills.map(s => s.name).join(', ')}`).join('\n') : 'No remote A2A agents discovered yet.'
      };
    };
    NEXA_TOOLS.a2a_delegate = async function (args) {
      return delegateA2ATask(args && (args.agent || args.url), args && args.task);
    };
    NEXA_TOOLS.graph_add_node = function (args) {
      const rec = addGraphNode(args || {});
      return rec ? { ok: true, msg: `node saved: ${rec.label}`, data: JSON.stringify(rec) } : { ok: false, msg: 'label required' };
    };
    NEXA_TOOLS.graph_add_edge = function (args) {
      const edge = addGraphEdge(args || {});
      return edge ? { ok: true, msg: `edge saved: ${edge.from} -[${edge.relation}]-> ${edge.to}`, data: JSON.stringify(edge) } : { ok: false, msg: 'from, relation, to required' };
    };
    NEXA_TOOLS.graph_query = function (args) {
      const txt = formatGraphContext(args && args.query);
      return { ok: true, msg: txt ? 'graph context found' : 'no matching nodes', data: txt || 'No matching entities in Shared Knowledge Graph.' };
    };
  }

  // ==========================================================================
  // 5. V114 HUB UI (A2A Agents + SVG Knowledge Graph + Dynamic DAG)
  // ==========================================================================
  let _v86Tab = 'a2a';

  function renderGraphSvg(graph) {
    const nodes = (graph.nodes || []).slice(0, 12);
    if (!nodes.length) return '<div class="ia-empty">Graph khali hai.</div>';
    const W = 480, H = 220, cx = W / 2, cy = H / 2, R = 80;
    const pos = {};
    nodes.forEach((n, i) => {
      if (i === 0) pos[n.id] = { x: cx, y: cy };
      else {
        const ang = ((i - 1) / Math.max(1, nodes.length - 1)) * Math.PI * 2;
        pos[n.id] = { x: Math.round(cx + Math.cos(ang) * R * 1.45), y: Math.round(cy + Math.sin(ang) * R) };
      }
    });
    const edgeSvg = (graph.edges || []).filter(e => pos[e.from] && pos[e.to]).map(e => {
      const a = pos[e.from], b = pos[e.to];
      const mx = Math.round((a.x + b.x) / 2), my = Math.round((a.y + b.y) / 2);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="var(--ia-border-strong,#64748b)" stroke-width="1.4" />` +
        `<text x="${mx}" y="${my - 3}" fill="var(--ia-muted,#9ca3af)" font-size="9" text-anchor="middle">${esc(e.relation.slice(0, 14))}</text>`;
    }).join('');
    const nodeSvg = nodes.map((n, i) => {
      const p = pos[n.id];
      const fill = i === 0 ? 'var(--ia-accent,#3b82f6)' : 'var(--ia-surface-3,#1e293b)';
      return `<circle cx="${p.x}" cy="${p.y}" r="${i === 0 ? 18 : 13}" fill="${fill}" stroke="var(--ia-border-strong,#94a3b8)" stroke-width="1.3" />` +
        `<text x="${p.x}" y="${p.y + (i === 0 ? 30 : 25)}" fill="var(--ia-ink,#f4f4f5)" font-size="10" font-weight="600" text-anchor="middle">${esc(n.label.slice(0, 18))}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:210px;border-radius:12px;background:var(--ia-code-bg,#09090d);border:1px solid var(--ia-border,#27272a);">${edgeSvg}${nodeSvg}</svg>`;
  }

  function ensureV86Modal() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('itachiV86Modal')) return document.getElementById('itachiV86Modal');
    const m = document.createElement('div');
    m.id = 'itachiV86Modal';
    m.className = 'ia-modal-backdrop';
    m.style.display = 'none';
    m.innerHTML = `
      <div class="ia-modal-card ia-board-card">
        <div class="ia-modal-head">
          <div>
            <strong>🌐 A2A, Graph &amp; Dynamic DAG Hub (V114)</strong>
            <div style="font-size:11px;opacity:0.72;">Internet of Agents (A2A) · Shared Context Graph · Topological DAG</div>
          </div>
          <button type="button" class="ia-icon-x" id="iaV86CloseBtn">✕</button>
        </div>
        <div class="ia-tabs">
          <button type="button" class="ia-tab active" data-v86tab="a2a">🌐 A2A Agents</button>
          <button type="button" class="ia-tab" data-v86tab="graph">🕸️ Knowledge Graph</button>
          <button type="button" class="ia-tab" data-v86tab="dag">🔀 Dynamic DAG</button>
        </div>
        <div class="ia-modal-body" id="iaV86Body"></div>
      </div>
    `;
    document.body.appendChild(m);
    document.getElementById('iaV86CloseBtn')?.addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    m.querySelectorAll('[data-v86tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        m.querySelectorAll('[data-v86tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderV86Tab(btn.dataset.v86tab);
      });
    });
    return m;
  }

  function renderV86Tab(tab) {
    if (tab) _v86Tab = tab;
    const body = document.getElementById('iaV86Body');
    if (!body) return;

    if (_v86Tab === 'a2a') {
      const agents = loadA2AAgents();
      const rows = agents.length ? agents.map(a => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div><strong>${esc(a.name)}</strong> <span style="font-size:11px;opacity:0.7;">v${esc(a.version)}</span><div style="font-size:11px;opacity:0.75;">${esc(a.endpoint)}</div></div>
            <button type="button" class="ia-mini-btn ia-mini-danger" data-del-a2a="${esc(a.id)}">✕</button>
          </div>
          ${a.description ? `<div style="font-size:11.5px;opacity:0.82;">${esc(a.description)}</div>` : ''}
          <div style="display:flex;gap:6px;margin-top:4px;">
            <input type="text" id="iaDelMsg_${esc(a.id)}" placeholder="Task to delegate via A2A JSON-RPC..." style="flex:1;" />
            <button type="button" class="ia-mini-btn ia-mini-primary" data-send-a2a="${esc(a.id)}">Send Task</button>
          </div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi remote A2A agent connected nahi hai. Kisi A2A agent ka base URL daalkar discover karo!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <input type="url" id="iaA2aUrlInput" placeholder="Remote A2A Agent URL (e.g. https://agent.example.com)" />
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaA2aAuthHdr" placeholder="Optional Auth Header" style="flex:1;" />
            <input type="password" id="iaA2aAuthVal" placeholder="Optional Token" style="flex:1;" />
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="ia-btn ia-btn-approve" id="iaDiscoverA2aBtn">🔎 Discover A2A Agent Card</button>
            <button type="button" class="ia-mini-btn" id="iaExportCardBtn">⬇ Export My agent-card.json</button>
          </div>
        </div>
        <div class="ia-section-title">Connected A2A Agents (${agents.length})</div>
        ${rows}
      `;

      document.getElementById('iaDiscoverA2aBtn')?.addEventListener('click', async () => {
        const u = (document.getElementById('iaA2aUrlInput')?.value || '').trim();
        const ah = (document.getElementById('iaA2aAuthHdr')?.value || '').trim();
        const av = (document.getElementById('iaA2aAuthVal')?.value || '').trim();
        const res = await discoverA2AAgent(u, ah, av);
        toast(res.msg);
        renderV86Tab('a2a');
      });

      document.getElementById('iaExportCardBtn')?.addEventListener('click', () => {
        const card = buildLocalAgentCard();
        const blob = new Blob([JSON.stringify(card, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'agent-card.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Downloaded /.well-known/agent-card.json');
      });

      body.querySelectorAll('[data-del-a2a]').forEach(b => {
        b.addEventListener('click', () => {
          saveA2AAgents(loadA2AAgents().filter(x => x.id !== b.dataset.delA2a));
          renderV86Tab('a2a');
        });
      });

      body.querySelectorAll('[data-send-a2a]').forEach(b => {
        b.addEventListener('click', async () => {
          const aid = b.dataset.sendA2a;
          const msg = (document.getElementById(`iaDelMsg_${aid}`)?.value || '').trim();
          if (!msg) return toast('Pehle task message likho');
          toast('Delegating task via A2A...');
          const res = await delegateA2ATask(aid, msg);
          toast(res.msg);
          const chat = typeof getCurrentChat === 'function' ? getCurrentChat() : null;
          if (chat && Array.isArray(chat.messages)) {
            chat.messages.push({ role: 'ai', text: `🌐 **A2A Remote Agent Response:**\n\n${res.data || res.msg}`, modelName: 'A2A Protocol (V114)', status: 'live' });
            if (typeof saveState === 'function') saveState();
            if (typeof renderCurrentChat === 'function') renderCurrentChat();
          }
        });
      });
      return;
    }

    if (_v86Tab === 'graph') {
      const g = loadGraph();
      body.innerHTML = `
        ${renderGraphSvg(g)}
        <div class="ia-launch-box">
          <div style="display:flex;gap:6px;">
            <input type="text" id="iaGFrom" placeholder="Entity 1 (e.g. Itachi AI)" style="flex:1;" />
            <input type="text" id="iaGRel" placeholder="Relation (e.g. uses)" style="flex:1;" />
            <input type="text" id="iaGTo" placeholder="Entity 2 (e.g. CF Worker)" style="flex:1;" />
          </div>
          <button type="button" class="ia-mini-btn ia-mini-primary" id="iaAddEdgeBtn">+ Add Knowledge Relationship</button>
        </div>
        <div class="ia-section-title">Graph Stats: ${g.nodes.length} Nodes · ${g.edges.length} Edges</div>
        ${g.edges.slice(0, 10).map(e => `<div class="ia-mission-item" style="font-size:12px;"><strong>${esc(e.from)}</strong> —[<code>${esc(e.relation)}</code>]→ <strong>${esc(e.to)}</strong> <span style="opacity:0.65;">(${esc(e.source)})</span></div>`).join('') || '<div class="ia-empty">Abhi koi relationship edges nahi hain.</div>'}
      `;
      document.getElementById('iaAddEdgeBtn')?.addEventListener('click', () => {
        const f = (document.getElementById('iaGFrom')?.value || '').trim();
        const r = (document.getElementById('iaGRel')?.value || '').trim();
        const t = (document.getElementById('iaGTo')?.value || '').trim();
        if (!f || !r || !t) return toast('Entity 1, Relation aur Entity 2 sab bharo');
        addGraphEdge({ from: f, relation: r, to: t, source: 'user' });
        toast('Added to Shared Knowledge Graph');
        renderV86Tab('graph');
      });
      return;
    }

    if (_v86Tab === 'dag') {
      const runs = loadDagRuns();
      const rows = runs.length ? runs.slice(0, 8).map(r => `
        <div class="ia-mission-item">
          <div class="ia-mission-top">
            <div class="ia-mission-goal">${esc(r.goal)}</div>
            <span class="ia-status-pill ia-st-${esc(r.status)}">${r.waves || 0} waves · ${(r.nodes || []).length} nodes</span>
          </div>
          <div style="font-size:11.5px;opacity:0.8;">${(r.nodes || []).map(n => `W${n.wave}:${n.id}(${n.role})`).join(' → ')}</div>
        </div>
      `).join('') : '<div class="ia-empty">Abhi koi Dynamic DAG mission run nahi hua. Neeche goal likhkar dependency-graph launch karo!</div>';

      body.innerHTML = `
        <div class="ia-launch-box">
          <textarea id="iaDagGoalInput" rows="2" placeholder="Multi-stage goal likho (Manager khud dependency DAG banakar waves mein parallel execute karega)..."></textarea>
          <button type="button" class="ia-btn ia-btn-approve" id="iaLaunchDagBtn">🔀 Launch Dynamic DAG Mission</button>
        </div>
        <div class="ia-section-title">Recent DAG Executions (${runs.length})</div>
        ${rows}
      `;
      document.getElementById('iaLaunchDagBtn')?.addEventListener('click', () => {
        const g = (document.getElementById('iaDagGoalInput')?.value || '').trim();
        if (!g) return toast('Pehle DAG mission goal likho');
        document.getElementById('itachiV86Modal').style.display = 'none';
        runDagMission(g, { chat: typeof getCurrentChat === 'function' ? getCurrentChat() : null })
          .catch(e => toast(`DAG error: ${(e && e.message) || e}`));
      });
    }
  }

  function openV86Hub(tab = 'a2a') {
    const m = ensureV86Modal();
    if (!m) return;
    m.style.display = 'flex';
    m.querySelectorAll('[data-v86tab]').forEach(b => b.classList.toggle('active', b.dataset.v86tab === tab));
    renderV86Tab(tab);
  }

  window.ItachiV86 = {
    version: 'V114',
    openV86Hub,
    discoverA2AAgent,
    delegateA2ATask,
    buildLocalAgentCard,
    loadA2AAgents,
    saveA2AAgents,
    loadGraph,
    saveGraph,
    addGraphNode,
    addGraphEdge,
    queryGraph,
    formatGraphContext,
    hasDagCycle,
    runDagMission,
    loadDagRuns,
    registerV86Tools
  };

  registerV86Tools();
  if (typeof document !== 'undefined') {
    const boot = () => {
      registerV86Tools();
      document.getElementById('openV86HubBtn')?.addEventListener('click', () => {
        try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (_) {}
        openV86Hub('a2a');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();

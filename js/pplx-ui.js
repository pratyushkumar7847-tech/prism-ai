(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
  let root, stack = [], tabs = { pl: 'Plugins', pd: 'Discover', dc: 'For You', dq: '', ar: 'Your artifacts', ib: 'Unread' };
  const toast = (m) => { const t = document.createElement('div'); t.className = 'pp-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); };
  const sheet = (id) => {
    const e = document.getElementById(id);
    if (!e) return toast('Is device par available nahi');
    closeAll();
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
    if (id === 'workflowsSheet' && window.renderRoutinesUI) window.renderRoutinesUI();
    e.classList.add('open');
  };
  const closeAll = () => { stack = []; root.classList.remove('on'); };
  const ask = (agent) => { closeAll(); if (agent) $('[data-mode="agent"]')?.click(); setTimeout(() => $('#chatInput')?.focus(), 80); };
  const row = (ic, t, s, a) => `<div class="pp-row" ${a}><span>${ic}</span><div class="g">${t}${s ? `<small>${s}</small>` : ''}</div></div>`;
  const sw = (k, on) => `<div class="pp-sw ${on ? 'on' : ''}" data-tg="${k}"><i></i></div>`;
  const tg = (k, d) => (LS('pp_' + k) === null ? d : LS('pp_' + k) === '1');
  const sr = (t, s, a, k) => `<div class="pp-row" ${a || ''}><div class="g">${t}${s ? `<small>${s}</small>` : ''}</div>${k ? sw(k, k === 'inc' ? !!document.getElementById('incognitoBtn')?.classList.contains('active-incognito') : tg(k, k === 'ret')) : ''}</div>`;
  const chips = (key, arr) => arr.map((c) => `<button class="pp-chip ${tabs[key] === c ? 'on' : ''}" data-tab="${key}:${c}">${c}</button>`).join('');
  const go = (n) => `data-go="${n}"`, sh = (id) => `data-sheet="${id}"`;
  const TPL = [['📰', 'Industry news digest', 'Send a rundown of relevant news to my industry.'], ['💬', 'Morning Telegram digest', 'Every morning, send me a summary of my notifications.'], ['✍️', 'Draft weekly notes', 'Scan relevant information and draft standup notes.'], ['🐙', 'Auto-review PRs', 'Automatically review PRs from specified repositories.'], ['✅', 'Daily to-do list', 'Create to-do list from outstanding items each day.'], ['📊', 'Weekly metrics report', 'Summarize key metrics and notable changes each week.'], ['🔭', 'Competitor news monitor', 'Track competitor announcements and summarize updates.'], ['📝', 'Meeting follow-up', 'Draft follow-up notes and action items.'], ['🎬', 'Daily episode writer', 'Series Writer: write one episode every day.'], ['🛡️', 'Weekly security audit', 'Audit your repos and report risks each week.']];
  const PL_SVG = {
    github: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>',
    mcp: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>',
    worker: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    bot: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>',
    slots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    sora: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    backup: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    phone: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    reverse: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    security: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    series: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    study: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    video: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    dubbing: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>',
    knowledge: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
    evolve: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    memory: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>'
  };
  const PL = { Plugins: [[PL_SVG.github, 'GitHub', 'Search repos & draft issues in 1 tap', 'easy:github'], [PL_SVG.mcp, 'MCP Servers', 'Connect external MCP tools & endpoints', 'easy:mcp'], [PL_SVG.worker, 'Cloudflare Worker', 'Edge proxy, /news feed & /file downloads', 'easy:worker'], [PL_SVG.bot, 'Telegram Bot', 'Send missions & digests to your Telegram', 'easy:telegram'], [PL_SVG.slots, 'API Slots', 'Gemini, Groq, OpenRouter & smart routing', 'easy:apislots'], [PL_SVG.sora, 'Sora (Best Friend)', 'Infinite memory friend chat, rename & memory vault', 'friendMemoryVault'], [PL_SVG.backup, 'Backup & Restore', '1-tap export & restore (Chats, Keys, Studio, Memory)', 'backupHub'], [PL_SVG.phone, 'Phone Actions', 'Quick contacts, call, message/WhatsApp & reel helper', 'phoneActionsHub']], Skills: [[PL_SVG.study, 'Topper Study Coach', '6-Subject PDF, Exam Plan, Mentor Check-in, IMP Qs & Revision', 'topperStudyCoach'], [PL_SVG.video, 'AI Video Studio (3D + Kling)', '8 WebGL 3D Worlds + Kling/Colab Photorealistic Video', 'offlineVideoCreator'], [PL_SVG.reverse, 'Reverse Engineer', 'Inspect apps, bundles & web behavior', 'easy:reverse'], [PL_SVG.security, 'Security Audit', 'Codebase & API vulnerability scanner', 'easy:security'], [PL_SVG.series, 'Series Writer', 'Daily episodes with world & character continuity', 'easy:series'], [PL_SVG.dubbing, 'Video Dubbing', '3-min 6-voice dubbing & quick editor', 'easy:dubbing'], [PL_SVG.knowledge, 'Knowledge Lab', 'RAG over your documents, notes & evals', 'easy:knowledgelab'], [PL_SVG.evolve, 'Self-Evolving AI', '3-agent council & lesson distillation', 'easy:evolve'], [PL_SVG.memory, 'Memory Hub', 'Permanent preferences & session notes', 'easy:memory']] };
  const top = (l, t, r) => `<div class="pp-top"><button class="pp-circ" ${l}>${l.includes('close') ? '✕' : '←'}</button><h2>${t}</h2>${r || ''}</div>`;

  /* ---- line icons (replace emoji with Perplexity-style strokes) ---- */
  const P = {
    user: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18c1.5-2.5 9.5-2.5 11 0"/>',
    ring: '<circle cx="12" cy="12" r="9" stroke-dasharray="1 3.4" stroke-linecap="round"/>',
    inc: '<path d="M3.5 11h17M6 11l1.6-5.5h8.8L18 11"/><circle cx="8" cy="16" r="2.7"/><circle cx="16" cy="16" r="2.7"/><path d="M10.7 15.6h2.6"/>',
    news: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    bell: '<path d="M6 16v-5a6 6 0 0112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    copy: '<rect x="8" y="3" width="11" height="14" rx="2"/><path d="M5 7v12a2 2 0 002 2h9"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    pc: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M9 20h6M12 16v4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    fwd: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    dots: '<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></g>',
    heart: '<path d="M12 19s-7-4.4-7-9.5a4 4 0 017-2.5 4 4 0 017 2.5"/><path d="M18 14v6M15 17h6"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M8 5l-2 4M14 5l-2 4"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5zM6 11.5V16c3 2.5 9 2.5 12 0v-4.5"/>',
    hex: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    img: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="M5 18l5-5 4 4 2-2 3 3"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M12 12v5M9.5 14.5h5"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
    tele: '<path d="M3 13l12-6 2 4-12 6zM15 7l-1-2 3-1 1 2M9 17l-2 4M13 15l2 6"/>',
    scale: '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a3 3 0 005 0zM19 8l-2.5 6a3 3 0 005 0z"/>',
    up: '<circle cx="12" cy="12" r="9"/><path d="M12 16V8M8.5 11.5L12 8l3.5 3.5"/>',
    head: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    share: '<circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="6" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="M8 11l8-4M8 13l8 4"/>',
    lib: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'
  };
  Object.assign(P, {
    uch: '<circle cx="12" cy="10.4" r="8"/><path d="M4.4 11.4c4.9-3.1 10.3-3.1 15.2 0M5.3 14.1c4.3-2.7 9.1-2.7 13.4 0M10.7 18.5v3.6h2.6v-3.6"/>',
    gem: '<path d="M12 2.5c.6 5.2 4.3 8.9 9.5 9.5-5.2.6-8.9 4.3-9.5 9.5-.6-5.2-4.3-8.9-9.5-9.5 5.2-.6 8.9-4.3 9.5-9.5z"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    whale: '<path d="M3 13c0-4 3.5-7 8-7 4 0 7 2.5 7.5 6l2.5-2-.5 5c-1 3-4 4.5-8 4.5-5 0-9.5-2-9.5-6.5z"/><circle cx="8" cy="11.5" r=".6"/>',
    wind: '<path d="M3 9h11a3 3 0 10-3-3M3 15h14a3 3 0 11-3 3M3 12h7"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
    micoff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M4 4l16 16"/>',
    spk: '<path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/>',
    ear: '<path d="M7 9a5 5 0 0110 0c0 2.5-2 3.5-3 5s-.5 3.5-2.5 3.5S9 16 9 14.5M10 9a2 2 0 014 0"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.4"/><path d="M10.5 18h3"/>'
  });
  const svg = (n) => `<svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
  const EM = { '⚙': 'gear', '🔔': 'bell', '→': 'fwd', '🕐': 'clock', '🗂️': 'copy', '🔌': 'plug', '✕': 'x', '←': 'back', '＋': 'plus', '▣': 'pc', '⋮': 'dots', '♡': 'heart', '🔍': 'search', '📷': 'cam', '🖼️': 'img', '📄': 'file', '⚖️': 'scale', '🔭': 'tele', '✓': 'ok', '👤': 'user', '🕶': 'inc', '📰': 'news', '✦': 'spark', '◈': 'uch', '♊': 'gem', '⚡': 'bolt', '🌐': 'globe', '🐋': 'whale', '🌬️': 'wind', '🧠': 'chip', '🔑': 'key', '🖥️': 'pc' };
  const fix = (h) => { for (const k in EM) { h = h.split('>' + k + '<').join('>' + svg(EM[k]) + '<'); } return h.split('>✦ ').join('>' + svg('spark') + ' ').split('>▣ ').join('>' + svg('pc') + ' '); };

  /* ---- Discover feed (needs Worker /news route; see worker/news-route.js) ---- */
  const wk = () => { try { const v = (localStorage.getItem('itachi_worker_url') || '').trim().replace(/^"|"$/g, '').replace(/\/+$/, ''); return /^https?:\/\//.test(v) ? v : ''; } catch (_) { return ''; } };
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - new Date(t)) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' d ago'; };
  const esc = (x) => String(x || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const BUILTIN_GLOBAL_VIDEOS = [
    { title: 'NASA Live: Earth From Space & ISS Orbital Views', summary: 'Watch live high-definition views of Earth from the International Space Station.', source: 'NASA', image: 'https://i.ytimg.com/vi/xRPjKQtRXR8/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/xRPjKQtRXR8?autoplay=1&rel=0', url: 'https://www.youtube.com/watch?v=xRPjKQtRXR8', ts: new Date().toISOString(), isVideo: true },
    { title: 'How Artificial Intelligence & Neural Networks Actually Work', summary: 'Visual deep-dive into modern AI architectures, transformers, and reasoning models.', source: '3Blue1Brown', image: 'https://i.ytimg.com/vi/aircAruvnKk/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/aircAruvnKk?autoplay=1&rel=0', url: 'https://www.youtube.com/watch?v=aircAruvnKk', ts: new Date().toISOString(), isVideo: true },
    { title: 'The Size of the Universe & Cosmic Scale Explained', summary: 'Journey from subatomic particles to the edge of the observable cosmos.', source: 'Kurzgesagt', image: 'https://i.ytimg.com/vi/Iy7NzjCmUf0/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/Iy7NzjCmUf0?autoplay=1&rel=0', url: 'https://www.youtube.com/watch?v=Iy7NzjCmUf0', ts: new Date().toISOString(), isVideo: true },
    { title: 'Cybersecurity & Ethical Hacking Fundamentals', summary: 'How network defenders analyze packets, encryption, and zero-day vulnerabilities.', source: 'Computerphile', image: 'https://i.ytimg.com/vi/bPVaOlJ6ln0/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/bPVaOlJ6ln0?autoplay=1&rel=0', url: 'https://www.youtube.com/watch?v=bPVaOlJ6ln0', ts: new Date().toISOString(), isVideo: true }
  ];

  function openDiscoverVideoPlayer(item) {
    if (!item) return;
    const targetUrl = item.embedUrl || item.videoUrl || item.url || '';
    if (!targetUrl) return;
    if (!item.embedUrl && !item.videoUrl && !/(youtube\.com|youtu\.be|\.mp4|\.webm)/i.test(targetUrl)) {
      window.open(targetUrl, '_blank', 'noopener');
      return;
    }
    let embed = item.embedUrl || '';
    if (!embed) {
      const ym = targetUrl.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{6,})/);
      if (ym) embed = `https://www.youtube-nocookie.com/embed/${ym[1]}?autoplay=1&rel=0`;
    }
    let modal = document.getElementById('ppVideoModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ppVideoModal';
      modal.className = 'pp-vmodal';
      document.body.appendChild(modal);
    }
    const playerHtml = embed
      ? `<iframe src="${esc(embed)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : `<video src="${esc(item.videoUrl || targetUrl)}" controls autoplay playsinline></video>`;
    modal.innerHTML = `<div class="pp-vbox"><div class="pp-vhead"><b>${esc((item.source || 'Watch').slice(0, 28))}</b><button type="button" id="ppVClose">✕ Close</button></div><div class="pp-vstage">${playerHtml}</div><div class="pp-vmeta"><h4>${esc(item.title)}</h4><p>${esc(item.summary || '')}</p></div></div>`;
    modal.classList.add('open');
    const closePlayer = () => { modal.classList.remove('open'); modal.innerHTML = ''; };
    modal.querySelector('#ppVClose')?.addEventListener('click', closePlayer);
    modal.onclick = (ev) => { if (ev.target === modal) closePlayer(); };
  }

  const card = (a, i) => {
    const hasVid = Boolean(a.isVideo || a.embedUrl || a.videoUrl || /(youtube\.com|youtu\.be)/i.test(a.url || ''));
    const coverImg = a.image || `https://picsum.photos/seed/itachi-news-${i}/800/450`;
    return `<div class="pp-news"><div class="pp-nimg" data-nv="${i}" style="background-image:url('${esc(coverImg)}')"><b>${esc((a.source || 'World News').slice(0, 24))}</b>${hasVid ? '<span class="pp-vbadge">▶ Watch Video</span>' : ''}</div><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><div class="pp-nf"><span>${a.ts ? ago(a.ts) : ''}</span><span class="g"></span>${hasVid ? `<button data-nv="${i}" style="color:#ffffff;font-weight:600;">▶ Watch</button><i></i>` : ''}<button data-nl="${i}">${svg('head')} Listen</button><i></i><button data-ns="${i}">${svg('share')}</button><button data-nm="${i}">${svg('dots')}</button></div></div>`;
  };
  let feedItems = [];
  async function loadFeed() {
    const box = $('#ppFeed'); if (!box) return; const base = wk();
    box.innerHTML = '<div class="pp-empty" style="margin-top:18vh">Loading global stories & videos…</div>';
    if (base) {
      try {
        const r = await fetch(`${base}/news?topic=${encodeURIComponent(tabs.dc)}${tabs.dq ? ('&q=' + encodeURIComponent(tabs.dq)) : ''}`);
        if (r.ok) {
          feedItems = await r.json();
          if (Array.isArray(feedItems) && feedItems.length) {
            box.innerHTML = feedItems.map(card).join('');
            return;
          }
        }
      } catch (_) {}
    }
    if (tabs.dc === 'Videos') {
      const qLow = (tabs.dq || '').trim().toLowerCase();
      const filtered = qLow
        ? BUILTIN_GLOBAL_VIDEOS.filter((v) => (v.title + ' ' + v.summary + ' ' + v.source).toLowerCase().includes(qLow))
        : BUILTIN_GLOBAL_VIDEOS;
      feedItems = filtered.length ? filtered : BUILTIN_GLOBAL_VIDEOS;
      box.innerHTML = feedItems.map(card).join('');
      return;
    }
    try {
      const topicQ = {
        'For You': 'AI OR technology OR science',
        'Top Stories': '',
        'Tech & Science': 'AI OR programming OR space OR science',
        'Gaming & Anime': 'anime OR gaming OR playstation OR nintendo',
        'Business': 'startup OR economy OR business OR market',
        'Arts & Culture': 'design OR art OR books OR cinema',
        'Sports': 'sports OR cricket OR football OR olympics',
        'Entertainment': 'anime OR gaming OR movie OR music'
      }[tabs.dc] || '';
      const effectiveQ = (tabs.dq || '').trim() || topicQ;
      let items = [];
      if (!tabs.dq && (tabs.dc === 'Tech & Science' || tabs.dc === 'For You')) {
        try {
          const sr = await fetch('https://api.spaceflightnewsapi.net/v4/articles/?limit=8');
          if (sr.ok) {
            const sd = await sr.json();
            items = (sd.results || []).map((x) => ({
              title: x.title,
              summary: (x.summary || '').slice(0, 150),
              source: x.news_site || 'Global Science',
              image: x.image_url || '',
              url: x.url || '',
              ts: x.published_at || ''
            }));
          }
        } catch (_) {}
      }
      if (!items.length) {
        const url = effectiveQ
          ? `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(effectiveQ)}&tags=story&hitsPerPage=12`
          : 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12';
        const hr = await fetch(url);
        if (hr.ok) {
          const hd = await hr.json();
          items = (hd.hits || []).filter((h) => h.title).map((h, idx) => ({
            title: h.title,
            summary: `${h.points || 0} points · ${h.num_comments || 0} comments · by ${h.author || 'contributor'}`,
            source: (h.url ? (() => { try { return new URL(h.url).hostname.replace(/^www\./, ''); } catch (_) { return 'Global Tech'; } })() : 'Global Tech'),
            image: `https://picsum.photos/seed/itachi-global-${encodeURIComponent(tabs.dc)}-${idx}/800/450`,
            url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
            ts: h.created_at || ''
          }));
        }
      }
      const merged = [];
      let vi = 0;
      for (let i = 0; i < items.length; i++) {
        merged.push(items[i]);
        if ((i === 0 || i % 3 === 2) && BUILTIN_GLOBAL_VIDEOS[vi]) merged.push(BUILTIN_GLOBAL_VIDEOS[vi++]);
      }
      feedItems = merged;
      if (feedItems.length) {
        const note = base ? '' : `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;margin-bottom:12px;border-radius:12px;background:var(--ql-surface);border:1px solid var(--ql-hairline);font-size:12px;color:var(--ql-muted);"><span>Global Feed &amp; Videos · ${esc(tabs.dc)}</span><button type="button" data-act="easy:worker" style="border:0;background:none;color:var(--ql-ink);font-weight:600;cursor:pointer;">Worker ›</button></div>`;
        box.innerHTML = note + feedItems.map(card).join('');
        return;
      }
    } catch (_) {}
    box.innerHTML = `<div class="pp-empty" style="margin-top:18vh"><div class="pp-eic">${svg('news')}</div><b>Could not load live stories</b><span>Check your internet or connect a Cloudflare Worker</span><button class="pp-btn w" data-act="easy:worker">Worker Settings</button></div>`;
  }
  /* ---- hub sections, sessions, projects, automations ---- */
  const appState = () => (typeof state !== 'undefined' && state ? state : null);
  const persist = () => { if (typeof saveState === 'function') saveState(); };
  const LABS = [['🧬', 'Evolution Hub', 'Self-Evolving & Collective AI', 'easy:evolve'], ['🌐', 'Genius Ecosystem', 'AI Teammates & Long-Horizon Goals', 'easy:ecosystem'], ['🖥️', 'Live Screen Co-Pilot', 'Screen Share + Floating Voice Guide', 'easy:screenshare'], ['🔁', 'RSI Self-Improve Lab', 'Diagnose → Rewrite → A/B Proof', 'easy:rsilab'], ['🛡️', 'Superalignment & Red-Team', 'Constitution Lock & Safety Audit', 'easy:safetylab'], ['⚔️', 'Debate & Hypothesis Lab', 'Multi-Round Tournament & Verdict', 'easy:debatelab'], ['⚡', 'Local ONNX AI (1.5B)', 'On-device offline models', 'easy:localonnx'], ['🎓', 'Ethical Hacking (CEH Lab)', '19-module defensive security lab', 'easy:cehlab'], ['📄', 'Library & Chats', '', 'lib']];
  const isOpen = (k, d) => (LS('pp_sec_' + k) === null ? !!d : LS('pp_sec_' + k) === '1');
  const secHead = (k, t, d) => `<button class="pp-h pp-sech" data-act="sec:${k}:${d ? 1 : 0}" aria-expanded="${isOpen(k, d)}">${t}<span>${isOpen(k, d) ? 'Hide ⌄' : 'View ›'}</span></button>`;
  const projects = () => { const st = appState(); return st && Array.isArray(st.projects) ? st.projects : []; };
  const projectsHtml = () => `<div class="pp-grid pp-projs">${projects().map((p, i) => `<div class="pp-card pp-proj"><button class="pp-x" data-act="delproj:${i}" aria-label="Delete project">✕</button><div class="pp-pic" data-act="openproj:${i}">${esc(p.icon || '📁')}</div><div data-act="openproj:${i}"><div>${esc(p.name)}</div><small>${esc(p.desc || '')}</small></div></div>`).join('')}<div class="pp-card pp-proj" data-act="newproj"><div class="pp-pic">＋</div><div>New Project</div></div></div>`;
  const FILTERS = ['All', 'Computer', 'Automations', 'Deep research', 'Model council', 'Pinned', 'Archived'];
  let sessFilter = 'All', menuChat = null;
  const KIND = { Computer: 'computer', Automations: 'auto', 'Deep research': 'research', 'Model council': 'council' };
  const sessions = () => {
    const st = appState(); if (!st || !Array.isArray(st.chats)) return [];
    const list = st.chats.filter((c) => c && c.messages && c.messages.length && (sessFilter === 'Archived' ? c.archived : !c.archived) && (sessFilter === 'Pinned' ? c.pinned : true) && (!KIND[sessFilter] || (c.kinds || []).includes(KIND[sessFilter])));
    return list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  };
  const sessionsHtml = () => {
    const list = sessions();
    if (list.length) return `<div class="pp-sess">${list.slice(0, 40).map((c) => `<div class="pp-srow"><div class="g" data-act="chat:${esc(c.id)}"><div>${c.pinned ? '★ ' : ''}${esc(c.title || 'Chat')}</div><small>${esc(String(c.messages[c.messages.length - 1].text || '').slice(0, 70))}</small></div><button data-act="chatmenu:${esc(c.id)}" aria-label="Session options">⋮</button></div>`).join('')}</div>`;
    if (sessFilter !== 'All') {
      const actBtn = sessFilter === 'Automations'
        ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;"><button class="pp-btn w" data-act="open-autonomous">⚡ Launch Mission</button><button class="pp-btn" data-go="automations">＋ Create Automation</button></div>`
        : (sessFilter === 'Deep research'
          ? `<div style="margin-top:12px;"><button class="pp-btn w" data-act="ask-research">🔍 Start Deep Research</button></div>`
          : (sessFilter === 'Computer' || sessFilter === 'Model council'
            ? `<div style="margin-top:12px;"><button class="pp-btn w" data-act="open-autonomous">🚀 Launch ${esc(sessFilter)}</button></div>`
            : ''));
      return `<div class="pp-card pp-none"><div>“${esc(sessFilter)}” mein abhi koi session nahi hai</div>${actBtn}</div>`;
    }
    return `<div class="pp-hero"><div class="pp-globe"><i></i></div><h3>Kuch naya shuru karein</h3><p>Sawaal poochho ya poora kaam saunp do.</p><button class="pp-btn" data-act="ask">✦ Ask anything…</button><button class="pp-btn" data-act="do">▣ Do anything…</button></div>`;
  };
  function openChat(id) {
    const st = appState(); if (!st || !st.chats.some((c) => c.id === id)) return;
    closeAll(); st.incognito = false; if (typeof incognitoChat !== 'undefined') incognitoChat = null;
    st.currentChatId = id; persist(); window.renderCurrentChat?.(); window.renderRecents?.();
  }
  function openProject(i) {
    const p = projects()[i]; if (!p) return;
    closeAll(); if (typeof startNewChat === 'function') startNewChat();
    const inp = $('#chatInput'); if (inp) { inp.value = `[Project: ${p.name}]${p.desc ? ' ' + p.desc : ''}\n`; inp.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => inp.focus(), 80); }
  }
  /* tag each session with the mode it was used in, so the Sessions filter has real data */
  const seen = new Map();
  function tagSessions() {
    const st = appState(); if (!st || !Array.isArray(st.chats)) return;
    st.chats.forEach((c) => {
      const n = (c.messages || []).length, old = seen.get(c.id) || 0; seen.set(c.id, n);
      if (n <= old || c.id !== st.currentChatId) return;
      const k = st.mode === 'team' ? 'council' : st.mode === 'agent' ? (LS('pp_mode') === 'Deep research' ? 'research' : 'computer') : null;
      if (k && !(c.kinds || []).includes(k)) c.kinds = (c.kinds || []).concat(k);
    });
  }
  const EVERY = [[30, 'Har 30 minute'], [60, 'Har ghante'], [360, 'Har 6 ghante'], [1440, 'Har din']];
  let draft = { name: '', text: '', every: 1440, notify: true };
  const routines = () => { const st = appState(); return st && Array.isArray(st.routines) ? st.routines : []; };
  function saveAutomation() {
    const name = ($('#ppAName')?.value || '').trim(), text = ($('#ppAText')?.value || '').trim();
    if (!name || !text) return toast('Name aur instructions dono likho');
    const p = $('#wfRoutinePromptInput'), m = $('#wfRoutineMinInput'), add = $('#wfAddRoutineBtn');
    if (!p || !m || !add) return toast('Automation engine available nahi');
    if (routines().length >= 10) return toast('Maximum 10 automations. Pehle koi hatao.');
    p.value = text; m.value = draft.every; add.click();
    const r = routines()[0]; if (r) { r.name = name; r.notify = draft.notify; persist(); }
    stack.pop(); render();
  }

  function friendHubCardHtml() {
    const fc = window.ItachiFriend ? window.ItachiFriend.getConfig() : { name: 'Sora', tagline: 'Best Friend · Infinite Memory' };
    const mCount = window.ItachiFriend ? window.ItachiFriend.getMemories().length : 0;
    return `<div class="pp-card pp-team"><div class="pp-orbs"><i></i><i></i><i></i></div><div style="font-size:17px;font-weight:500;">${esc(fc.name)} · Dost</div><small style="color:var(--pp-mut)">Infinite Memory (${mCount} saved) · Is chat ki koi baat kabhi nahi bhoolta</small><div style="display:flex;gap:8px;margin-top:12px;"><button class="pp-btn w" style="flex:1.4;margin-top:0;" data-act="openFriendChat">Chat with ${esc(fc.name)}</button><button class="pp-btn" style="flex:1;margin-top:0;" data-act="friendMemoryVault">Name &amp; Memory</button></div></div>`;
  }

  const S = {
    hub: () => `<div class="pp-top"><button class="pp-circ" data-act="real-settings" aria-label="Settings">⚙</button><button class="pp-circ" ${go('inbox')} aria-label="Inbox">🔔</button><h2 style="margin-left:6px">Prism User</h2><button class="pp-circ" data-act="close" aria-label="Close">→</button></div><div class="pp-body">${row('🕐', 'Automations', '', go('automations'))}${row('🗂️', 'Artifacts', '', go('artifacts'))}${row('🔌', 'Plugins', '', go('plugins'))}
      ${secHead('proj', 'Projects')}${isOpen('proj') ? projectsHtml() : ''}
      ${secHead('team', 'Best Friend (Infinite Memory)', true)}${isOpen('team', true) ? friendHubCardHtml() : ''}
      ${secHead('labs', 'Labs & Tools')}${isOpen('labs') ? `<div class="pp-card pp-labs">${LABS.map((l) => row(l[0], l[1], l[2], `data-act="${l[3]}"`)).join('')}${[['img','Images'],['film','Videos'],['cap','Students'],['hex','Customise'],['code','Python Lab'],['pen','Series Writer'],['star','Bookmarks'],['lock','Private Vault'],['phone','Phone Actions']].map((t) => `<div class="pp-row" data-act="dn:${t[1]}"><span>${svg(t[0])}</span><div class="g">${t[1]}</div></div>`).join('')}</div>` : ''}
      <div class="pp-div"></div><div class="pp-h">Sessions<button class="pp-filter" data-act="sessfilter">${sessFilter} ⌄</button></div>${sessionsHtml()}</div>`,
    settings: () => `${top('data-act="close"', 'Settings')}<div class="pp-body">
      <div class="pp-sec">Account &amp; Models</div>${sr('Manage Account', 'Name, chats &amp; active APIs', 'data-act="gview:sub_account"')}${sr('Models &amp; API Keys', '10+ API Slots (Gemini, Groq, OpenRouter)', sh('modeSheet'))}${sr('Usage &amp; Quota Limits', 'Daily token &amp; request counters', sh('quotaSheet'))}${sr('Incognito Mode', 'Private sessions that do not save to history', '', 'inc')}
      <div class="pp-sec">Security &amp; Backup</div>${sr('Private Vault &amp; Passcode Lock', 'Lock API keys, Worker &amp; private chats', 'data-act="gview:sub_security"')}${sr('Cloudflare Worker Proxy', 'Custom Worker URL &amp; X-Nexa-Key', 'data-act="gview:sub_worker"')}${sr('Backup, Restore &amp; PWA', 'Export/Import full snapshot', 'data-act="gview:sub_backup"')}${sr('<span class="pp-red">Clear Chat History</span>', 'Remove normal chats cleanly', 'data-act="clear"')}
      <div class="pp-sec">Voice &amp; Assistant</div>${sr('Voice &amp; Speech', 'Kavya / Kabir, Neural &amp; Auto-Speak', 'data-act="gview:sub_voice"')}${sr('Live Voice Call Mode', 'Hands-free continuous AI voice call', 'data-act="voice"')}${sr('Memory &amp; Notes', 'Permanent IndexedDB memories', sh('memoryHubSheet'))}${sr('Idle Autopilot', 'Background proactive checks', sh('idleAutopilotSheet'))}
      <div class="pp-sec">Appearance &amp; Diagnostics</div>${sr('Glass Material', 'Smoke Glass (Default), Clear Frosted, Subtle Fluted', 'data-act="glass-finish"')}${sr('Theme &amp; Appearance', 'Obsidian Dark, Pure Black, Pure White', 'data-act="theme"')}${sr('Run Self-Test', 'Verify Calculator, Sandbox &amp; Guard', 'data-act="selftest"')}${sr('App version', 'Prism AI (V203)', '')}</div>`,
    automations: () => `${top('data-act="back"', 'Automations', '<button class="pp-circ" data-act="newauto:-1" aria-label="New automation">＋</button>')}<div class="pp-body"><div class="pp-float"><i>🕐</i><i>✅</i><i>📊</i></div><h3 class="pp-serif">Kaam apne aap</h3><p style="text-align:center;color:var(--pp-mut)">Schedule set karo. App khula rahega to Itachi time par chala dega.</p><div style="text-align:center"><button class="pp-btn w" data-act="newauto:-1">＋ Create new</button></div>${routines().length ? `<div class="pp-h">Aapke automations</div>${routines().map((r, i) => `<div class="pp-srow"><div class="g"><div>${esc(r.name || r.prompt)}</div><small>Har ${Number(r.everyMin) || 30} min · ${esc(String(r.prompt).slice(0, 60))}</small></div><button data-act="delauto:${i}" aria-label="Delete automation">✕</button></div>`).join('')}` : ''}<div class="pp-h" style="font-size:18px">Templates</div><div class="pp-grid">${TPL.map((t, i) => `<div class="pp-tpl" data-act="newauto:${i}"><span style="font-size:22px">${t[0]}</span><b>${t[1]}</b>${t[2]}</div>`).join('')}</div></div>`,
    newauto: () => `${top('data-act="close-form"', 'New Automation', '<button class="pp-circ" data-act="saveauto" aria-label="Save">✓</button>')}<div class="pp-body"><label class="pp-lab" for="ppAName">Name</label><input id="ppAName" class="pp-in" maxlength="60" placeholder="Automation ka naam" value="${esc(draft.name)}"><label class="pp-lab" for="ppAText">Instructions</label><textarea id="ppAText" class="pp-in" rows="4" maxlength="180" placeholder="Yeh automation kya kare?">${esc(draft.text)}</textarea><div class="pp-lab">Trigger</div><div>${EVERY.map((e) => `<button class="pp-chip ${draft.every === e[0] ? 'on' : ''}" data-act="every:${e[0]}">${e[1]}</button>`).join('')}</div><div class="pp-lab">Advanced</div><div class="pp-card"><div class="pp-row" data-act="notify"><div class="g">Notifications</div><div class="pp-sw ${draft.notify ? 'on' : ''}"><i></i></div></div></div></div>`,
    artifacts: () => {
      const isShared = tabs.ar === 'Shared with you';
      let arts = [];
      if (!isShared) {
        try {
          if (typeof collectWorkspaceArtifacts === 'function') {
            arts = collectWorkspaceArtifacts() || [];
          } else {
            const st = appState();
            const chats = (st && Array.isArray(st.chats)) ? st.chats : [];
            chats.forEach((c) => {
              (c.messages || []).forEach((m) => {
                const txt = String(m && m.text || '');
                const matches = txt.match(/```(?:html|css|js|javascript|python|json)?\n[\s\S]*?```/gi) || [];
                matches.forEach((blk, idx) => {
                  const lang = (blk.match(/^```([a-zA-Z0-9]+)/) || [,'code'])[1].toUpperCase();
                  arts.push({ title: `${c.title || 'Chat'} · ${lang} #${idx + 1}`, type: lang, size: blk.length });
                });
              });
            });
          }
        } catch (_) {}
      }
      const listHtml = (!isShared && arts.length)
        ? `<div class="pp-surface-list" style="margin-top:12px;">${arts.slice(0, 25).map((a) => `<div class="pp-row pp-plug" ${sh('workspaceSheet')}><div class="pp-ico">📄</div><div class="g"><div class="pp-plug-title">${esc(a.title || a.name || 'Generated Artifact')}</div><small>${esc(a.type || 'HTML / Code')}${a.size ? ` · ${Math.max(1, Math.round(a.size / 1024))} KB` : ''}</small></div><span class="pp-chev">›</span></div>`).join('')}</div><button class="pp-btn w" style="width:100%;margin-top:10px" ${sh('workspaceSheet')}>Open Agent Workspace</button>`
        : `<div class="pp-empty"><b>${isShared ? 'Nothing shared yet' : 'No files yet'}</b>${isShared ? 'Shared artifacts will appear here' : 'Ask Itachi to build HTML, code, or files — they appear here automatically'}<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px"><button class="pp-btn w" style="margin-top:0" ${sh('workspaceSheet')}>Open Agent Workspace</button><button class="pp-btn" style="width:auto;margin-top:0;padding:14px 20px" data-act="ask-artifact">Generate Artifact</button></div></div>`;
      return `${top('data-act="back"', 'Artifacts')}<div class="pp-body"><div class="pp-seg-tabs">${chips('ar', ['Your artifacts', 'Shared with you'])}</div>${listHtml}</div>`;
    },
    plugins: () => `${top('data-act="back"', 'Plugins & Skills')}<div class="pp-body"><p class="pp-subcopy">Connect tools and run skills directly — no settings detour</p><input id="ppSearch" class="pp-in" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search plugins and skills" aria-label="Search plugins and skills"><div class="pp-seg-tabs">${chips('pl', ['Plugins', 'Skills'])}</div><div class="pp-h">${tabs.pl === 'Plugins' ? 'Plugins' : 'Skills'}</div><div class="pp-surface-list">${PL[tabs.pl].map((p) => `<div class="pp-row pp-plug" data-act="${p[3]}"><div class="pp-ico">${p[0]}</div><div class="g"><div class="pp-plug-title">${p[1]}</div><small>${p[2]}</small></div><span class="pp-chev">›</span></div>`).join('')}</div></div>`,
    inbox: () => {
      const rts = routines();
      const showAll = tabs.ib === 'All';
      const itemsHtml = (showAll && rts.length)
        ? `<div class="pp-surface-list" style="margin-top:12px;">${rts.map((r) => `<div class="pp-row pp-plug" ${go('automations')}><div class="pp-ico">🔔</div><div class="g"><div class="pp-plug-title">${esc(r.name || 'Scheduled Routine')}</div><small>Every ${Number(r.everyMin) || 30} min · ${esc(String(r.prompt || '').slice(0, 56))}</small></div><span class="pp-chev">›</span></div>`).join('')}</div>`
        : `<div class="pp-empty" style="margin-top:26vh"><b>You’re all caught up</b>${showAll ? 'No notifications or scheduled alerts yet' : 'No unread notifications'}<button class="pp-btn w" style="margin-top:18px" ${go('automations')}>Manage Automations</button></div>`;
      return `${top('data-act="back"', 'Inbox', '<button class="pp-circ" data-act="inbox-menu" aria-label="Inbox options">⋮</button>')}<div class="pp-body"><div class="pp-seg-tabs">${chips('ib', ['Unread', 'All'])}</div>${itemsHtml}</div>`;
    },
    discover: () => `${top('data-act="back"', 'Discover', '<button class="pp-circ" data-act="feed">♡</button>')}<div class="pp-body"><form class="pp-dsearch" id="ppDiscSearchForm"><input type="search" id="ppDiscSearchInp" placeholder="Search news or videos..." value="${esc(tabs.dq || '')}" />${tabs.dq ? '<button type="button" class="pp-dclear" id="ppDiscClearBtn" aria-label="Clear">✕</button>' : ''}<button type="submit" class="pp-dbtn">Search</button></form><div class="pp-chips">${chips('dc', ['For You', 'Videos', 'Top Stories', 'Tech & Science', 'Gaming & Anime', 'Business', 'Arts & Culture', 'Sports', 'Entertainment'])}</div><div id="ppFeed"></div></div>`
  };
  const keepDraft = () => { const a = $('#ppAName'), b = $('#ppAText'); if (a) draft.name = a.value; if (b) draft.text = b.value; };
  function render(keep) { const n = stack[stack.length - 1]; if (!n) return; const y = keep ? root.querySelector('.pp-body')?.scrollTop : 0; root.innerHTML = fix(S[n]()); root.classList.add('on'); root.dataset.page = n; if (y) root.querySelector('.pp-body').scrollTop = y; if (n === 'discover') {
      const sf = root.querySelector('#ppDiscSearchForm');
      const si = root.querySelector('#ppDiscSearchInp');
      const cb = root.querySelector('#ppDiscClearBtn');
      if (sf && si) {
        sf.onsubmit = (ev) => { ev.preventDefault(); tabs.dq = si.value.trim(); render(); };
      }
      if (cb) {
        cb.onclick = () => { tabs.dq = ''; render(); };
      }
      loadFeed();
    } }
  const push = (n) => { stack.push(n); render(); };
  function onClick(e) {
    const nb = e.target.closest('[data-nv],[data-nl],[data-ns],[data-nm]');
    if (nb) { const a = feedItems[+(nb.dataset.nv ?? nb.dataset.nl ?? nb.dataset.ns ?? nb.dataset.nm)]; if (!a) return; if (nb.dataset.nv !== undefined) { openDiscoverVideoPlayer(a); return; } if (nb.dataset.nl !== undefined) { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(a.title + '. ' + a.summary)); } catch (_) {} } else if (nb.dataset.ns !== undefined) { (navigator.share ? navigator.share({ title: a.title, url: a.url }) : Promise.resolve()).catch(() => {}); } else if (a.url) window.open(a.url, '_blank', 'noopener'); return; }
    const t = e.target.closest('[data-go],[data-sheet],[data-act],[data-tg],[data-tab],[data-url]'); if (!t) return;
    const d = t.dataset;
    if (d.act && d.act.startsWith('act:')) d.act = d.act.slice(4);
    if (d.go) push(d.go);
    else if (d.sheet) sheet(d.sheet);
    else if (d.tg === 'inc') { document.getElementById('incognitoBtn')?.click(); t.classList.toggle('on'); }
    else if (d.tg) { LS('pp_' + d.tg, tg(d.tg, d.tg === 'ret') ? '0' : '1'); t.classList.toggle('on'); if (d.tg === 'inc') toast(tg('inc') ? 'Incognito ON' : 'Incognito OFF'); }
    else if (d.tab) { const [k, v] = d.tab.split(':'); tabs[k] = v; render(); }
    else if (d.url) window.open(d.url, '_blank', 'noopener');
    else if (d.act === 'back') { stack.pop(); stack.length ? render() : closeAll(); }
    else if (d.act === 'dn:Phone Actions') { closeAll(); if (typeof window.openPhoneActionsModal === 'function') window.openPhoneActionsModal(); }
    else if (d.act && d.act.startsWith('dn:')) { closeAll(); const x = [...document.querySelectorAll('.g-dnav-item')].find((e) => e.textContent.includes(d.act.slice(3))); x ? x.click() : toast('Not available'); }
    else if (d.act && d.act.startsWith('btn:')) { closeAll(); const x = [...document.querySelectorAll('#navDrawer button')].find((e) => e.textContent.includes(d.act.slice(4))); x ? x.click() : toast('Not available'); }
    else if (d.act && d.act.startsWith('sec:')) { const [, k, def] = d.act.split(':'); LS('pp_sec_' + k, isOpen(k, def === '1') ? '0' : '1'); render(true); }
    else if (d.act === 'sessfilter') sheet2('sessfilter');
    else if (d.act && d.act.startsWith('chatmenu:')) { menuChat = d.act.slice(9); sheet2('chatmenu'); }
    else if (d.act && d.act.startsWith('chat:')) openChat(d.act.slice(5));
    else if (d.act === 'newproj') sheet2('newproj');
    else if (d.act && d.act.startsWith('openproj:')) openProject(+d.act.slice(9));
    else if (d.act && d.act.startsWith('delproj:')) { if (confirm('Project delete karein?')) { projects().splice(+d.act.slice(8), 1); persist(); render(true); } }
    else if (d.act === 'teamintro') { slide = 0; sheet2('teamintro'); }
    else if (d.act === 'openFriendChat') { closeAll(); if (window.ItachiFriend) window.ItachiFriend.openChat(); }
    else if (d.act === 'friendMemoryVault') { closeAll(); if (typeof window.openFriendVaultModal === 'function') window.openFriendVaultModal(); }
    else if (d.act === 'backupHub') { closeAll(); if (typeof window.openBackupQuickModal === 'function') window.openBackupQuickModal(); else if (typeof window.runExportBackup === 'function') window.runExportBackup(); }
    else if (d.act === 'phoneActionsHub') { closeAll(); if (typeof window.openPhoneActionsModal === 'function') window.openPhoneActionsModal(); }
    else if (d.act === 'offlineVideoCreator') { closeAll(); window.location.href = 'video-studio.html'; }
    else if (d.act === 'topperStudyCoach') { closeAll(); window.location.href = 'study-topper.html'; }
    else if (d.act === 'open-autonomous') { closeAll(); if (window.ItachiAutonomous && typeof window.ItachiAutonomous.openBoard === 'function') window.ItachiAutonomous.openBoard(); else document.getElementById('agentBoardBtn')?.click(); }
    else if (d.act === 'ask-research') { ask(false); }
    else if (d.act && d.act.startsWith('newauto:')) { const t2 = TPL[+d.act.slice(8)]; draft = { name: t2 ? t2[1] : '', text: t2 ? t2[2] : '', every: t2 && /week/i.test(t2[1] + t2[2]) ? 1440 : 1440, notify: true }; push('newauto'); }
    else if (d.act && d.act.startsWith('every:')) { keepDraft(); draft.every = +d.act.slice(6); render(true); }
    else if (d.act === 'notify') { keepDraft(); draft.notify = !draft.notify; render(true); }
    else if (d.act === 'saveauto') saveAutomation();
    else if (d.act === 'close-form') { stack.pop(); stack.length ? render() : closeAll(); }
    else if (d.act && d.act.startsWith('delauto:')) { window.deleteRoutineItem?.(+d.act.slice(8)); render(true); }
    else if (d.act === 'feed') sheet2('feed');
    else if (d.act === 'lib') { closeAll(); $('#menuBtn')?.click(); }
    else if (d.act === 'close') closeAll();
    else if (d.act === 'ask') ask(false);
    else if (d.act === 'ask-artifact') { closeAll(); const inp = $('#chatInput'); if (inp) { inp.value = 'Ek clean interactive HTML file banao: '; inp.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => inp.focus(), 80); } }
    else if (d.act === 'do') ask(true);
    else if (d.act && d.act.startsWith('easy:')) { window.ItachiQuietSheet?.open(d.act.slice(5)); }
    else if (d.act === 'glass-finish') { window.ItachiQuietSheet?.openGlassFinish(); }
    else if (d.act === 'evolve') { closeAll(); window.ItachiV109Collective?.openEvolutionHub(); }
    else if (d.act === 'ecosystem') { closeAll(); window.__KEEP__ItachiV114Ecosystem__?.openEcosystemHub(); }
    else if (d.act === 'screenshare') { closeAll(); window.__KEEP__ItachiV114ScreenCopilot__?.openScreenCopilotHub(); }
    else if (d.act === 'rsilab') { closeAll(); window.__KEEP__ItachiV114RSI__?.openRSILab(); }
    else if (d.act === 'safetylab') { closeAll(); window.__KEEP__ItachiV114Safety__?.openSafetyLab(); }
    else if (d.act === 'debatelab') { closeAll(); window.ItachiV114Debate?.openDebateLab(); }
    else if (d.act === 'localonnx') { closeAll(); window.ItachiLocalOnnxLLM?.openLocalOnnxHub(); }
    else if (d.act === 'cehlab') { closeAll(); window.ItachiCehLab?.openCehLab(); }
    else if (d.act === 'inbox-menu') { tabs.ib = tabs.ib === 'Unread' ? 'All' : 'Unread'; toast(tabs.ib === 'All' ? 'Showing all alerts' : 'Marked all read'); render(); }
    else if (d.act === 'voice') { closeAll(); ((window.ItachiLiveCall?.open || window.ItachiLiveCall?.start) || (() => toast('Voice call ready')))(); }
    else if (d.act === 'real-settings') { closeAll(); if (typeof window.openGView === 'function') window.openGView('settings'); }
    else if (d.act && d.act.startsWith('gview:')) { closeAll(); const gv = d.act.slice(6); if (typeof window.openGView === 'function') window.openGView(gv); }
    else if (d.act === 'selftest') { closeAll(); if (typeof window.runInAppSelfTest === 'function') window.runInAppSelfTest(); }
    else if (d.act === 'theme') { closeAll(); if (typeof window.openThemePicker === 'function') window.openThemePicker(); else toast('Theme picker: Settings'); }
    else if (d.act === 'clear') { if (confirm('Clear all chat history?')) { try { indexedDB.deleteDatabase('itachi_chats'); } catch (_) {} toast('History cleared (reload)'); } }
  }
  let init = function () {
    if ($('#pplxRoot')) return;
    root = document.createElement('div'); root.id = 'pplxRoot'; root.addEventListener('click', onClick); document.body.appendChild(root);
    root.addEventListener('pointerup', (e) => { if (e.target && e.target.id === 'ppSearch') { try { e.target.focus(); } catch (_) {} } });
    root.addEventListener('input', (e) => { if (e.target.id !== 'ppSearch') return; const q = e.target.value.toLowerCase(); root.querySelectorAll('.pp-plug').forEach((r) => { r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none'; }); });
    (appState()?.chats || []).forEach((c) => seen.set(c.id, (c.messages || []).length));
    (window.__saveStateHooks = window.__saveStateHooks || []).push({ before: tagSessions });
    const L = $('.header-left'), R = $('.header-right');
    const mk = (id, ic, fn) => { const b = document.createElement('button'); b.className = 'pp-circ'; b.id = id; b.innerHTML = svg(EM[ic] || 'user'); b.addEventListener('click', fn); return b; };
    if (L) L.insertBefore(mk('pplxHubBtn', '👤', () => push('hub')), L.firstChild);
    if (R) {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'pp-circ';
      tb.id = 'pplxThemeBtn';
      const syncThemeBtn = () => {
        const isL = document.documentElement.getAttribute('data-ia-theme') === 'light';
        tb.setAttribute('aria-label', isL ? 'Switch to Pure Black Mode' : 'Switch to Pure White Mode');
        tb.title = isL ? 'Black Mode' : 'White Mode';
        tb.innerHTML = isL
          ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
          : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
      };
      tb.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-ia-theme') === 'light' ? 'light' : 'dark';
        const next = cur === 'light' ? 'dark' : 'light';
        try { if (typeof state !== 'undefined') { state.themeMode = next; if (typeof saveState === 'function') saveState(); } } catch (_) {}
        if (typeof window.applyThemeMode === 'function') window.applyThemeMode(next);
        else {
          document.documentElement.setAttribute('data-ia-theme', next);
          document.body.setAttribute('data-ia-theme', next);
          document.documentElement.classList.toggle('light-theme', next === 'light');
          document.body.classList.toggle('light-theme', next === 'light');
        }
        syncThemeBtn();
        toast(next === 'light' ? 'White Mode' : 'Black Mode');
      });
      syncThemeBtn();
      try { new MutationObserver(syncThemeBtn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-ia-theme'] }); } catch (_) {}
      R.insertBefore(tb, R.firstChild);
      R.insertBefore(mk('pplxIncBtn', '🕶', () => {}), tb.nextSibling);
      const nb = mk('pplxDiscBtn', '📰', () => push('discover'));
      nb.setAttribute('aria-label', 'Discover');
      R.insertBefore(nb, R.children[2] || null);
    }
    const w = $('#welcomeScreen');
    // Itachi Agent OS banner removed per user request
    const br = $('#headerBrandTitle'); if (br) br.textContent = 'Prism AI';
    const inp0 = $('#chatInput'); if (inp0) inp0.placeholder = 'Ask anything…';
    const clean = () => { document.querySelectorAll('#welcomeScreen *').forEach((e) => { if (e.children.length < 4 && /Agent Studio/.test(e.textContent) && /Pro Tools/.test(e.textContent) && e.offsetHeight < 80) e.style.display = 'none'; }); };
    clean(); setTimeout(clean, 800);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('on')) closeAll(); });
    window.addEventListener('popstate', () => { if (root.classList.contains('on')) { stack.pop(); stack.length ? render() : closeAll(); } });
  };

  /* ---- bottom sheets: Options / Models / Personalize ---- */
  let sh2, mode = LS('pp_mode') || 'Search';
  const MODES = [['🔍', 'Search', 'Fast answers from your chosen AI', null], ['🔭', 'Deep research', 'In-depth reports and analysis', 'agent'], ['⚖️', 'Model council', 'Multiple AI models at once', 'team', 'Max'], ['▣', 'Computer', 'Autonomous agent for complex tasks', 'agent']];
  const MODELS = [['◈', 'Best', 'Selects the best available model (Smart Router).', 'auto-fallback'], ['♊', 'Gemini', '', 'single'], ['⚡', 'Groq', '', 'single'], ['🌐', 'OpenRouter', '', 'single'], ['🐋', 'DeepSeek', '', 'single'], ['🌬️', 'Mistral', '', 'single'], ['🧠', 'Mini-GPT (offline)', 'Runs on your phone, no API', 'single', 'Offline']];
  let slide = 0, projIcon = '📁';
  const SLIDES = [['Code Reviewer', 'Mere naye changes padho, bugs dhoondo aur fix suggest karo.', 'Milo apne Teammates se'], ['Research Helper', 'Is topic par sources ikattha karo aur short notes banao.', 'Sirf task nahi, poori zimmedari do'], ['Content Planner', 'Agle hafte ke episodes ka plan aur draft taiyar karo.', 'Aapke tools aur context ke saath']];
  const SH = {
    sessfilter: () => `<div class="pp-top" style="padding:0"><h2>Sessions</h2><button class="pp-circ" data-sx="x">✕</button></div><div class="pp-list" style="margin-top:14px">${FILTERS.map((f) => `<div class="pp-row" data-sx="f:${f}"><div class="g">${f}</div>${sessFilter === f ? '<span class="pp-ck">✓</span>' : ''}</div>`).join('')}</div>`,
    chatmenu: () => { const c = appState()?.chats.find((x) => x.id === menuChat) || {}; return `<div class="pp-top" style="padding:0"><h2>${esc(c.title || 'Session')}</h2><button class="pp-circ" data-sx="x">✕</button></div><div class="pp-list" style="margin-top:14px"><div class="pp-row" data-sx="c:pinned"><div class="g">${c.pinned ? 'Unpin' : 'Pin'}</div></div><div class="pp-row" data-sx="c:archived"><div class="g">${c.archived ? 'Unarchive' : 'Archive'}</div></div></div>`; },
    newproj: () => `<div class="pp-top" style="padding:0"><h2>New Project</h2><button class="pp-circ" data-sx="x">✕</button></div><p style="color:var(--pp-mut)">Apne kaam ka context ek jagah rakho.</p><div class="pp-lab">Icon and name</div><div class="pp-icons">${['📁', '🚀', '📚', '💻', '🎬', '🎯'].map((x, i) => `<button class="${i ? '' : 'on'}" data-sx="ico:${x}">${x}</button>`).join('')}</div><input id="ppPName" class="pp-in" maxlength="60" placeholder="Project name" aria-label="Project name"><label class="pp-lab" for="ppPDesc">Description (optional)</label><textarea id="ppPDesc" class="pp-in" rows="3" maxlength="300" placeholder="Kis par kaam kar rahe ho?"></textarea><button class="pp-btn w" style="width:100%;margin-top:16px" data-sx="mkproj">Create Project</button>`,
    teamintro: () => { const v = SLIDES[slide]; return `<div class="pp-top" style="padding:0"><span style="flex:1"></span><button class="pp-circ" data-sx="x">✕</button></div><div class="pp-slide" data-c="${slide}"><div class="pp-role">${v[0]}</div><div class="pp-ask">${v[1]}</div><div class="pp-globe big"><i></i></div></div><h3 class="pp-serif">${v[2]}</h3><div class="pp-dots">${SLIDES.map((_, i) => `<i class="${i === slide ? 'on' : ''}"></i>`).join('')}</div><button class="pp-btn w" style="width:100%" data-sx="slide">${slide < SLIDES.length - 1 ? 'Continue' : 'Try Teammates'}</button>`; },
    opts: () => `<div class="pp-top" style="padding:0"><h2 style="font-size:20px">Options</h2><button class="pp-circ" data-sx="x">✕</button></div><div class="pp-3"><div data-sx="cam"><span>📷</span>Camera</div><div data-sx="img"><span>🖼️</span>Image</div><div data-sx="file"><span>📄</span>File</div></div><div class="pp-sec" style="color:var(--pp-tx);margin:0 0 8px">Add</div><div class="pp-list"><div class="pp-row" data-sx="conn"><span>🔌</span><div class="g">Connectors & Sources</div><span>›</span></div><div class="pp-row" data-sx="screen"><span>🖥️</span><div class="g">Live Screen Share<small>Background Co-Pilot + Floating PiP</small></div><span>›</span></div></div><div class="pp-sec" style="color:var(--pp-tx);margin:18px 0 8px">Modes</div><div class="pp-list">${MODES.map((m) => `<div class="pp-row" data-sx="mode:${m[1]}"><span>${m[0]}</span><div class="g">${m[1]}${m[4] ? `<span class="pp-tag">${m[4]}</span>` : ''}<small>${m[2]}</small></div>${mode === m[1] ? '<span class="pp-ck">✓</span>' : ''}</div>`).join('')}</div>`,
    models: () => { const curM = LS('pp_sel_model') || 'Best'; return `<div class="pp-top" style="padding:0"><h2 style="font-size:20px">Models</h2><button class="pp-circ" data-sx="x">✕</button></div><div class="pp-card" style="margin-top:14px"><div class="pp-row" style="padding:4px" data-sx="m:0"><span>${MODELS[0][0]}</span><div class="g">Best<small>${MODELS[0][2]}</small></div>${curM === 'Best' ? '<span class="pp-ck">✓</span>' : ''}</div></div>${MODELS.slice(1).map((m, i) => `<div class="pp-row" data-sx="m:${i + 1}"><span>${m[0]}</span><div class="g">${m[1]}${m[4] ? `<span class="pp-tag n">${m[4]}</span>` : ''}${m[2] ? `<small>${m[2]}</small>` : ''}</div>${curM === m[1] ? '<span class="pp-ck">✓</span>' : ''}</div>`).join('')}<div class="pp-row" style="margin-top:6px;border-top:1px solid #2e3033;padding-top:14px" data-sx="m_onnx"><span>⚡</span><div class="g">NemoMix-Unleashed 12B (Unlimited Story)<small>Phone 8–12 GB · Install, download &amp; select</small></div><span>›</span></div><div class="pp-row" data-sx="m_keys"><span>🔑</span><div class="g">Configure API Keys &amp; Slots<small>Add or edit Gemini, Groq, OpenRouter keys</small></div><span>›</span></div>`; },
    feed: () => `<div class="pp-top" style="padding:0"><span class="g" style="flex:1"></span><button class="pp-circ" data-sx="x">✕</button></div><h3 style="font:400 26px Georgia,serif;text-align:center;margin:10px 0 6px">Personalize your feed</h3><p style="text-align:center;color:var(--pp-mut);font:18px Georgia,serif">Choose topics to see stories curated just for you</p><div style="text-align:center;margin:22px 0">${['🧬 Tech & Science', '🌐 Business', '🎭 Arts & Culture', '⚽ Sports', '🖥️ Entertainment'].map((t) => `<span class="pp-topic ${(LS('pp_topics') || '').includes(t) ? 'on' : ''}" data-sx="t:${t}">${t}</span>`).join('')}</div><button class="pp-btn" data-sx="save" style="${LS('pp_topics') ? 'background:#e4e5e8;color:#111' : 'opacity:.5'}">Save</button>`
  };
  const sheet2 = (n) => { sh2.innerHTML = fix(`<div class="pp-sheet">${SH[n]()}</div>`); sh2.dataset.n = n; sh2.classList.add('on'); };
  const clickMode = (m) => $(`[data-mode="${m}"]`)?.click();
  function onSheet(e) {
    if (e.target === sh2) return sh2.classList.remove('on');
    const t = e.target.closest('[data-sx]'); if (!t) return; const v = t.dataset.sx;
    if (v === 'x') sh2.classList.remove('on');
    else if (v.startsWith('f:')) { sessFilter = v.slice(2); sh2.classList.remove('on'); render(true); }
    else if (v.startsWith('c:')) { const c = appState()?.chats.find((x) => x.id === menuChat); if (c) { c[v.slice(2)] = !c[v.slice(2)]; persist(); } sh2.classList.remove('on'); render(true); }
    else if (v.startsWith('ico:')) { projIcon = v.slice(4); sh2.querySelectorAll('.pp-icons button').forEach((b) => b.classList.toggle('on', b === t)); }
    else if (v === 'mkproj') { const st = appState(), name = ($('#ppPName')?.value || '').trim(); if (!st) return; if (!name) return toast('Project name likho'); if (!Array.isArray(st.projects)) st.projects = []; st.projects.unshift({ name, desc: ($('#ppPDesc')?.value || '').trim(), icon: projIcon }); projIcon = '📁'; persist(); sh2.classList.remove('on'); render(true); }
    else if (v === 'slide') { if (slide < SLIDES.length - 1) { slide++; sheet2('teamintro'); } else { sh2.classList.remove('on'); closeAll(); window.__KEEP__ItachiV114Ecosystem__?.openEcosystemHub(); } }
    else if (v === 'cam') { sh2.classList.remove('on'); $('#cameraInput')?.click(); }
    else if (v === 'img') { sh2.classList.remove('on'); $('#photoInput')?.click(); }
    else if (v === 'file') { sh2.classList.remove('on'); $('#fileInput')?.click(); }
    else if (v === 'conn') { sh2.classList.remove('on'); stack = []; push('plugins'); }
    else if (v === 'screen') { sh2.classList.remove('on'); window.__KEEP__ItachiV114ScreenCopilot__?.openScreenCopilotHub(); }
    else if (v.startsWith('mode:')) { mode = v.slice(5); LS('pp_mode', mode); const m = MODES.find((x) => x[1] === mode); if (mode === 'Model council' && window.ItachiV109Collective) { sh2.classList.remove('on'); window.ItachiV109Collective.openEvolutionHub(); return; } if (m[3]) clickMode(m[3]); toast(mode); sheet2('opts'); syncSeg(); }
    else if (v === 'm_onnx') { sh2.classList.remove('on'); window.ItachiLocalOnnxLLM?.openLocalOnnxHub(); }
    else if (v === 'm_keys') { sh2.classList.remove('on'); sheet('modeSheet'); }
    else if (v.startsWith('m:')) {
      const m = MODELS[+v.slice(2)];
      const mName = m[1].split(' ')[0];
      LS('pp_sel_model', m[1]);
      const pb = $('#pplxModelPill'); if (pb) pb.textContent = mName;
      sh2.classList.remove('on');
      if (m[1].includes('Mini-GPT')) {
        sheet('mgSheet');
        toast('Mini-GPT (Offline)');
      } else if (m[3] === 'auto-fallback') {
        clickMode('auto-fallback');
        toast('Best (Smart Router)');
      } else {
        clickMode('single');
        try {
          if (typeof state !== 'undefined' && Array.isArray(state.slots)) {
            const match = state.slots.find(s => (s.name || '').toLowerCase().includes(mName.toLowerCase()) || (s.type || '').toLowerCase().includes(mName.toLowerCase()));
            if (match) {
              state.singleId = match.id;
              if (typeof saveState === 'function') saveState();
              if (typeof syncUI === 'function') syncUI();
              toast(match.apiKey ? `${mName} active ✓` : `${mName} selected — add API key in Settings if needed`);
            } else {
              toast(`${mName} selected`);
            }
          }
        } catch (_) { toast(`${mName} selected`); }
      }
    }
    else if (v.startsWith('t:')) { const cur = (LS('pp_topics') || '').split('|').filter(Boolean), x = v.slice(2); const n = cur.includes(x) ? cur.filter((y) => y !== x) : cur.concat(x); LS('pp_topics', n.join('|')); sheet2('feed'); }
    else if (v === 'save') { toast('Feed saved'); sh2.classList.remove('on'); }
  }
  function syncSeg() { document.querySelectorAll('#pplxSeg button').forEach((b) => b.classList.toggle('on', (b.dataset.k === 'agent') === (mode === 'Computer'))); }
  function initSheets() {
    sh2 = document.createElement('div'); sh2.id = 'pplxSheet'; sh2.addEventListener('click', onSheet); document.body.appendChild(sh2);
    const plus = $('#plusBtn'); if (plus) plus.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); sheet2('opts'); }, true);
    const pb2 = $('#primaryActionBtn'), inp = $('#chatInput'); if (!inp) return;
    if (pb2) { const wv = $('#waveIcon'); if (wv) wv.innerHTML = '<path d="M5 10v4M9 6v12M13 3v18M17 8v8M21 11v2"/>';
      pb2.addEventListener('click', (e) => { const si = $('#stopIcon'), cs = si && getComputedStyle(si), busy = !!si && cs.display !== 'none' && cs.visibility !== 'hidden' && si.getBoundingClientRect().width > 0; const att = $('#attachmentPreview'); if (busy || inp.value.trim() || (att && att.children.length)) return; e.stopImmediatePropagation(); e.preventDefault(); (window.ItachiLiveCall?.open || (() => sheet('modeSheet')))(); }, true); }
    const box = (inp.parentElement && inp.parentElement.closest('.composer-bar,[class*="composer"],[class*="input-wrap"],[class*="input-bar"],[class*="input-area"]')) || inp.parentElement; if (box && box !== inp) box.classList.add('pp-comp');
    if (plus && !$('#pplxSeg')) {
      const seg = document.createElement('span'); seg.className = 'pp-seg'; seg.id = 'pplxSeg'; seg.innerHTML = '<button data-k="chat" class="on">'+svg('search')+'</button><button data-k="agent">'+svg('pc')+'</button>';
      seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.k === 'agent' ? 'Computer' : 'Search'; LS('pp_mode', mode); clickMode(b.dataset.k === 'agent' ? 'agent' : 'auto-fallback'); syncSeg(); });
      const pill = document.createElement('button'); pill.className = 'pp-pill'; pill.id = 'pplxModelPill'; pill.textContent = 'Model'; pill.addEventListener('click', () => sheet2('models'));
      plus.after(seg); seg.after(pill); syncSeg();
    }
    /* real incognito: mirror app's own #incognitoBtn */
    const ib = $('#incognitoBtn'), mb = $('#pplxIncBtn'), hb = $('#pplxHubBtn');
    if (ib && mb) {
      mb.onclick = null; mb.addEventListener('click', () => ib.click());
      const sync = () => { const on = ib.classList.contains('active-incognito'); mb.classList.toggle('on', on); if (hb) hb.innerHTML = svg(on ? 'ring' : 'user'); const w = $('#welcomeScreen'); let n = $('#pplxInc'); if (on && w && !n) { n = document.createElement('div'); n.id = 'pplxInc'; n.className = 'pp-inc'; n.innerHTML = '<b>Incognito Mode</b>Prism doesn’t save your activity in incognito mode, and sessions won’t appear in your library after you close them.'; const hc = w.querySelector('.g-home-center'); const ez = w.querySelector('#iaEasyLaunchBar'); if (hc && ez) hc.insertBefore(n, ez); else if (hc) hc.appendChild(n); else w.appendChild(n); } else if (!on && n) n.remove(); };
      new MutationObserver(sync).observe(ib, { attributes: true, attributeFilter: ['class'] }); sync();
    }
  }
  const prevInit = init; init = function () { prevInit(); initSheets(); };

  function tidyDrawer() {
    const dr = $('#navDrawer'); if (!dr) return;
    dr.querySelectorAll('.g-dnav-item').forEach((e) => { if (/Images|Students|Customise|Videos|Python Lab|Series Writer|Private Vault|Bookmarks/.test(e.textContent)) e.classList.add('pp-hide'); });
    dr.querySelectorAll('button').forEach((b) => { if (/Export chats|Feedback \(training\)/.test(b.textContent)) b.classList.add('pp-hide'); });
    dr.querySelectorAll('.g-drawer-sec-head').forEach((e) => { if (/Series & Vault/.test(e.textContent)) e.classList.add('pp-hide'); });
    [['#gDrawerTopSetBtn', 'gear'], ['#gDrawerTopNotifBtn', 'bell'], ['#gDrawerSearchBtn', 'search']].forEach(([q, n]) => { const b = $(q); if (b && !b.querySelector('svg')) b.innerHTML = svg(n); });
    const topSet = $('#gDrawerTopSetBtn');
    if (topSet && !topSet.dataset.v126Wired) {
      topSet.dataset.v126Wired = '1';
      topSet.addEventListener('click', () => {
        if (typeof closeDrawer === 'function') closeDrawer();
        if (typeof window.openGView === 'function') window.openGView('settings');
        else push('settings');
      });
    }
    const topNotif = $('#gDrawerTopNotifBtn');
    if (topNotif && !topNotif.dataset.v126Wired) {
      topNotif.dataset.v126Wired = '1';
      topNotif.addEventListener('click', () => {
        if (typeof closeDrawer === 'function') closeDrawer();
        push('inbox');
      });
    }
  }
  let _td; const prevInit2 = init; init = function () { prevInit2(); tidyDrawer(); setTimeout(tidyDrawer, 700); const dr = $('#navDrawer'); if (dr) new MutationObserver(() => { clearTimeout(_td); _td = setTimeout(tidyDrawer, 120); }).observe(dr, { childList: true, subtree: true }); };
  window.ItachiPplxUI = { open: (n) => push(n || 'hub'), version: 'pplx-1' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

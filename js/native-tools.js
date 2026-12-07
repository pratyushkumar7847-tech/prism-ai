/* ============================================================================
 * js/native-tools.js — Universal Native Tool-Calling Engine (V157)
 * Works with ANY selected model/provider:
 *   - Google Gemini (functionDeclarations / functionCall / functionResponse)
 *   - OpenAI-compatible (Groq, OpenRouter, OpenAI, DeepSeek, Ollama, Custom)
 * ============================================================================ */
(function () {
  'use strict';

  const DYNAMIC_HANDLERS = Object.create(null);

  const TOOL_DEFS = [
    {
      name: 'search_second_brain',
      description: 'Search the user\'s private saved notes, links, and shared items in Second Brain.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keywords or topic to search in saved notes.' }
        },
        required: ['query']
      }
    },
    {
      name: 'save_second_brain_note',
      description: 'Save a new note, fact, or link into the user\'s private Second Brain.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short title for the note.' },
          text: { type: 'string', description: 'Main content of the note.' },
          url: { type: 'string', description: 'Optional URL if relevant.' }
        },
        required: ['title', 'text']
      }
    },
    {
      name: 'add_reminder',
      description: 'Add a reminder or to-do task for the user.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'What to remind the user about.' },
          dueDate: { type: 'string', description: 'Optional due date or time (e.g. 2026-12-03 or tomorrow 7 PM).' }
        },
        required: ['text']
      }
    },
    {
      name: 'get_daily_brief',
      description: 'Get the user\'s pending reminders and recent Second Brain notes for today.',
      parameters: {
        type: 'object',
        properties: {}
      }
    },
    {
      name: 'web_search',
      description: 'Search the live web using the configured Cloudflare Worker /search API (Tavily or Brave).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Web search query.' }
        },
        required: ['query']
      }
    }
  ];

  function getOpenAITools() {
    return TOOL_DEFS.map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }
    }));
  }

  function getGeminiTools() {
    return [{
      functionDeclarations: TOOL_DEFS.map(t => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }))
    }];
  }

  function isEnabled() {
    try {
      return localStorage.getItem('itachi_native_tools_enabled') !== 'false';
    } catch (_) {
      return true;
    }
  }

  async function executeToolCall(name, rawArgs, ctx) {
    let args = rawArgs || {};
    if (typeof args === 'string') {
      try { args = JSON.parse(args); } catch (_) { args = {}; }
    }
    const brain = window.ItachiBrain;

    try {
      if (name === 'search_second_brain') {
        const q = String(args.query || '').trim();
        const hits = brain ? brain.searchNotes(q, 6) : [];
        return JSON.stringify({ ok: true, query: q, count: hits.length, notes: hits });
      }

      if (name === 'save_second_brain_note') {
        const saved = brain ? brain.addNote({
          title: args.title || 'Saved Note',
          text: args.text || '',
          url: args.url || '',
          source: 'native_tool'
        }) : null;
        return JSON.stringify({ ok: Boolean(saved), note: saved });
      }

      if (name === 'add_reminder') {
        const rem = brain ? brain.addReminder(args.text || '', args.dueDate || '') : null;
        return JSON.stringify({ ok: Boolean(rem), reminder: rem });
      }

      if (name === 'get_daily_brief') {
        const brief = brain ? brain.getDailyBrief() : { pendingCount: 0, pendingReminders: [], recentNotes: [] };
        return JSON.stringify({ ok: true, brief });
      }

      if (name === 'web_search') {
        const q = String(args.query || '').trim();
        const workerBase = String((ctx && ctx.workerUrl) || '').replace(/\/+$/, '');
        if (!workerBase) {
          return JSON.stringify({ ok: false, error: 'Worker URL not configured in Settings for /search.' });
        }
        const r = await fetch(workerBase + '/search?q=' + encodeURIComponent(q));
        const d = await r.json().catch(() => ({ ok: false, error: 'Invalid JSON from /search' }));
        return JSON.stringify(d);
      }

      if (DYNAMIC_HANDLERS[name]) {
        const dynRes = await DYNAMIC_HANDLERS[name](args, ctx || {});
        return typeof dynRes === 'string' ? dynRes : JSON.stringify(dynRes);
      }

      return JSON.stringify({ ok: false, error: 'Unknown tool: ' + name });
    } catch (err) {
      return JSON.stringify({ ok: false, error: String(err && err.message || 'Tool execution failed') });
    }
  }

  function registerDynamicTool(def, handler) {
    if (!def || !def.name || typeof handler !== 'function') return false;
    const idx = TOOL_DEFS.findIndex(t => t.name === def.name);
    const cleanDef = {
      name: String(def.name),
      description: String(def.description || 'Self-built dynamic tool'),
      parameters: def.parameters || { type: 'object', properties: { input: { type: 'string', description: 'Input text or JSON' } } }
    };
    if (idx >= 0) TOOL_DEFS[idx] = cleanDef;
    else TOOL_DEFS.push(cleanDef);
    DYNAMIC_HANDLERS[cleanDef.name] = handler;
    return true;
  }

  function unregisterDynamicTool(name) {
    const idx = TOOL_DEFS.findIndex(t => t.name === name);
    if (idx >= 0 && DYNAMIC_HANDLERS[name]) TOOL_DEFS.splice(idx, 1);
    delete DYNAMIC_HANDLERS[name];
    return true;
  }

  function listDynamicTools() {
    return Object.keys(DYNAMIC_HANDLERS);
  }

  window.ItachiNativeTools = {
    TOOL_DEFS,
    getOpenAITools,
    getGeminiTools,
    isEnabled,
    executeToolCall,
    registerDynamicTool,
    unregisterDynamicTool,
    listDynamicTools
  };
})();

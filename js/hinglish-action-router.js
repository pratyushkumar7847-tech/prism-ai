/* ============================================================================
 * js/hinglish-action-router.js — Hinglish Action Model & Local Tool Bridge (V160)
 * 1. Parses <tool_call>{...}</tool_call> from local ONNX / Hinglish fine-tuned models
 * 2. Executes matched tool via window.ItachiNativeTools.executeToolCall
 * 3. Provides zero-latency offline Hinglish intent detection for Reminders, Notes & Brief
 * ============================================================================ */
(function () {
  'use strict';

  const TOOL_TAG_RE = /<tool_call>\s*(\{[\s\S]*?\})\s*<\/tool_call>/i;

  function parseToolCallFromText(modelText) {
    const m = String(modelText || '').match(TOOL_TAG_RE);
    if (!m) return null;
    try {
      const obj = JSON.parse(m[1]);
      if (obj && typeof obj.name === 'string') {
        return { name: obj.name, arguments: obj.arguments || {} };
      }
    } catch (_) {}
    return null;
  }

  function detectOfflineHinglishAction(userText) {
    const raw = String(userText || '').trim();
    const low = raw.toLowerCase();
    if (!raw) return null;

    if (/(daily brief|aaj ka brief|aaj kya karna|pending reminder|kitne reminder|subah ka brief)/i.test(low)) {
      return { name: 'get_daily_brief', arguments: {} };
    }
    if (/(reminder|yaad dila|yaad rakhna)/i.test(low) && /(laga|set|daal|bata|kar|hai|baje|kal|aaj|subah|shaam|raat)/i.test(low)) {
      const dueMatch = raw.match(/(kal|aaj|parso|subah|shaam|raat|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\s*(?::\d{2})?\s*(?:am|pm|baje))/i);
      return {
        name: 'add_reminder',
        arguments: { text: raw, dueDate: dueMatch ? dueMatch[0] : '' }
      };
    }
    if (/(save kar|note bana|note likh|second brain mein daal|notes mein add)/i.test(low)) {
      const cleaned = raw.replace(/^.*?(save kar(?:o| lo| do)?|note bana(?:o)?|note likh(?:o| lo)?|daal do|add karo)\s*[:\-]?\s*/i, '').trim() || raw;
      return {
        name: 'save_second_brain_note',
        arguments: { title: cleaned.slice(0, 42), text: cleaned }
      };
    }
    if (/(note|notes|second brain).*(dhoondh|dhundh|nikal|dikha|search|check|kahan|batao)/i.test(low)) {
      const q = raw.replace(/(mere|mera|notes|note|second brain|mein|me|se|ka|ki|ke|dhoondho|dhundho|nikalo|dikhao|search|karo|batao|kahan|hai|wala|wale)/gi, ' ').replace(/\s+/g, ' ').trim();
      return { name: 'search_second_brain', arguments: { query: q || raw } };
    }
    if (/(study section|topper study|padhai ka plan|model paper|syllabus pdf|maths ki taiyari|exam plan)/i.test(low)) {
      return { name: '__topper_study__', arguments: {} };
    }
    if (/(video bana|reel bana|shorts bana|webm bana|video creator kholo|offline video)/i.test(low)) {
      const topic = raw.replace(/(ek|mujhe|video|reel|shorts|webm|banao|bana do|banana hai|creator|kholo|offline|par|pe|ka|ki|ke)/gi, ' ').replace(/\s+/g, ' ').trim();
      return { name: '__offline_video__', arguments: { topic: topic || raw } };
    }
    if (/(apne aap ko scan|khud ko scan|kya feature missing|kya kami hai|self scan|missing feature)/i.test(low)) {
      return { name: '__self_inspect__', arguments: {} };
    }
    if (/(naya feature bana|missing feature bana|khud ko upgrade|self build|feature jod|auto build)/i.test(low)) {
      return { name: '__self_build__', arguments: { goal: raw } };
    }
    if (typeof window !== 'undefined' && window.ItachiSelfBuiltTools) {
      for (const id of Object.keys(window.ItachiSelfBuiltTools)) {
        const entry = window.ItachiSelfBuiltTools[id];
        const tn = entry && entry.spec && entry.spec.toolName;
        if (!tn) continue;
        if ((id === 'unit_converter' && /(-?\d+(?:\.\d+)?)\s*[a-z°]+\s*(?:to|in|->|mein)\s*[a-z°]+/i.test(low)) ||
            (id === 'formula_quick_solver' && /(ohm|quad|speed|ke\s+m=|\d+\s*(?:%|pct)?\s*of\s*\d+)/i.test(low)) ||
            (id === 'secure_password_gen' && /(password|pass).*?(bana|generate|de)/i.test(low))) {
          return { name: tn, arguments: { input: raw } };
        }
      }
    }
    return null;
  }

  async function runModelOutputOrFallback(userText, modelOutputText, ctx) {
    const parsed = parseToolCallFromText(modelOutputText) || detectOfflineHinglishAction(userText);
    if (!parsed || !window.ItachiNativeTools || typeof window.ItachiNativeTools.executeToolCall !== 'function') {
      return { executed: false, tool: null, result: null };
    }
    if (parsed.name === '__topper_study__') {
      window.location.href = 'study-topper.html';
      return { executed: true, tool: parsed, result: { ok: true } };
    }
    if (parsed.name === '__offline_video__' && window.ItachiOfflineVideoEngine) {
      window.location.href = 'video-studio.html?topic=' + encodeURIComponent((parsed.arguments && parsed.arguments.topic) || '');
      return { executed: true, tool: parsed, result: { ok: true, topic: (parsed.arguments && parsed.arguments.topic) || '' } };
    }
    if (parsed.name === '__self_inspect__' && window.__KEEP__ItachiV114RSI__ && window.__KEEP__ItachiV114RSI__.inspectSelfCapabilities) {
      const scan = window.__KEEP__ItachiV114RSI__.inspectSelfCapabilities();
      return { executed: true, tool: parsed, result: scan };
    }
    if (parsed.name === '__self_build__' && window.__KEEP__ItachiV114RSI__ && window.__KEEP__ItachiV114RSI__.buildAndInstallMissingFeature) {
      const built = await window.__KEEP__ItachiV114RSI__.buildAndInstallMissingFeature();
      return { executed: true, tool: parsed, result: built };
    }
    const resultStr = await window.ItachiNativeTools.executeToolCall(parsed.name, parsed.arguments, ctx || {});
    let resultObj = resultStr;
    try { resultObj = JSON.parse(resultStr); } catch (_) {}
    return { executed: true, tool: parsed, result: resultObj };
  }

  function formatActionReply(actionRes) {
    if (!actionRes || !actionRes.executed || !actionRes.tool) return '';
    const name = actionRes.tool.name;
    const res = actionRes.result || {};
    if (name === 'add_reminder') {
      const rem = res.reminder || actionRes.tool.arguments || {};
      return `✅ **रिमाइंडर सेव हो गया:** ${rem.text || ''}${rem.dueDate ? ' (' + rem.dueDate + ')' : ''}`;
    }
    if (name === 'save_second_brain_note') {
      const n = res.note || actionRes.tool.arguments || {};
      return `📝 **Second Brain में सेव हो गया:** ${n.title || 'Note'} — ${n.text || ''}`;
    }
    if (name === 'search_second_brain') {
      const notes = Array.isArray(res.notes) ? res.notes : [];
      if (!notes.length) return `🔍 Second Brain में "${res.query || ''}" से जुड़ा कोई नोट नहीं मिला।`;
      return `🔍 **Second Brain रिज़ल्ट्स (${notes.length}):**\n` + notes.map((n, i) => `${i + 1}. **${n.title}** — ${n.text}${n.url ? ' (' + n.url + ')' : ''}`).join('\n');
    }
    if (name === 'get_daily_brief') {
      const b = res.brief || {};
      const rems = Array.isArray(b.pendingReminders) ? b.pendingReminders : [];
      const notes = Array.isArray(b.recentNotes) ? b.recentNotes : [];
      const remTxt = rems.length ? rems.map((r, i) => `${i + 1}. ${r.text}${r.dueDate ? ' (' + r.dueDate + ')' : ''}`).join('\n') : 'कोई पेंडिंग रिमाइंडर नहीं।';
      const noteTxt = notes.length ? notes.slice(0, 3).map((n, i) => `${i + 1}. **${n.title}** — ${n.text}`).join('\n') : 'कोई हालिया नोट नहीं।';
      return `📋 **आज का Daily Brief:**\n\n**Pending Reminders (${rems.length}):**\n${remTxt}\n\n**Recent Notes:**\n${noteTxt}`;
    }
    if (name === '__topper_study__') {
      return '🎓 **Topper Study Coach पेज खुल रहा है!** यहाँ अपना सिलेबस PDF, पेपर की तारीख और गणित के 5-टाइप सवाल शुरू करें।';
    }
    if (name === '__offline_video__') {
      return `🎬 **Offline AI Video Engine खुल गया है!**\nटॉपिक: **${res.topic || 'Custom'}** — अब **Generate & Render .webm** पर टैप करें।`;
    }
    if (name === '__self_inspect__') {
      const gaps = Array.isArray(res.missingGaps) ? res.missingGaps : [];
      const gapList = gaps.length ? gaps.map((g, i) => `${i + 1}. **${g.title}** — ${g.whyMissing}`).join('\n') : 'सभी बिल्ट-इन फ़ीचर्स पहले से मौजूद हैं!';
      return `🔍 **Self-Inspection रिपोर्ट:**\n• Active Engines: ${res.loadedEngines ? res.loadedEngines.length : 0} | Native Tools: ${res.activeTools ? res.activeTools.length : 0} | Self-Built: ${res.selfBuiltCount || 0}\n\n**Missing Features (${gaps.length}):**\n${gapList}`;
    }
    if (name === '__self_build__') {
      if (res.ok && res.spec) {
        return `🧬 **नया फ़ीचर खुद बनाकर जोड़ दिया गया!**\n• **${res.spec.title}** (\`${res.spec.toolName}\`)\n• Sandbox Test: ✅ Pass\n• Output: ${res.sampleOutput || ''}`;
      }
      return `⚠️ **Self-Build Status:** ${res.msg || 'Complete'}`;
    }
    if (res && typeof res.output === 'string') {
      return `⚡ **${name}:**\n${res.output}`;
    }
    return `⚡ **Action Done (${name}):** ` + (typeof res === 'string' ? res : JSON.stringify(res));
  }

  window.ItachiHinglishAction = {
    parseToolCallFromText,
    detectOfflineHinglishAction,
    runModelOutputOrFallback,
    formatActionReply
  };
})();

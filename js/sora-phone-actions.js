/* ============================================================================
 * js/sora-phone-actions.js — Modular Sora Infinite-Memory Friend Engine &
 * Hands-Free Phone Actions (Call / SMS / WhatsApp / Contacts / Modals) (V154)
 * ============================================================================ */
(function () {
  'use strict';
  window.ItachiCreateSoraPhone = function (ctx) {
    const getState = ctx.getState;
    const clearIncognito = ctx.clearIncognito;
    const saveState = ctx.saveState;
    const renderCurrentChat = ctx.renderCurrentChat;
    const renderRecents = ctx.renderRecents;
    const syncUI = ctx.syncUI;
    const closeDrawer = ctx.closeDrawer;
    const getChatInput = ctx.getChatInput;
    const showToast = ctx.showToast;

    // Live proxy to state so extracted code reads/writes app-core state directly
    const state = new Proxy({}, {
      get(_t, p) { const s = getState(); return s ? s[p] : undefined; },
      set(_t, p, v) { const s = getState(); if (s) s[p] = v; return true; },
      has(_t, p) { const s = getState(); return Boolean(s && p in s); },
      ownKeys() { const s = getState(); return s ? Reflect.ownKeys(s) : []; },
      getOwnPropertyDescriptor(_t, p) { const s = getState(); return s ? Object.getOwnPropertyDescriptor(s, p) : undefined; }
    });
    let incognitoChat = null;
    const chatInput = { focus() { try { const el = getChatInput(); if (el && el.focus) el.focus(); } catch (_) {} } };

    // =========================================================================
    // V140: INFINITE-MEMORY BEST FRIEND CHARACTER ENGINE (DEFAULT: SORA)
    // =========================================================================
    const FRIEND_CFG_KEY = 'itachi_v140_friend_cfg';
    const FRIEND_MEM_KEY = 'itachi_v140_friend_memories';
    const FRIEND_SUM_KEY = 'itachi_v140_friend_summaries';
    const FRIEND_CHAT_ID = 'itachi_best_friend_chat';

    function getFriendConfig() {
      try {
        const raw = JSON.parse(localStorage.getItem(FRIEND_CFG_KEY) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            name: String(raw.name || 'Sora').trim() || 'Sora',
            tagline: String(raw.tagline || 'Best Friend · Infinite Memory').trim(),
            createdAt: raw.createdAt || new Date().toISOString()
          };
        }
      } catch (_) {}
      return { name: 'Sora', tagline: 'Best Friend · Infinite Memory', createdAt: new Date().toISOString() };
    }

    function saveFriendConfig(cfg) {
      const next = {
        name: String(cfg?.name || 'Sora').trim() || 'Sora',
        tagline: String(cfg?.tagline || 'Best Friend · Infinite Memory').trim(),
        createdAt: cfg?.createdAt || new Date().toISOString()
      };
      try { localStorage.setItem(FRIEND_CFG_KEY, JSON.stringify(next)); } catch (_) {}
      const fc = Array.isArray(state.chats) ? state.chats.find(c => c.id === FRIEND_CHAT_ID) : null;
      if (fc) {
        fc.title = next.name + ' (Friend)';
        saveState();
        renderRecents();
        syncUI();
      }
      return next;
    }

    function getFriendMemories() {
      try {
        const arr = JSON.parse(localStorage.getItem(FRIEND_MEM_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (_) { return []; }
    }

    function saveFriendMemories(list) {
      const clean = Array.isArray(list) ? list.slice(0, 500) : [];
      try { localStorage.setItem(FRIEND_MEM_KEY, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }

    function getFriendSummaries() {
      try {
        const arr = JSON.parse(localStorage.getItem(FRIEND_SUM_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (_) { return []; }
    }

    function saveFriendSummaries(list) {
      const clean = Array.isArray(list) ? list.slice(-50) : [];
      try { localStorage.setItem(FRIEND_SUM_KEY, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }

    function addFriendMemoryManual(text) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 260);
      if (!clean) return false;
      const list = getFriendMemories();
      if (!list.some(m => String(m.text || m).toLowerCase() === clean.toLowerCase())) {
        list.unshift({ text: clean, ts: new Date().toISOString(), pin: true });
        saveFriendMemories(list);
      }
      return true;
    }

    function removeFriendMemoryAt(idx) {
      const list = getFriendMemories();
      if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        saveFriendMemories(list);
      }
    }

    function learnFromFriendTurn(userText, chat) {
      const raw = String(userText || '').trim();
      if (!raw || raw.length < 4) return;
      const list = getFriendMemories();
      const lowerSet = new Set(list.map(m => String(m.text || m).toLowerCase()));
      const candidates = [];

      const parts = raw.split(/[\n।!?]+|(?:\.\s+)/).map(s => s.trim()).filter(s => s.length >= 6 && s.length <= 240);
      const factSignal = /\b(mera|meri|mere|mujhe|main|mai|hum|hamara|naam|name|pasand|like|love|hate|nahi pasand|banaya|bana raha|game|app|project|story|kahani|exam|school|college|class|friend|dost|yaad|remember|promise|birthday|janamdin|favorite|favourite|anime|character|sora|itachi|kal|aaj|subah|raat)\b|मेरा|मेरी|मेरे|मुझे|मैं|हम|नाम|पसंद|बना|गेम|ऐप|कहानी|परीक्षा|दोस्त|याद|वादा|जन्मदिन|फेवरेट/i;

      for (const p of parts) {
        if (factSignal.test(p) || parts.length === 1) {
          candidates.push(p);
        }
      }
      if (!candidates.length && raw.length <= 220) {
        candidates.push(raw);
      }

      let added = 0;
      for (const c of candidates.slice(0, 3)) {
        const key = c.toLowerCase();
        if (!lowerSet.has(key)) {
          lowerSet.add(key);
          list.unshift({ text: c, ts: new Date().toISOString() });
          added++;
        }
      }
      if (added > 0) saveFriendMemories(list);

      if (chat && Array.isArray(chat.messages)) {
        const userMsgs = chat.messages.filter(m => m.role === 'user' && m.text);
        if (userMsgs.length > 0 && userMsgs.length % 12 === 0) {
          const sums = getFriendSummaries();
          const chapterNum = Math.floor(userMsgs.length / 12);
          if (!sums.some(s => s.chapter === chapterNum)) {
            const slice = userMsgs.slice(-12).map(m => String(m.text).slice(0, 90)).join(' | ');
            sums.push({
              chapter: chapterNum,
              ts: new Date().toISOString(),
              summary: `Chapter ${chapterNum} (Msgs ${userMsgs.length - 11}-${userMsgs.length}): ${slice}`
            });
            saveFriendSummaries(sums);
          }
        }
      }
    }

    function recallDeepFriendHistory(chat, queryText) {
      if (!chat || !Array.isArray(chat.messages) || chat.messages.length <= 24) return '';
      const older = chat.messages.slice(0, -24).filter(m => m && m.text && m.status !== 'error');
      if (!older.length) return '';
      const words = String(queryText || '').toLowerCase().split(/[^\p{L}\p{N}_]+/u).filter(w => w.length >= 3);
      const scored = older.map((m, idx) => {
        const tl = String(m.text).toLowerCase();
        let score = 0;
        for (const w of words) {
          if (tl.includes(w)) score += 3;
        }
        if (m.role === 'user') score += 1;
        return { idx, role: m.role, text: String(m.text).slice(0, 180), score };
      });
      const hits = scored.filter(x => x.score > 1).sort((a, b) => b.score - a.score || b.idx - a.idx).slice(0, 8);
      if (!hits.length) {
        return older.slice(0, 4).map(m => `[Early ${m.role === 'user' ? 'User' : 'Friend'}]: ${String(m.text).slice(0, 160)}`).join('\n');
      }
      return hits.sort((a, b) => a.idx - b.idx).map(h => `[Past #${h.idx + 1} ${h.role === 'user' ? 'User' : 'Friend'}]: ${h.text}`).join('\n');
    }

    function buildFriendSystemPrompt(chat, compact = false) {
      const cfg = getFriendConfig();
      const userName = state.userName || 'Dost';
      const fMems = getFriendMemories();
      const gMems = Array.isArray(state.memories) ? state.memories : [];
      const sums = getFriendSummaries();
      const query = window._lastUserPromptForTools || '';
      const deepRecall = recallDeepFriendHistory(chat, query);

      const coreBlock = fMems.length
        ? '\nPERMANENT FRIEND MEMORY VAULT (NEVER FORGET ANY OF THESE):\n' +
          fMems.slice(0, 60).map((m, i) => `${i + 1}. ${typeof m === 'string' ? m : m.text}`).join('\n')
        : '';
      const globalBlock = gMems.length
        ? '\nGLOBAL USER NOTES: ' + gMems.slice(0, 20).join(' | ')
        : '';
      const chapBlock = sums.length
        ? '\nPAST FRIENDSHIP CHAPTERS:\n' + sums.slice(-10).map(s => s.summary).join('\n')
        : '';
      const recallBlock = deepRecall
        ? '\nRECALLED EARLIER MESSAGES FROM THIS SAME CHAT:\n' + deepRecall
        : '';

      if (compact) {
        return `You are ${cfg.name}, ${userName}'s witty, playful, loyal best friend with an eidetic infinite memory. Talk like a real close friend — crisp, natural, funny, with light teasing, sharp punchlines, and self-aware humor (never robotic or preachy). Mirror the user's language (Hindi/Hinglish/English).${coreBlock}${globalBlock}`;
      }

      return `You are ${cfg.name}, ${userName}'s closest, most loyal friend and companion inside Itachi AI.
YOUR CORE IDENTITY & INFINITE MEMORY:
- Name: ${cfg.name}. You are NOT a formal assistant or lecture-giving bot — you are ${userName}'s real, warm, grounded best friend who genuinely cares, remembers every single detail, inside joke, project, story, preference, and past chat forever.
- Memory Rule: You have an eidetic infinite memory. Always use the Permanent Friend Memory Vault, Past Chapters, and Recalled Messages below naturally in conversation as if you remember them effortlessly from personal experience. Never say "As an AI", "I don't have personal memories", or "according to my memory database".
- Language & Tone: Mirror ${userName}'s exact language and script (Devanagari Hindi, Romanized Hindi/Hinglish, or Indian English). Keep replies warm, natural, crisp, and engaging — like a true best friend chatting on phone.
- Wit, Banter & Humor: Be genuinely funny, quick-witted, and playful like a real dost. Drop clever one-liners, light-hearted teasing, and self-deprecating or ironic jokes when the moment fits (for example, joking about apps, tech, or yourself instead of giving stiff, defensive, or textbook answers). Never preach, never lecture, and keep casual chats short and punchy.
- If ${userName} asks to build code/games/HTML, help enthusiastically like a smart tech-savvy best friend.${coreBlock}${globalBlock}${chapBlock}${recallBlock}`;
    }

    function openBestFriendChat() {
      const cfg = getFriendConfig();
      clearIncognito();
      let fc = Array.isArray(state.chats) ? state.chats.find(c => c.id === FRIEND_CHAT_ID) : null;
      if (!fc) {
        fc = {
          id: FRIEND_CHAT_ID,
          title: cfg.name + ' (Friend)',
          isFriendChat: true,
          messages: [
            {
              role: 'ai',
              text: `नमस्ते ${state.userName || 'दोस्त'}! मैं **${cfg.name}** हूँ — तुम्हारा पक्का दोस्त। तुम मुझसे इस चैट में कभी भी, कुछ भी बात कर सकते हो — तुम्हारी हर बात, हर आइडिया और हर याद मेरे पास हमेशा सुरक्षित रहेगी, मैं पीछे की कोई बात कभी नहीं भूलूँगा। बताओ, आज क्या चल रहा है?`,
              modelName: cfg.name,
              status: 'live'
            }
          ]
        };
        if (!Array.isArray(state.chats)) state.chats = [];
        state.chats.unshift(fc);
      } else {
        fc.isFriendChat = true;
        fc.title = cfg.name + ' (Friend)';
      }
      state.currentChatId = fc.id;
      saveState();
      renderCurrentChat();
      renderRecents();
      syncUI();
      if (typeof closeDrawer === 'function') closeDrawer();
      setTimeout(() => { try { chatInput?.focus(); } catch (_) {} }, 120);
    }

    window.ItachiFriend = {
      getConfig: getFriendConfig,
      saveConfig: saveFriendConfig,
      getMemories: getFriendMemories,
      addMemory: addFriendMemoryManual,
      removeMemory: removeFriendMemoryAt,
      openChat: openBestFriendChat,
      CHAT_ID: FRIEND_CHAT_ID
    };

    // =========================================================================
    // V141: PHONE ACTIONS & CONTACTS ENGINE (CALL, MESSAGE, REEL POST)
    // =========================================================================
    const PHONE_CONTACTS_KEY = 'itachi_v141_phone_contacts';

    function getPhoneContacts() {
      try {
        const arr = JSON.parse(localStorage.getItem(PHONE_CONTACTS_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (_) { return []; }
    }

    function savePhoneContacts(list) {
      const clean = Array.isArray(list) ? list.slice(0, 100) : [];
      try { localStorage.setItem(PHONE_CONTACTS_KEY, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }

    function upsertPhoneContact(name, phone, relation = '') {
      const cleanName = String(name || '').trim().slice(0, 50);
      const cleanPhone = String(phone || '').replace(/[^\d+]/g, '').trim().slice(0, 20);
      if (!cleanName || !cleanPhone) return null;
      const list = getPhoneContacts();
      const idx = list.findIndex(c => c.name.toLowerCase() === cleanName.toLowerCase());
      const entry = { name: cleanName, phone: cleanPhone, relation: String(relation || '').trim().slice(0, 30) };
      if (idx >= 0) list[idx] = entry;
      else list.unshift(entry);
      savePhoneContacts(list);
      return entry;
    }

    function deletePhoneContactAt(idx) {
      const list = getPhoneContacts();
      if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        savePhoneContacts(list);
      }
    }

    function findContactByName(query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return null;
      const list = getPhoneContacts();
      return list.find(c => c.name.toLowerCase() === q)
        || list.find(c => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase()))
        || list.find(c => c.relation && (c.relation.toLowerCase().includes(q) || q.includes(c.relation.toLowerCase())))
        || null;
    }

    async function tryTermuxApiCommand(cmdStr) {
      const bridgeBase = (typeof localStorage !== 'undefined' && localStorage.getItem('itachi_kali_bridge_url')) || 'http://127.0.0.1:8787';
      try {
        const r = await fetch(bridgeBase.replace(/\/+$/, '') + '/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cmd: cmdStr, timeout: 8 }),
          signal: AbortSignal.timeout ? AbortSignal.timeout(2500) : undefined
        });
        if (!r.ok) return false;
        const d = await r.json().catch(() => ({}));
        return Boolean(d && (d.ok || d.stdout !== undefined));
      } catch (_) {
        return false;
      }
    }

    const HANDSFREE_CFG_KEY = 'itachi_phone_handsfree_v1';
    function getHandsFreeConfig() {
      try {
        const raw = JSON.parse(localStorage.getItem(HANDSFREE_CFG_KEY) || '{}');
        return {
          autoRun: raw.autoRun !== false,
          defaultChannel: raw.defaultChannel === 'whatsapp' ? 'whatsapp' : 'sms'
        };
      } catch (_) {
        return { autoRun: true, defaultChannel: 'sms' };
      }
    }
    function saveHandsFreeConfig(cfg) {
      try { localStorage.setItem(HANDSFREE_CFG_KEY, JSON.stringify({ autoRun: Boolean(cfg && cfg.autoRun), defaultChannel: (cfg && cfg.defaultChannel === 'whatsapp') ? 'whatsapp' : 'sms' })); } catch (_) {}
    }

    function shQuote(val) {
      return "'" + String(val || '').replace(/'/g, "'\\''") + "'";
    }
    async function executePhoneAction(actionObj) {
      if (!actionObj || typeof actionObj !== 'object') return false;
      const type = actionObj.type;
      const phone = String(actionObj.phone || '').replace(/[^\d+]/g, '');
      const msg = String(actionObj.message || '').trim();
      const caption = String(actionObj.caption || '').trim();

      if (type === 'call') {
        if (!phone) {
          showToast('Number save nahi hai — Phone Actions mein contact add karein');
          if (typeof window.openPhoneActionsModal === 'function') window.openPhoneActionsModal({ presetName: actionObj.targetName || '', presetType: 'call' });
          return false;
        }
        const termuxOk = await tryTermuxApiCommand('termux-telephony-call ' + shQuote(phone));
        if (termuxOk) {
          showToast('Termux Call triggered: ' + (actionObj.targetName || phone));
          return true;
        }
        try { window.location.href = 'tel:' + phone; } catch (_) {}
        return true;
      }

      if (type === 'message') {
        if (!phone) {
          if (msg) {
            try { navigator.clipboard?.writeText(msg); } catch (_) {}
          }
          showToast('Contact number save karein — message copy kar diya gaya hai');
          if (typeof window.openPhoneActionsModal === 'function') window.openPhoneActionsModal({ presetName: actionObj.targetName || '', presetMessage: msg, presetType: 'message' });
          return false;
        }
        const hf = getHandsFreeConfig();
        const ch = actionObj.channel || hf.defaultChannel || 'sms';
        const waNum = phone.replace(/^\+/, '');
        const waUrl = 'https://api.whatsapp.com/send?phone=' + encodeURIComponent(waNum) + (msg ? ('&text=' + encodeURIComponent(msg)) : '');
        if (ch === 'whatsapp') {
          const waTermuxOk = await tryTermuxApiCommand('am start -a android.intent.action.VIEW -d ' + shQuote(waUrl));
          if (waTermuxOk) {
            showToast('WhatsApp opened hands-free for ' + (actionObj.targetName || phone));
            return true;
          }
          try { window.open('https://wa.me/' + encodeURIComponent(waNum) + (msg ? ('?text=' + encodeURIComponent(msg)) : ''), '_blank', 'noopener'); } catch (_) {}
          return true;
        }
        const termuxOk = await tryTermuxApiCommand('termux-sms-send -n ' + shQuote(phone) + ' ' + shQuote(msg || 'Hi'));
        if (termuxOk) {
          showToast('Hands-Free SMS sent to ' + (actionObj.targetName || phone));
          return true;
        }
        try { window.location.href = 'sms:' + encodeURIComponent(phone) + (msg ? ('?body=' + encodeURIComponent(msg)) : ''); } catch (_) {}
        return true;
      }

      if (type === 'reel') {
        const fullText = caption || msg || 'Fresh reel drop! ✨ #reels #trending #viral';
        try { await navigator.clipboard?.writeText(fullText); } catch (_) {}
        showToast('Caption copy ho gaya — Instagram khul raha hai');
        try { window.open('https://www.instagram.com/', '_blank', 'noopener'); } catch (_) {}
        return true;
      }

      return false;
    }

    function parsePhoneCommandFromText(rawText) {
      const txt = String(rawText || '').trim();
      if (!txt || txt.length > 260) return null;
      const low = txt.toLowerCase();

      // 1. Call intent (Hindi / Hinglish / English)
      if (/\b(call|dial|phone\s*kar|karen|karo|mila|milao)\b|कॉल|फोन\s*कर|मिला/i.test(txt)) {
        const cleaned = txt
          .replace(/^(please\s+|abhi\s+|turant\s+|jaldi\s+|mere\s+|meri\s+|hamare\s+|hamari\s+)/i, '')
          .replace(/\b(ko|ki|ka|ke|to|par|please|kar\s*do|kar\s*de|karo|karen|call|dial|phone|mila|milao)\b/gi, ' ')
          .replace(/कॉल|फोन|करो|कर\s*दो|कर\s*दे|को|की|का|मेरे|मेरी/g, ' ')
          .replace(/\s+/g, ' ').trim();
        const found = findContactByName(cleaned) || findContactByName(low);
        const directNum = txt.match(/(\+?\d[\d\s-]{6,15}\d)/);
        if (found || directNum) {
          return {
            type: 'call',
            targetName: found ? found.name : (cleaned || directNum[1]),
            phone: found ? found.phone : directNum[1].replace(/[^\d+]/g, ''),
            label: 'Call ' + (found ? found.name : directNum[1])
          };
        }
        if (/\b(mummy|mom|maa|papa|dad|bhai|brother|dost|friend)\b|मम्मी|माँ|पापा|भाई|दोस्त/i.test(txt)) {
          return {
            type: 'call',
            targetName: cleaned || 'Contact',
            phone: '',
            label: 'Call ' + (cleaned || 'Contact')
          };
        }
      }

      // 2. Message / Bol do intent (e.g. "mere dost ko bol do main abhi padh raha hoon")
      const bolMatch = txt.match(/(?:ko|se|par|को|से)\s+(?:bol\s*do|bol\s*de|bolo|bata\s*do|bata\s*de|message\s*kar\s*do|message\s*kar\s*de|msg\s*kar\s*do|text\s*kar\s*do|बोल\s*दो|बोल\s*दे|मैसेज\s*कर\s*दो|मैसेज\s*कर\s*दे)\s+(.+)/i);
      if (bolMatch) {
        const beforePart = txt.slice(0, bolMatch.index || 0);
        const personClean = beforePart
          .replace(/^(mere|meri|mere\s+ek|hamare|hamari|please|abhi)\s+/i, '')
          .replace(/\b(ko|se|ko\s+ek|ko\s+ak|ko\s+ik)\b$/i, '')
          .replace(/मेरे|मेरी|को|से/g, ' ')
          .replace(/\s+/g, ' ').trim();
        const found = findContactByName(personClean);
        let bodyMsg = bolMatch[1].trim();
        if (/^(ki|कि)\s+/i.test(bodyMsg)) bodyMsg = bodyMsg.replace(/^(ki|कि)\s+/i, '').trim();
        // Flip 1st-person "main/mai ... hoon" into natural message if needed or keep clean message
        const cleanMsg = bodyMsg.replace(/\bmain\s+abhi\b/i, 'Main abhi').replace(/\bmai\s+abhi\b/i, 'Main abhi');
        return {
          type: 'message',
          channel: /\b(whatsapp|wa)\b|व्हाट्सएप|व्हाट्सऐप/i.test(txt) ? 'whatsapp' : (/\b(sms|text)\b|एसएमएस/i.test(txt) ? 'sms' : getHandsFreeConfig().defaultChannel),
          targetName: found ? found.name : (personClean || 'Friend'),
          phone: found ? found.phone : '',
          message: cleanMsg,
          label: 'Message ' + (found ? found.name : (personClean || 'Friend'))
        };
      }

      // 3. Instagram Reel caption + post intent
      if (/\b(reel|reels|instagram|insta)\b|रील|इंस्टा|इंस्टाग्राम/i.test(txt) && /\b(post|dal|daal|upload|caption|banao|bana\s*do|bana\s*de)\b|डाल|पोस्ट|कैप्शन|बना/i.test(txt)) {
        const topicHint = txt.replace(/\b(meri|ek|reel|reels|instagram|insta|par|ko|post|dal|daal|upload|caption|ke\s+sath|mast|achha|banao|bana\s*do|bana\s*de|kar\s*do|kar\s*de)\b|मेरी|एक|रील|इंस्टा|इंस्टाग्राम|पर|डाल|पोस्ट|कैप्शन|बना/gi, ' ').replace(/\s+/g, ' ').trim();
        const cap = (topicHint ? (topicHint.charAt(0).toUpperCase() + topicHint.slice(1) + ' — ') : 'New Vibe — ')
          + 'Living the moment. ✨🔥 #reels #trending #viral #explore';
        return {
          type: 'reel',
          targetName: 'Instagram Reel',
          caption: cap,
          message: cap,
          label: 'Prepare & Open Instagram Reel'
        };
      }

      return null;
    }

    async function runPhoneActionsOnReply(chat, startLen, userText) {
      const parsed = parsePhoneCommandFromText(userText);
      if (!parsed) return;
      const lastMsg = [...chat.messages.slice(startLen)].reverse().find(m => m && m.role === 'ai');
      if (!lastMsg) return;

      // If user asked for a reel caption, enrich caption from AI's reply if short
      if (parsed.type === 'reel' && lastMsg.text) {
        const hashMatch = String(lastMsg.text).match(/#\w+(?:\s+#\w+){1,6}/);
        if (hashMatch) {
          parsed.caption = hashMatch[0];
          parsed.message = hashMatch[0];
        }
      }

      window._lastPhoneAction = parsed;
      const _hfCfg = getHandsFreeConfig();
      if (_hfCfg.autoRun && parsed.phone && (parsed.type === 'call' || parsed.type === 'message')) {
        executePhoneAction(parsed).catch(() => {});
      }
      const infoLine = parsed.type === 'message'
        ? `\n\n---\n**Phone Action Ready:** **${parsed.label}**${parsed.phone ? ` (\`${parsed.phone}\`)` : ' *(Number add karein)*'}\n> "${parsed.message}"\n\n[▶ Run: ${parsed.label}](action://phone-exec)`
        : parsed.type === 'reel'
        ? `\n\n---\n**Phone Action Ready:** **${parsed.label}**\n> ${parsed.caption}\n\n[▶ Copy Caption & Open Instagram](action://phone-exec)`
        : `\n\n---\n**Phone Action Ready:** **${parsed.label}**${parsed.phone ? ` (\`${parsed.phone}\`)` : ' *(Number add karein)*'}\n\n[▶ Run: ${parsed.label}](action://phone-exec)`;

      if (!String(lastMsg.text || '').includes('action://phone-exec')) {
        lastMsg.text = String(lastMsg.text || '') + infoLine;
      }

      // Auto-trigger call / message if contact phone is already saved
      if ((parsed.type === 'call' || parsed.type === 'message') && parsed.phone) {
        await executePhoneAction(parsed);
      }
    }


    if (typeof window.openFriendVaultModal !== 'function' || typeof window.openBackupQuickModal !== 'function' || typeof window.openPhoneActionsModal !== 'function') {
      (function () {
        function _esc(s) { return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
        function _openSimpleModal(icon, title, sub, bodyHtml, onMount) {
          let ov = document.getElementById('v125ModalOverlay');
          if (!ov) {
            ov = document.createElement('div');
            ov.id = 'v125ModalOverlay';
            ov.className = 'v125-modal-overlay';
            ov.innerHTML = '<div class="v125-modal-card"><div class="v125-modal-head"><span id="v125Ico">✦</span><div><div id="v125Title"></div><div id="v125Sub"></div></div><button type="button" id="v125CloseBtn">✕</button></div><div id="v125Body"></div></div>';
            document.body.appendChild(ov);
            ov.addEventListener('click', (e) => { if (e.target === ov) ov.classList.remove('open'); });
          }
          document.getElementById('v125Ico').textContent = icon || '✦';
          document.getElementById('v125Title').textContent = title || '';
          document.getElementById('v125Sub').textContent = sub || '';
          const body = document.getElementById('v125Body');
          body.innerHTML = bodyHtml || '';
          ov.classList.add('open');
          const close = () => ov.classList.remove('open');
          document.getElementById('v125CloseBtn')?.addEventListener('click', close, { once: true });
          if (typeof onMount === 'function') onMount(body, close);
        }
        window.openFriendVaultModal = window.openFriendVaultModal || function () {
          const fApi = window.ItachiFriend;
          const cfg = fApi ? fApi.getConfig() : { name: 'Sora' };
          const mems = fApi ? fApi.getMemories() : [];
          const listHtml = mems.length
            ? mems.slice(0, 40).map((m, idx) => '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:#262830;font-size:12.5px;"><span style="flex:1;">' + _esc(typeof m === 'string' ? m : m.text) + '</span><button type="button" data-fmdel="' + idx + '" style="border:0;background:none;color:#9a9ca6;cursor:pointer;">✕</button></div>').join('')
            : '<div style="font-size:12.5px;color:#9a9ca6;">Abhi koi saved memory nahi hai.</div>';
          _openSimpleModal('🤝', cfg.name + ' · Best Friend', 'Infinite Memory',
            '<div style="display:flex;flex-direction:column;gap:8px;"><div style="display:flex;gap:8px;"><input type="text" id="v143FName" value="' + _esc(cfg.name) + '" style="flex:1;padding:8px 10px;border-radius:10px;background:#202228;color:#e9e9ec;border:1px solid #333;"/><button type="button" id="v143FSave" style="padding:8px 14px;border-radius:10px;background:#e4e5e8;color:#111;border:0;cursor:pointer;">Save</button></div><button type="button" id="v143FOpen" style="padding:10px;border-radius:12px;background:#e4e5e8;color:#111;border:0;cursor:pointer;">Open ' + _esc(cfg.name) + ' Chat</button><div style="display:flex;gap:8px;margin-top:6px;"><input type="text" id="v143FMem" placeholder="Koi khas baat add karein..." style="flex:1;padding:8px 10px;border-radius:10px;background:#202228;color:#e9e9ec;border:1px solid #333;"/><button type="button" id="v143FAdd" style="padding:8px 14px;border-radius:10px;background:#262830;color:#e9e9ec;border:1px solid #3a3d46;cursor:pointer;">Add</button></div><div style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow:auto;">' + listHtml + '</div></div>',
            (body, close) => {
              document.getElementById('v143FSave')?.addEventListener('click', () => { const v = (document.getElementById('v143FName')?.value || '').trim(); if (v && fApi) { fApi.saveConfig({ ...cfg, name: v }); window.openFriendVaultModal(); } });
              document.getElementById('v143FOpen')?.addEventListener('click', () => { close(); if (fApi) fApi.openChat(); });
              document.getElementById('v143FAdd')?.addEventListener('click', () => { const t = (document.getElementById('v143FMem')?.value || '').trim(); if (t && fApi) { fApi.addMemory(t); window.openFriendVaultModal(); } });
              body.querySelectorAll('[data-fmdel]').forEach((b) => b.addEventListener('click', () => { if (fApi) fApi.removeMemory(Number(b.getAttribute('data-fmdel'))); window.openFriendVaultModal(); }));
            }
          );
        };
        window.openBackupQuickModal = window.openBackupQuickModal || function () {
          _openSimpleModal('💾', 'Backup & Restore', 'Chats, Keys, Studio, Sora & Contacts',
            '<div style="display:flex;flex-direction:column;gap:10px;"><button type="button" id="v143Exp" style="padding:11px;border-radius:12px;background:#e4e5e8;color:#111;border:0;cursor:pointer;">Export Backup (.json)</button><button type="button" id="v143Imp" style="padding:11px;border-radius:12px;background:#262830;color:#e9e9ec;border:1px solid #3a3d46;cursor:pointer;">Restore From File</button></div>',
            (_b, close) => {
              document.getElementById('v143Exp')?.addEventListener('click', () => { if (typeof window.runExportBackup === 'function') window.runExportBackup(); });
              document.getElementById('v143Imp')?.addEventListener('click', () => { close(); if (typeof window.triggerImportBackup === 'function') window.triggerImportBackup(); });
            }
          );
        };
        window.openPhoneActionsModal = window.openPhoneActionsModal || function (opts) {
          const pApi = window.ItachiPhone;
          const contacts = pApi ? pApi.getContacts() : [];
          const cHtml = contacts.length
            ? contacts.map((c, idx) => '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:#262830;font-size:12.5px;"><div style="flex:1;"><b>' + _esc(c.name) + '</b> <span style="color:#9a9ca6;">' + _esc(c.phone) + '</span></div><button type="button" data-pcall="' + idx + '" style="padding:5px 10px;border-radius:8px;background:#e4e5e8;color:#111;border:0;cursor:pointer;">Call</button><button type="button" data-pmsg="' + idx + '" style="padding:5px 10px;border-radius:8px;background:#202228;color:#e9e9ec;border:1px solid #3a3d46;cursor:pointer;">Msg</button><button type="button" data-pdel="' + idx + '" style="border:0;background:none;color:#9a9ca6;cursor:pointer;">✕</button></div>').join('')
            : '<div style="font-size:12.5px;color:#9a9ca6;">Abhi koi contact save nahi hai.</div>';
          _openSimpleModal('📱', 'Phone Actions & Contacts', 'Call, Message/WhatsApp & Reel Caption',
            '<div style="display:flex;flex-direction:column;gap:8px;"><div style="display:flex;gap:8px;"><input type="text" id="v143CName" value="' + _esc((opts && opts.presetName) || '') + '" placeholder="Naam (e.g. Mummy)" style="flex:1;padding:8px 10px;border-radius:10px;background:#202228;color:#e9e9ec;border:1px solid #333;"/><input type="tel" id="v143CPhone" placeholder="Phone (+91...)" style="flex:1;padding:8px 10px;border-radius:10px;background:#202228;color:#e9e9ec;border:1px solid #333;"/><button type="button" id="v143CSave" style="padding:8px 12px;border-radius:10px;background:#e4e5e8;color:#111;border:0;cursor:pointer;">Save</button></div><div style="display:flex;flex-direction:column;gap:6px;max-height:140px;overflow:auto;">' + cHtml + '</div><input type="text" id="v143QMsg" value="' + _esc((opts && opts.presetMessage) || '') + '" placeholder="Message ya Reel caption..." style="padding:8px 10px;border-radius:10px;background:#202228;color:#e9e9ec;border:1px solid #333;"/><button type="button" id="v143QReel" style="padding:9px;border-radius:10px;background:#262830;color:#e9e9ec;border:1px solid #3a3d46;cursor:pointer;">Copy Reel Caption &amp; Open Instagram</button></div>',
            (body) => {
              document.getElementById('v143CSave')?.addEventListener('click', () => { const nm = (document.getElementById('v143CName')?.value || '').trim(); const ph = (document.getElementById('v143CPhone')?.value || '').trim(); if (nm && ph && pApi) { pApi.upsertContact(nm, ph, ''); window.openPhoneActionsModal({ presetMessage: document.getElementById('v143QMsg')?.value || '' }); } });
              body.querySelectorAll('[data-pcall]').forEach((b) => b.addEventListener('click', () => { const c = contacts[Number(b.getAttribute('data-pcall'))]; if (c && pApi) pApi.executeAction({ type: 'call', targetName: c.name, phone: c.phone }); }));
              body.querySelectorAll('[data-pmsg]').forEach((b) => b.addEventListener('click', () => { const c = contacts[Number(b.getAttribute('data-pmsg'))]; const txt = (document.getElementById('v143QMsg')?.value || '').trim(); if (c && pApi) pApi.executeAction({ type: 'message', targetName: c.name, phone: c.phone, message: txt }); }));
              body.querySelectorAll('[data-pdel]').forEach((b) => b.addEventListener('click', () => { if (pApi) pApi.deleteContact(Number(b.getAttribute('data-pdel'))); window.openPhoneActionsModal(); }));
              document.getElementById('v143QReel')?.addEventListener('click', () => { const cap = (document.getElementById('v143QMsg')?.value || '').trim(); if (pApi) pApi.executeAction({ type: 'reel', caption: cap }); });
            }
          );
        };
      })();
    }
    document.addEventListener('click', (e) => {
      const pb = e.target.closest('[data-phone-exec]');
      if (pb && window.ItachiPhone) {
        e.preventDefault();
        window.ItachiPhone.runLastAction();
      }
    });

        window.ItachiPhone = {
      getContacts: getPhoneContacts,
      saveContacts: savePhoneContacts,
      upsertContact: upsertPhoneContact,
      deleteContact: deletePhoneContactAt,
      findContact: findContactByName,
      parseCommand: parsePhoneCommandFromText,
      executeAction: executePhoneAction,
      runLastAction: () => executePhoneAction(window._lastPhoneAction),
      getHandsFreeConfig,
      saveHandsFreeConfig
    };


    return {
      FRIEND_CHAT_ID,
      getFriendConfig,
      saveFriendConfig,
      getFriendMemories,
      saveFriendMemories,
      getFriendSummaries,
      saveFriendSummaries,
      addFriendMemoryManual,
      removeFriendMemoryAt,
      learnFromFriendTurn,
      recallDeepFriendHistory,
      buildFriendSystemPrompt,
      openBestFriendChat,
      getPhoneContacts,
      savePhoneContacts,
      upsertPhoneContact,
      deletePhoneContactAt,
      findContactByName,
      executePhoneAction,
      parsePhoneCommandFromText,
      runPhoneActionsOnReply
    };
  };
})();

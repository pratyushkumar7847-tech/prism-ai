/* js/v196-vector-icons.js — Itachi AI V196 Monochrome White Vector SVG Logos & Emoji Sanitizer */
(function () {
  'use strict';

  var PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3v3M20.5 4.5h-3"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
    swarm: '<polygon points="12 2 19 6 19 14 12 18 5 14 5 6 12 2"/><circle cx="12" cy="10" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-1.9"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M19 4l2 2"/>',
    shield: '<path d="M12 2l8 4v6c0 5.25-3.4 9.74-8 11-4.6-1.26-8-5.75-8-11V6l8-4z"/>',
    plug: '<path d="M12 22v-5M9 8V2M15 8V2M7 8h10v4a5 5 0 0 1-10 0V8z"/>',
    code: '<rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M8 20h8M12 18v2M9 9l-2 2 2 2M15 9l2 2-2 2"/>',
    brain: '<path d="M9.5 3A3.5 3.5 0 0 0 6 6.5c0 .4.07.78.2 1.13A3.5 3.5 0 0 0 4 11a3.5 3.5 0 0 0 1.6 2.94A3.5 3.5 0 0 0 9 18h2V3H9.5z"/><path d="M14.5 3A3.5 3.5 0 0 1 18 6.5c0 .4-.07.78-.2 1.13A3.5 3.5 0 0 1 20 11a3.5 3.5 0 0 1-1.6 2.94A3.5 3.5 0 0 1 15 18h-2V3h1.5z"/>',
    dna: '<path d="M7 3c0 4.5 10 4.5 10 9s-10 4.5-10 9M17 3c0 4.5-10 4.5-10 9s10 4.5 10 9M8 6h8M8 18h8"/>',
    puzzle: '<path d="M10 3h4v2a2 2 0 1 0 4 0V3h3v7h-2a2 2 0 1 0 0 4h2v7h-7v-2a2 2 0 1 0-4 0v2H3v-7h2a2 2 0 1 0 0-4H3V3h7v2a2 2 0 1 0 4 0V3z"/>',
    flask: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
    microscope: '<path d="M6 18h12M9 18v-3a5 5 0 0 0 5-5V5l-3-1-2 5a3 3 0 0 1-3 3"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 21v-5h5M21 3v5h-5"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    mic: '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>',
    speaker: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M22 9l-6 6M16 9l6 6"/>',
    video: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M7 4l3 5M14 4l3 5"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 18h.01"/>',
    cube: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    grad: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4h6v2"/>',
    clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    ruler: '<path d="M21.3 8.7L8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4z"/><path d="M7.5 10.5l2 2M10.5 7.5l2 2M13.5 4.5l2 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    flame: '<path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-2.5-1.5-4.5-3-6 .2 1.8-1 3-2 3-.8 0-1-1-1-5.5z"/><path d="M8.5 14.5A5.5 5.5 0 0 0 17.5 14"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    thumbup: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
    thumbdown: '<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    diamond: '<polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><path d="M2 9h20M12 21L8 9l4-6 4 6-4 12"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    swirl: '<path d="M12 3a9 9 0 1 0 9 9 6 6 0 1 0-6 6 3 3 0 1 0-3-3"/>',
    wave: '<path d="M2 12c2.5-3 5.5-3 8 0s5.5 3 8 0 4-2 4-2M2 17c2.5-3 5.5-3 8 0s5.5 3 8 0 4-2 4-2"/>',
    mountain: '<polygon points="3 19 10 7 15 15 18 11 21 19 3 19"/>',
    bag: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
    swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 14.5L3 21M3 18l3 3"/>',
    dot: '<circle cx="12" cy="12" r="4"/>'
  };

  var MAP = {
    '🔍': 'search', '🔎': 'search',
    '✕': 'close', '✖': 'close', '❌': 'close', '✗': 'close',
    '✓': 'check', '✅': 'check',
    '➕': 'plus', '➖': 'minus',
    '🏠': 'home',
    '⚙': 'settings', '🛠': 'settings',
    '🎛': 'sliders',
    '🔔': 'bell',
    'ℹ': 'info',
    '⚠': 'warning', '☣': 'warning',
    '🚫': 'ban',
    '⚡': 'bolt', '💪': 'bolt', '🐉': 'bolt',
    '✦': 'sparkle', '✨': 'sparkle', '🌟': 'sparkle', '🎉': 'sparkle', '💡': 'sparkle', '😁': 'sparkle', '♊': 'sparkle',
    '🤖': 'bot',
    '🐝': 'swarm', '🐙': 'swarm', '🕸': 'swarm',
    '🌐': 'globe', '📡': 'globe', '⚽': 'globe',
    '🔒': 'lock', '🔐': 'lock',
    '🔓': 'unlock',
    '🔑': 'key',
    '🛡': 'shield', '🧱': 'shield',
    '🔌': 'plug',
    '💻': 'code', '🖥': 'code', '🐍': 'code',
    '🧠': 'brain',
    '🧬': 'dna',
    '🔬': 'microscope', '🔭': 'microscope',
    '🧪': 'flask',
    '🧩': 'puzzle',
    '🚀': 'rocket',
    '☁': 'cloud',
    '🔗': 'link',
    '📎': 'clip',
    '🔄': 'refresh', '🔁': 'refresh', '↻': 'refresh', '↩': 'refresh', '⏪': 'refresh',
    '🔀': 'shuffle', '⇅': 'shuffle',
    '🎙': 'mic', '🎤': 'mic', '🗣': 'mic',
    '🔊': 'speaker',
    '🔇': 'mute',
    '🎬': 'video', '🎥': 'video', '🎭': 'video',
    '📷': 'camera', '📸': 'camera',
    '🖼': 'image',
    '🎵': 'music',
    '🎧': 'headphones',
    '📞': 'phone',
    '📱': 'mobile', '📲': 'mobile', '📴': 'mobile',
    '🧊': 'cube', '📦': 'cube', '🟦': 'cube', '⬜': 'cube', '🪟': 'cube', '◫': 'cube', '▣': 'cube',
    '▶': 'play', '▸': 'play',
    '⏸': 'pause',
    '⏹': 'stop', '■': 'stop',
    '👁': 'eye',
    '🙈': 'eyeoff',
    '📚': 'book', '📖': 'book', '📓': 'book',
    '🎓': 'grad',
    '🎒': 'bag',
    '📄': 'file', '📰': 'file',
    '📁': 'folder', '📂': 'folder', '🗂': 'folder',
    '📋': 'clipboard',
    '📅': 'calendar', '🗓': 'calendar',
    '🕒': 'clock', '🕐': 'clock', '⏰': 'clock', '⏱': 'clock', '⏳': 'clock',
    '📊': 'chart',
    '📝': 'edit', '✍': 'edit',
    '💾': 'save',
    '🗑': 'trash',
    '📐': 'ruler',
    '🎯': 'target', '📌': 'target', '📍': 'target',
    '🔥': 'flame',
    '⭐': 'star', '★': 'star', '🎌': 'star',
    '🏆': 'trophy', '🏁': 'trophy', '💯': 'trophy',
    '👍': 'thumbup', '👏': 'thumbup',
    '👎': 'thumbdown', '😓': 'thumbdown',
    '👤': 'user', '👨': 'user', '👩': 'user', '🕵': 'user', '🕶': 'user',
    '☀': 'sun',
    '🌓': 'moon',
    '💎': 'diamond', '🔮': 'diamond', '🖤': 'diamond', '💙': 'diamond', '♡': 'diamond', '◈': 'diamond',
    '💬': 'chat',
    '🌀': 'swirl', '🌌': 'swirl', '🪐': 'swirl',
    '🌊': 'wave', '🐋': 'wave',
    '🏔': 'mountain', '🌆': 'mountain',
    '⚔': 'swords', '⚖': 'swords',
    '🟢': 'dot', '🔴': 'dot', '⚪': 'dot', '●': 'dot', '○': 'dot'
  };

  var EMOJI_RE = /(?:[\u{1F1E6}-\u{1F1FF}]{2}|[\u{1F300}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{2600}-\u{27BF}\u{231A}-\u{23FA}\u{2B50}-\u{2B55}\u{25A0}-\u{25FF}\u{2139}][\uFE0E\uFE0F]?)/gu;

  function createSvgEl(key) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'it-vec-ico');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.85');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = PATHS[key] || PATHS.sparkle;
    return svg;
  }

  function stripEmojisText(str) {
    if (!str) return str;
    return String(str).replace(EMOJI_RE, '').replace(/\uFE0F|\uFE0E/g, '').replace(/^\s+/, '');
  }

  function processTextNode(node) {
    var val = node.nodeValue;
    if (!val || !EMOJI_RE.test(val)) return;
    EMOJI_RE.lastIndex = 0;

    var parent = node.parentNode;
    if (!parent) return;
    var tag = parent.nodeName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'OPTION' || tag === 'TITLE' || tag === 'CODE' || tag === 'PRE' || (parent.closest && parent.closest('script,style,svg,textarea,input,code,pre'))) {
      if (tag === 'OPTION' || tag === 'TITLE') {
        node.nodeValue = stripEmojisText(val);
      }
      return;
    }

    var frag = document.createDocumentFragment();
    var last = 0;
    var m;
    while ((m = EMOJI_RE.exec(val)) !== null) {
      if (m.index > last) {
        frag.appendChild(document.createTextNode(val.slice(last, m.index)));
      }
      var raw = m[0].replace(/[\uFE0E\uFE0F]/g, '');
      var key = MAP[raw] || 'sparkle';
      frag.appendChild(createSvgEl(key));
      last = m.index + m[0].length;
    }
    if (last < val.length) {
      frag.appendChild(document.createTextNode(val.slice(last)));
    }
    parent.replaceChild(frag, node);
  }

  function scanRoot(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      processTextNode(root);
      return;
    }
    if (root.nodeType !== 1) return;
    var tag = root.nodeName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'CODE' || tag === 'PRE') return;
    if (tag === 'OPTION') {
      root.textContent = stripEmojisText(root.textContent);
      return;
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) {
      if (EMOJI_RE.test(n.nodeValue)) nodes.push(n);
      EMOJI_RE.lastIndex = 0;
    }
    for (var i = 0; i < nodes.length; i++) {
      processTextNode(nodes[i]);
    }
  }

  // Strip emojis from native alert/confirm/prompt so no colorful emojis appear in dialogs
  ['alert', 'confirm', 'prompt'].forEach(function (fnName) {
    var orig = window[fnName];
    if (typeof orig === 'function') {
      window[fnName] = function (msg, def) {
        return orig.call(window, stripEmojisText(msg), def);
      };
    }
  });

  window.ItachiVecIcons = {
    svg: function (key) {
      var p = PATHS[key] || PATHS.sparkle;
      return '<svg class="it-vec-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    },
    scan: scanRoot
  };

  function boot() {
    var oldAmb = document.getElementById("itachiGlassAmbient"); if (oldAmb && oldAmb.parentNode) oldAmb.parentNode.removeChild(oldAmb);
    scanRoot(document.body);
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        scanRoot(document.body);
      });
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

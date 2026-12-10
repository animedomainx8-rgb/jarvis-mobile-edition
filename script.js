const API_KEY_STORAGE = 'jarvis_key';
const MEMORY_STORAGE = 'jarvis_memory';
const SUMMARY_STORAGE = 'jarvis_memory_summary';
const MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

const apiKeyInput = document.getElementById('apiKey');
const saveKeyBtn = document.getElementById('saveKey');
const langSelect = document.getElementById('langSelect');
const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const sendBtn = document.getElementById('send');
const clearBtn = document.getElementById('clear-btn');
const micBtn = document.getElementById('mic-btn');
const camBtn = document.getElementById('cam-btn');
const selfieBtn = document.getElementById('selfie-btn');
const galleryBtn = document.getElementById('gallery-btn');
const imgInput = document.getElementById('img-input');
const selfieInput = document.getElementById('selfie-input');
const galleryInput = document.getElementById('gallery-input');
const coreTextEl = document.getElementById('coreText');

const chipLang = document.getElementById('chipLang');
const chipMem = document.getElementById('chipMem');
const chipBottom = document.getElementById('chipBottom');

const opticEye = document.getElementById('opticEye');
const opticIris = document.getElementById('opticIris');
const opticTitle = document.getElementById('opticTitle');
const opticDesc = document.getElementById('opticDesc');

let API_KEY = localStorage.getItem(API_KEY_STORAGE) || '';
if (apiKeyInput && API_KEY) {
  apiKeyInput.value = API_KEY;
}

let MEMORY = [];
try {
  MEMORY = JSON.parse(localStorage.getItem(MEMORY_STORAGE) || '[]');
  if (!Array.isArray(MEMORY)) MEMORY = [];
} catch {
  MEMORY = [];
}

let LONG_TERM_SUMMARY = localStorage.getItem(SUMMARY_STORAGE) || '';

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

function saveMemory() {
  try {
    localStorage.setItem(MEMORY_STORAGE, JSON.stringify(MEMORY));
    localStorage.setItem(SUMMARY_STORAGE, LONG_TERM_SUMMARY);
  } catch {
    // Storage fallback
  }
}

function setCoreStatus(label) {
  if (coreTextEl && label) {
    coreTextEl.textContent = label;
  }
}

function updateEye(scanning, title, desc) {
  if (opticEye) opticEye.classList.toggle('active-scan', Boolean(scanning));
  if (opticTitle && title) opticTitle.textContent = title;
  if (opticDesc && desc) opticDesc.textContent = desc;
}

function add(text, who) {
  if (!chat) return null;
  const d = document.createElement('div');
  d.className = 'msg ' + (who || 'ai');
  d.innerText = text;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}

function renderSavedHistory() {
  if (!chat) return;
  chat.innerHTML = '';
  for (const item of MEMORY) {
    const prefix = item.role === 'user' ? 'YOU: ' : 'J.A.R.V.I.S: ';
    add(prefix + item.text, item.role === 'user' ? 'user' : 'ai');
  }
}

function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  const cleanText = String(text).replace(/[*#_`]/g, '').trim();
  if (!cleanText) return;

  try {
    window.speechSynthesis.cancel();
    setTimeout(() => {
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      const voices = window.speechSynthesis.getVoices() || [];
      const preferredLang = (langSelect && langSelect.value) || 'te-IN';
      const shortLang = preferredLang.slice(0, 2).toLowerCase();

      const match =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(shortLang)) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en')) ||
        voices[0];

      if (match) {
        utter.voice = match;
        utter.lang = match.lang;
      } else {
        utter.lang = preferredLang;
      }

      window.speechSynthesis.speak(utter);
    }, 60);
  } catch {
    // Ignore speech errors
  }
}

function openExternalTarget(url) {
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => {
      if (document.visibilityState === 'visible') {
        window.location.assign(url);
      }
    }, 350);
  } catch {
    window.location.href = url;
  }
}

// ===== TOOLS (TIME, TIMER, APPS, SCROLL, CONTROLS) =====
function handleTools(text) {
  const raw = (text || '').trim();
  const t = raw.toLowerCase();

  // 1. Time
  if (/\btime\b/.test(t) || t.includes('టైమ్') || t.includes('సమయం') || t.includes('ఎంతైంది')) {
    const now = new Date();
    const formatted = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `ఇప్పుడు సమయం ${formatted}, బాస్.`;
  }

  // 2. Timer
  const timerMatch = t.match(
    /(\d+)\s*(seconds?|secs?|sec|minutes?|mins?|min|hours?|hrs?|hr|సెకన్లు|సెకండ్లు|సెకను|నిమిషాలు|నిమిషం|గంటలు|గంట)/i
  );
  if (
    timerMatch &&
    (t.includes('timer') ||
      t.includes('టైమర్') ||
      t.includes('టైమ్ పెట్టు') ||
      t.includes('సమయం పెట్టు') ||
      t.includes('alarm') ||
      t.includes('అలారం'))
  ) {
    const amount = parseInt(timerMatch[1], 10);
    const unit = timerMatch[2].toLowerCase();
    let multiplier = 1000;
    let unitLabel = 'సెకన్లు';

    if (/^(hours?|hrs?|hr|గంటలు|గంట)/.test(unit)) {
      multiplier = 3600000;
      unitLabel = 'గంటలు';
    } else if (/^(minutes?|mins?|min|నిమిషాలు|నిమిషం)/.test(unit)) {
      multiplier = 60000;
      unitLabel = 'నిమిషాలు';
    }

    setTimeout(() => {
      const doneMsg = `టైమ్ పూర్తయింది బాస్! ${amount} ${unitLabel} అయ్యాయి.`;
      add('J.A.R.V.I.S: ' + doneMsg, 'ai');
      speak(doneMsg);
    }, amount * multiplier);

    return `${amount} ${unitLabel} కి టైమర్ పెట్టాను, బాస్.`;
  }

  // 3. Apps (YouTube, Instagram, WhatsApp, etc.)
  const knownApps = [
    { keys: ['youtube', 'యూట్యూబ్'], name: 'YouTube', url: 'https://m.youtube.com/' },
    { keys: ['instagram', 'ఇన్‌స్టాగ్రామ్', 'ఇన్స్టాగ్రామ్'], name: 'Instagram', url: 'https://www.instagram.com/' },
    { keys: ['whatsapp', 'వాట్సాప్'], name: 'WhatsApp', url: 'https://wa.me/' },
    { keys: ['google', 'గూగుల్', 'chrome', 'క్రోమ్'], name: 'Google', url: 'https://www.google.com/' },
    { keys: ['maps', 'మ్యాప్స్'], name: 'Google Maps', url: 'https://www.google.com/maps' },
    { keys: ['spotify', 'స్పాటిఫై'], name: 'Spotify', url: 'https://open.spotify.com/' },
    { keys: ['netflix', 'నెట్‌ఫ్లిక్స్'], name: 'Netflix', url: 'https://www.netflix.com/' }
  ];

  const wantsOpen =
    t.includes('open') ||
    t.includes('ఓపెన్') ||
    t.includes('తెరువు') ||
    t.includes('launch') ||
    t.includes('play') ||
    t.includes('ప్లే');

  for (const app of knownApps) {
    const matchedKey = app.keys.find((k) => t.includes(k));
    if (matchedKey && (wantsOpen || t === matchedKey)) {
      let targetUrl = app.url;
      let reply = `${app.name} ఓపెన్ చేస్తున్నాను, బాస్.`;

      if (app.name === 'YouTube') {
        const queryPart = raw
          .replace(/(open|ఓపెన్|తెరువు|launch|play|ప్లే|youtube|యూట్యూబ్|చేయ్|చేయి|చెయ్యి|చేస్తున్నాను|ప్లీజ్)/gi, '')
          .trim();
        if (queryPart) {
          targetUrl = 'https://m.youtube.com/results?search_query=' + encodeURIComponent(queryPart);
          reply = `YouTube లో ${queryPart} ఓపెన్ చేస్తున్నాను, బాస్.`;
        }
      }

      speak(reply);
      setTimeout(() => openExternalTarget(targetUrl), 250);
      return reply;
    }
  }

  if (wantsOpen) {
    const customApp = raw
      .replace(/(open|ఓపెన్|తెరువు|launch|app|యాప్|చేయ్|చేయి|చెయ్యి|చేస్తున్నాను|ప్లీజ్)/gi, '')
      .trim();
    if (customApp) {
      const searchUrl = 'https://www.google.com/search?q=' + encodeURIComponent(customApp);
      const reply = `${customApp} ఓపెన్ చేస్తున్నాను, బాస్.`;
      speak(reply);
      setTimeout(() => openExternalTarget(searchUrl), 250);
      return reply;
    }
  }

  // 4. Scroll
  if (t.includes('reels scroll') || t.includes('scroll reels') || t.includes('రీల్స్ స్క్రోల్') || t.includes('scroll down') || t.includes('కిందకి')) {
    if (chat) chat.scrollBy({ top: 360, behavior: 'smooth' });
    window.scrollBy({ top: 360, behavior: 'smooth' });
    return 'కిందకి స్క్రోల్ చేశాను, బాస్.';
  }

  if (t.includes('scroll up') || t.includes('పైకి')) {
    if (chat) chat.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return 'పైకి స్క్రోల్ చేశాను, బాస్.';
  }

  // 5. Language & Memory
  if (t.includes('english') || t.includes('ఇంగ్లీష్')) {
    if (langSelect) {
      langSelect.value = 'en-US';
      langSelect.dispatchEvent(new Event('change'));
    }
    return 'Language switched to English, Boss.';
  }

  if (t.includes('telugu') || t.includes('తెలుగు')) {
    if (langSelect) {
      langSelect.value = 'te-IN';
      langSelect.dispatchEvent(new Event('change'));
    }
    return 'భాషను తెలుగులోకి మార్చాను, బాస్.';
  }

  if (t.includes('memory') || t.includes('మెమరీ')) {
    return `నా మెమరీలో ${MEMORY.length} ఎంట్రీలు సేవ్ అయి ఉన్నాయి, బాస్.`;
  }

  if (t === 'clear' || t === 'క్లియర్' || t.includes('క్లియర్ చేయి')) {
    MEMORY = [];
    LONG_TERM_SUMMARY = '';
    saveMemory();
    if (chat) chat.innerHTML = '';
    return 'చాట్ మరియు మెమరీ క్లియర్ చేశాను, బాస్.';
  }

  return null;
}

async function generateFromModels(payloadBody) {
  if (!API_KEY) {
    throw new Error('Gemini API key missing. Paste your key and click SAVE KEY.');
  }
  let lastErr = null;
  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody)
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        const msg = data.error?.message || `HTTP ${res.status}`;
        lastErr = new Error(msg);
        if (/high demand|temporar|quota|rate|unavailable|deprecated|not found/i.test(msg)) {
          continue;
        }
        throw lastErr;
      }
      const replyText = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n')
        .trim();
      if (!replyText) {
        lastErr = new Error('Empty response from model.');
        continue;
      }
      return replyText;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All models failed.');
}

async function updateLongTermSummary() {
  if (MEMORY.length < 6) return;
  const recentSlice = MEMORY.slice(-20)
    .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
    .join('\n');

  try {
    const summaryReply = await generateFromModels({
      contents: [{
        role: 'user',
        parts: [{
          text: `Update the user's long-term memory notes based on previous notes and recent chat. Keep important facts, preferences, projects, goals, and names concisely.\n\nPrevious Notes:\n${LONG_TERM_SUMMARY || 'None'}\n\nRecent Chat:\n${recentSlice}`
        }]
      }],
      systemInstruction: {
        parts: [{
          text: 'You are a memory archiver. Output concise bullet notes of key facts to remember long-term.'
        }]
      }
    });
    if (summaryReply) {
      LONG_TERM_SUMMARY = summaryReply.slice(0, 4000);
      saveMemory();
    }
  } catch {
    // Silent fallback
  }
}

function buildContentsWithMemory(newUserText) {
  const contents = [];
  if (LONG_TERM_SUMMARY) {
    contents.push({
      role: 'user',
      parts: [{ text: `[Long-Term Memory Notes from past conversations]:\n${LONG_TERM_SUMMARY}` }]
    });
    contents.push({
      role: 'model',
      parts: [{ text: 'Understood. I have retained those long-term memory notes.' }]
    });
  }

  const recent = MEMORY.slice(-24);
  for (const item of recent) {
    contents.push({
      role: item.role === 'user' ? 'user' : 'model',
      parts: [{ text: item.text }]
    });
  }

  contents.push({
    role: 'user',
    parts: [{ text: newUserText }]
  });

  return contents;
}

async function askGemini(promptText) {
  const clean = (promptText || '').trim();
  if (!clean) return;

  add('YOU: ' + clean, 'user');
  MEMORY.push({ role: 'user', text: clean });
  saveMemory();

  const toolResult = handleTools(clean);
  if (toolResult !== null) {
    add('J.A.R.V.I.S: ' + toolResult, 'ai');
    MEMORY.push({ role: 'model', text: toolResult });
    saveMemory();
    if (!toolResult.includes('ఓపెన్ చేస్తున్నాను')) {
      speak(toolResult);
    }
    return;
  }

  const botEl = add('J.A.R.V.I.S: Thinking...', 'ai');
  setCoreStatus('CORE THINKING');

  try {
    const reply = await generateFromModels({
      contents: buildContentsWithMemory(clean),
      systemInstruction: {
        parts: [{
          text: 'You are J.A.R.V.I.S Prime, a helpful, direct, and loyal AI assistant. Use saved memory notes and chat history accurately. Answer whatever the user asks clearly and directly. Reply in Telugu if the user speaks/writes in Telugu, or in English if in English.'
        }]
      }
    });

    MEMORY.push({ role: 'model', text: reply });
    saveMemory();

    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ' + reply;
    speak(reply);

    if (MEMORY.length % 6 === 0) {
      updateLongTermSummary();
    }
  } catch (err) {
    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ERROR - ' + err.message;
  } finally {
    setCoreStatus('CORE ACTIVE');
  }
}

async function askVision(base64Data, mimeType, questionText) {
  const q = (questionText || 'What do you see? Describe clearly.').trim();
  add('YOU: [MEDIA] ' + q, 'user');
  const botEl = add('J.A.R.V.I.S: Analyzing...', 'ai');
  setCoreStatus('OPTIC SCANNING');
  updateEye(true, 'OPTIC EYE: SCANNING', 'Analyzing media with AI...');

  MEMORY.push({ role: 'user', text: `[Media sent] ${q}` });
  saveMemory();

  try {
    const reply = await generateFromModels({
      contents: [{
        role: 'user',
        parts: [
          { text: q },
          { inline_data: { mime_type: mimeType, data: base64Data } }
        ]
      }],
      systemInstruction: {
        parts: [{
          text: 'You are J.A.R.V.I.S Prime with vision enabled. Analyze images, videos, and PDFs accurately and answer directly.'
        }]
      }
    });

    MEMORY.push({ role: 'model', text: reply });
    saveMemory();

    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ' + reply;
    speak(reply);
    updateEye(false, 'OPTIC EYE: READY', 'Analysis completed');
  } catch (err) {
    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ERROR - ' + err.message;
    updateEye(false, 'OPTIC EYE: ERROR', err.message);
  } finally {
    setCoreStatus('CORE ACTIVE');
  }
}

// ===== BUTTONS =====
if (saveKeyBtn && apiKeyInput) {
  saveKeyBtn.addEventListener('click', () => {
    const val = apiKeyInput.value.trim();
    API_KEY = val;
    localStorage.setItem(API_KEY_STORAGE, val);
    const msg = val ? 'Gemini API Key saved.' : 'Gemini API Key cleared.';
    add('SYSTEM: ' + msg, 'ai');
    speak(msg);
  });
}

if (sendBtn && input) {
  sendBtn.addEventListener('click', () => {
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    askGemini(val);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      askGemini(val);
    }
  });
}

if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    MEMORY = [];
    LONG_TERM_SUMMARY = '';
    saveMemory();
    if (chat) chat.innerHTML = '';
    add('SYSTEM: Memory cleared.', 'ai');
    speak('Memory cleared.');
  });
}

if (chipLang && langSelect) {
  chipLang.addEventListener('click', () => {
    langSelect.value = langSelect.value === 'te-IN' ? 'en-US' : 'te-IN';
    langSelect.dispatchEvent(new Event('change'));
    const msg =
      langSelect.value === 'te-IN'
        ? 'భాషను తెలుగు కి మార్చాను.'
        : 'Language switched to English.';
    add('J.A.R.V.I.S: ' + msg, 'ai');
    speak(msg);
  });
}

if (chipMem) {
  chipMem.addEventListener('click', () => {
    const msg = `మెమరీలో ${MEMORY.length} ఎంట్రీలు ఉన్నాయి.`;
    add('J.A.R.V.I.S: ' + msg, 'ai');
    speak(msg);
  });
}

if (chipBottom && chat) {
  chipBottom.addEventListener('click', () => {
    chat.scrollTop = chat.scrollHeight;
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    speak('కిందకి వెళ్ళాను.');
  });
}

if (camBtn && imgInput) {
  camBtn.addEventListener('click', () => {
    updateEye(true, 'OPTIC EYE: BACK CAM', 'Opening rear camera...');
    speak('బ్యాక్ కెమెరా ఓపెన్ చేస్తున్నాను.');
    imgInput.click();
  });
  imgInput.addEventListener('change', () => {
    const file = imgInput.files?.[0];
    if (!file) {
      updateEye(false, 'OPTIC EYE: READY', 'Tap Gallery/Files for Photos, Videos & PDFs');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const q = (input && input.value.trim()) || 'What do you see in this camera view? Describe clearly.';
      if (input) input.value = '';
      askVision(base64, file.type || 'image/jpeg', q);
    };
    reader.readAsDataURL(file);
    imgInput.value = '';
  });
}

if (selfieBtn && selfieInput) {
  selfieBtn.addEventListener('click', () => {
    updateEye(true, 'OPTIC EYE: FRONT CAM', 'Opening front camera...');
    speak('ఫ్రంట్ కెమెరా ఓపెన్ చేస్తున్నాను.');
    selfieInput.click();
  });
  selfieInput.addEventListener('change', () => {
    const file = selfieInput.files?.[0];
    if (!file) {
      updateEye(false, 'OPTIC EYE: READY', 'Tap Gallery/Files for Photos, Videos & PDFs');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const q = (input && input.value.trim()) || 'Look at me through the front camera and tell me what you see.';
      if (input) input.value = '';
      askVision(base64, file.type || 'image/jpeg', q);
    };
    reader.readAsDataURL(file);
    selfieInput.value = '';
  });
}

if (galleryBtn && galleryInput) {
  galleryBtn.addEventListener('click', () => {
    updateEye(true, 'OPTIC EYE: PICKING FILE', 'Choose photo, video, or PDF...');
    speak('గ్యాలరీ ఓపెన్ చేస్తున్నాను.');
    galleryInput.click();
  });

  galleryInput.addEventListener('change', () => {
    const file = galleryInput.files?.[0];
    if (!file) {
      updateEye(false, 'OPTIC EYE: READY', 'Tap Gallery/Files for Photos, Videos & PDFs');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      updateEye(false, 'OPTIC EYE: SIZE LIMIT', 'File exceeds 20MB limit');
      add('J.A.R.V.I.S: Please select a file under 20MB.', 'ai');
      galleryInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const mimeType =
        file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');

      let defaultQ = 'Analyze this file clearly and tell me what is inside.';
      if (mimeType.startsWith('image/')) {
        defaultQ =
          'Look closely at this image. Tell me what it shows, and if it is anime give show name, characters, and episode info.';
      } else if (mimeType.startsWith('video/')) {
        defaultQ = 'Watch this video and explain what happens in detail.';
      } else if (mimeType === 'application/pdf') {
        defaultQ = 'Read this PDF and summarize all key points clearly.';
      }

      const finalQ = (i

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

function saveMemory() {
  try {
    localStorage.setItem(MEMORY_STORAGE, JSON.stringify(MEMORY));
    localStorage.setItem(SUMMARY_STORAGE, LONG_TERM_SUMMARY);
  } catch {
    // Storage full fallback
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
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.05;
    utter.pitch = 0.9;
    const voices = window.speechSynthesis.getVoices();
    const preferredLang = (langSelect && langSelect.value) || 'te-IN';
    const shortLang = preferredLang.slice(0, 2).toLowerCase();
    const match =
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(shortLang)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('te')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

function openExternalTarget(url) {
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    window.location.href = url;
  }
}

// ===== A-TO-Z TOOLS (TIME, TIMER, APPS, REELS/SCROLL, VOICE/UI CONTROLS) =====
async function handleTools(text) {
  const raw = (text || '').trim();
  const t = raw.toLowerCase();

  // 1. క్లియర్ గా టైమ్ చెప్పడం
  if (
    /\btime\b/.test(t) ||
    t.includes('టైమ్') ||
    t.includes('సమయం') ||
    t.includes('ఎంత అయింది') ||
    t.includes('ఎంతైంది')
  ) {
    const now = new Date();
    const formatted = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `ఇప్పుడు సమయం ${formatted}, బాస్. The time is ${formatted}.`;
  }

  // 2. టైమర్ / టైమ్ పెట్టడం
  const timerMatch = t.match(
    /(\d+)\s*(seconds?|secs?|sec|minutes?|mins?|min|hours?|hrs?|hr|సెకన్లు|సెకండ్లు|సెకను|నిమిషాలు|నిమిషం|గంటలు|గంట)/i
  );
  if (
    timerMatch &&
    (t.includes('timer') ||
      t.includes('టైమర్') ||
      t.includes('టైమ్ పెట్టు') ||
      t.includes('సమయం పెట్టు') ||
      t.includes('set time') ||
      t.includes('set timer') ||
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

    const durationMs = amount * multiplier;
    setTimeout(() => {
      const doneMsg = `టైమ్ పూర్తయింది బాస్! ${amount} ${unitLabel} అయ్యాయి.`;
      add('J.A.R.V.I.S: ' + doneMsg, 'ai');
      speak(doneMsg);
    }, durationMs);

    return `${amount} ${unitLabel} కి టైమర్ పెట్టాను, బాస్.`;
  }

  // 3. Reels / Page Scroll కమాండ్
  if (
    t.includes('reels scroll') ||
    t.includes('scroll reels') ||
    t.includes('రీల్స్ స్క్రోల్') ||
    t.includes('scroll down') ||
    t.includes('కిందకి వెళ్ళు') ||
    t.includes('కిందకి స్క్రోల్')
  ) {
    if (chat) chat.scrollBy({ top: 360, behavior: 'smooth' });
    window.scrollBy({ top: 360, behavior: 'smooth' });
    return 'పేజీని కిందకి స్క్రోల్ చేశాను, బాస్. (గమనిక: బ్రౌజర్ పరిమితుల వల్ల వేరే యాప్ లోపలి రీల్స్‌ను నేరుగా స్వైప్ చేయలేదు.)';
  }

  if (t.includes('scroll up') || t.includes('పైకి వెళ్ళు') || t.includes('పైకి స్క్రోల్')) {
    if (chat) chat.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return 'పైకి స్క్రోల్ చేశాను, బాస్.';
  }

  // 4. YouTube, Instagram & ఇతర యాప్‌లు ఓపెన్ చేయడం
  const knownApps = [
    { keys: ['youtube', 'యూట్యూబ్'], name: 'YouTube', url: 'https://www.youtube.com/' },
    { keys: ['instagram', 'ఇన్‌స్టాగ్రామ్', 'ఇన్స్టాగ్రామ్'], name: 'Instagram', url: 'https://www.instagram.com/' },
    { keys: ['whatsapp', 'వాట్సాప్'], name: 'WhatsApp', url: 'https://web.whatsapp.com/' },
    { keys: ['google', 'గూగుల్', 'chrome', 'క్రోమ్'], name: 'Google', url: 'https://www.google.com/' },
    { keys: ['maps', 'మ్యాప్స్', 'google maps'], name: 'Google Maps', url: 'https://www.google.com/maps' },
    { keys: ['spotify', 'స్పాటిఫై'], name: 'Spotify', url: 'https://open.spotify.com/' },
    { keys: ['netflix', 'నెట్‌ఫ్లిక్స్', 'నెట్ఫ్లిక్స్'], name: 'Netflix', url: 'https://www.netflix.com/' },
    { keys: ['x', 'twitter', 'ట్విట్టర్'], name: 'X', url: 'https://x.com/' },
    { keys: ['amazon', 'అమెజాన్'], name: 'Amazon', url: 'https://www.amazon.in/' },
    { keys: ['flipkart', 'ఫ్లిప్‌కార్ట్'], name: 'Flipkart', url: 'https://www.flipkart.com/' }
  ];

  const wantsOpen =
    t.includes('open') ||
    t.includes('ఓపెన్') ||
    t.includes('తెరువు') ||
    t.includes('launch') ||
    t.includes('play') ||
    t.includes('ప్లే');

  for (const app of knownApps) {
    const matchedKey = app.keys.find((k) => {
      if (k === 'x') return /\bx\b/.test(t);
      return t.includes(k);
    });
    if (matchedKey && (wantsOpen || t === matchedKey)) {
      if (app.name === 'YouTube') {
        const queryPart = raw
          .replace(/(open|ఓపెన్|తెరువు|launch|play|ప్లే|youtube|యూట్యూబ్|చేయ్|చేయి|చెయ్యి|ప్లీజ్)/gi, '')
          .trim();
        if (queryPart) {
          const searchUrl =
            'https://www.youtube.com/results?search_query=' + encodeURIComponent(queryPart);
          openExternalTarget(searchUrl);
          return `YouTube లో "${queryPart}" ఓపెన్ చేశాను, బాస్.`;
        }
      }
      openExternalTarget(app.url);
      return `${app.name} ఓపెన్ చేశాను, బాస్.`;
    }
  }

  // ఏదైనా ఇతర యాప్ పేరు చెబితే
  if (wantsOpen) {
    const customApp = raw
      .replace(/(open|ఓపెన్|తెరువు|launch|app|యాప్|చేయ్|చేయి|చెయ్యి|ప్లీజ్)/gi, '')
      .trim();
    if (customApp) {
      openExternalTarget('https://www.google.com/search?q=' + encodeURIComponent(customApp));
      return `"${customApp}" కోసం ఓపెన్ చేశాను, బాస్.`;
    }
  }

  // 5. కెమెరా / గ్యాలరీ / భాష / మెమరీ కమాండ్స్
  if (t.includes('gallery') || t.includes('గ్యాలరీ') || t.includes('ఫైల్')) {
    if (galleryInput) galleryInput.click();
    return 'గ్యాలరీ / ఫైల్స్ ఓపెన్ చేస్తున్నాను, బాస్.';
  }

  if (t.includes('back cam') || t.includes('బ్యాక్ కెమెరా') || t.includes('కెమెరా')) {
    if (imgInput) imgInput.click();
    return 'బ్యాక్ కెమెరా ఓపెన్ చేస్తున్నాను, బాస్.';
  }

  if (t.includes('front cam') || t.includes('see me') || t.includes('ఫ్రంట్ కెమెరా') || t.includes('సెల్ఫీ')) {
    if (selfieInput) selfieInput.click();
    return 'ఫ్రంట్ కెమెరా ఓపెన్ చేస్తున్నాను, బాస్.';
  }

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

  if (t.includes('memory count') || t.includes('మెమరీ ఎన్ని') || t.includes('మెమరీ చెప్పు')) {
    return `నా మెమరీలో ప్రస్తుతం ${MEMORY.length} ఎంట్రీలు సేవ్ అయి ఉన్నాయి, బాస్.`;
  }

  if (t === 'clear' || t === 'clear chat' || t === 'క్లియర్' || t.includes('మెమరీ క్లియర్') || t.includes('చాట్ క్లియర్')) {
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

  const toolResult = await handleTools(clean);
  if (toolResult !== null) {
    add('J.A.R.V.I.S: ' + toolResult, 'ai');
    MEMORY.push({ role: 'model', text: toolResult });
    saveMemory();
    speak(toolResult);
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

// ===== BUTTON EVENT LISTENERS (ALL BUTTONS WIRED DIRECTLY) =====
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
        ? 'భాషను తెలుగు (TE) కి మార్చాను.'
        : 'Language switched to English (EN).';
    add('J.A.R.V.I.S: ' + msg, 'ai');
    speak(msg);
  });
}

if (chipMem) {
  chipMem.addEventListener('click', () => {
    const msg = `Saved chat entries in memory: ${MEMORY.length}.`;
    add('J.A.R.V.I.S: ' + msg, 'ai');
    speak(msg);
  });
}

if (chipBottom && chat) {
  chipBottom.addEventListener('click', () => {
    chat.scrollTop = chat.scrollHeight;
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  });
}

if (camBtn && imgInput) {
  camBtn.addEventListener('click', () => {
    updateEye(true, 'OPTIC EYE: BACK CAM', 'Opening rear camera...');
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
        file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'ap

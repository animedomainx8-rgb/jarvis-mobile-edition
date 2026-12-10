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

let API_KEY = localStorage.getItem(API_KEY_STORAGE) || '';
if (apiKeyInput && API_KEY) {
  apiKeyInput.value = API_KEY;
}

if (saveKeyBtn && apiKeyInput) {
  saveKeyBtn.addEventListener('click', () => {
    const val = apiKeyInput.value.trim();
    API_KEY = val;
    localStorage.setItem(API_KEY_STORAGE, val);
    add(val ? 'SYSTEM: Gemini API Key saved.' : 'SYSTEM: Gemini API Key cleared.', 'ai');
  });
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
  localStorage.setItem(MEMORY_STORAGE, JSON.stringify(MEMORY));
  localStorage.setItem(SUMMARY_STORAGE, LONG_TERM_SUMMARY);
}

function setCoreStatus(label) {
  if (coreTextEl && label) {
    coreTextEl.textContent = label;
  }
}

function add(text, who) {
  if (!chat) return null;
  const d = document.createElement('div');
  d.className = 'msg ' + who;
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
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1.05;
  utter.pitch = 0.85;
  const voices = window.speechSynthesis.getVoices();
  const preferredLang = (langSelect && langSelect.value) || 'te-IN';
  const shortLang = preferredLang.slice(0, 2).toLowerCase();
  const match =
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(shortLang)) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('te')) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}

// ===== 3. TOOLS (THE HANDS) + A-TO-Z VOICE/UI CONTROLS =====
async function handleTools(text) {
  const raw = (text || '').trim();
  const t = raw.toLowerCase();

  // 1. Time
  if (/\btime\b/.test(t) || t.includes('టైమ్') || t.includes('సమయం')) {
    return 'The time is ' + new Date().toLocaleTimeString() + ', Boss.';
  }

  // 2. Weather
  if (t.includes('weather') || t.includes('వాతావరణం')) {
    return await new Promise((res) => {
      if (!navigator.geolocation) {
        res('Location service not supported on this device, Boss.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current_weather=true`;
            const r = await fetch(url);
            const d = await r.json();
            const temp = d?.current_weather?.temperature;
            res(
              temp !== undefined
                ? `It is ${temp} degrees Celsius now, Boss.`
                : 'Weather temperature unavailable right now, Boss.'
            );
          } catch {
            res('Weather service error, Boss.');
          }
        },
        () => res('I need location permission for weather, Boss.')
      );
    });
  }

  // 3. Timer
  const m = t.match(/(\d+)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|సెకన్లు|నిమిషాలు|గంటలు)/i);
  if ((t.includes('timer') || t.includes('టైమర్')) && m) {
    const amount = parseInt(m[1], 10);
    const unit = m[2].toLowerCase();
    let factor = 1000;
    if (/^(hours?|hrs?|గంటలు)/.test(unit)) factor = 3600000;
    else if (/^(minutes?|mins?|నిమిషాలు)/.test(unit)) factor = 60000;
    const duration = amount * factor;

    setTimeout(() => {
      const doneMsg = `టైమర్ పూర్తయింది! ${amount} ${m[2]} అయ్యాయి.`;
      add('J.A.R.V.I.S: ' + doneMsg, 'ai');
      speak(doneMsg);
    }, duration);

    return `Timer set for ${amount} ${m[2]}, Boss.`;
  }

  // 4. Translate (EN -> TE)
  if (t.startsWith('translate') || t.includes('translate ')) {
    const q = raw.replace(/^translate\s*(this\s*)?/i, '').trim() || 'hello';
    try {
      const r = await fetch(
        'https://api.mymemory.translated.net/get?q=' +
          encodeURIComponent(q) +
          '&langpair=en|te'
      );
      const d = await r.json();
      const out = d?.responseData?.translatedText || 'Translation unavailable';
      return 'In Telugu: ' + out;
    } catch {
      return 'Translate error, Boss.';
    }
  }

  // 5. YouTube Play / Search
  if (/^(play|youtube)\b/.test(t) || t.includes('youtube ') || t.includes('ప్లే ')) {
    const q = raw.replace(/^(play|youtube\s*(search)?|ప్లే)\s*/i, '').trim();
    if (q) {
      window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank', 'noopener');
      return 'Searching YouTube for ' + q + ', Boss.';
    }
  }

  // 6. Camera / Gallery / Voice Controls via Voice or Text
  if (t.includes('gallery') || t.includes('గ్యాలరీ') || t.includes('ఫైల్ ఓపెన్') || t.includes('open files')) {
    if (galleryInput) galleryInput.click();
    return 'Opening gallery and files selector, Boss.';
  }

  if (t.includes('back cam') || t.includes('బ్యాక్ కెమెరా') || t.includes('కెమెరా తీయి')) {
    if (imgInput) imgInput.click();
    return 'Opening back camera, Boss.';
  }

  if (t.includes('front cam') || t.includes('see me') || t.includes('ఫ్రంట్ కెమెరా') || t.includes('సెల్ఫీ') || t.includes('నన్ను చూడు')) {
    if (selfieInput) selfieInput.click();
    return 'Opening front camera, Boss.';
  }

  if (t.includes('stop voice') || t.includes('వాయిస్ ఆపు') || t.includes('మాట్లాడకు')) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    return 'Voice output stopped, Boss.';
  }

  // 7. Language & UI Navigation Commands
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

  if (t.includes('scroll down') || t.includes('కిందకి వెళ్ళు') || t.includes('కిందకి స్క్రోల్')) {
    if (chat) chat.scrollTop = chat.scrollHeight;
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    return 'Scrolled down, Boss.';
  }

  if (t.includes('scroll up') || t.includes('పైకి వెళ్ళు') || t.includes('పైకి స్క్రోల్')) {
    if (chat) chat.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return 'Scrolled up, Boss.';
  }

  if (t.includes('memory count') || t.includes('మెమరీ ఎన్ని') || t.includes('మెమరీ చెప్పు')) {
    return `I currently have ${MEMORY.length} saved chat entries in memory, Boss.`;
  }

  if (t === 'clear' || t === 'clear chat' || t === 'క్లియర్' || t.includes('మెమరీ క్లియర్') || t.includes('చాట్ క్లియర్')) {
    MEMORY = [];
    LONG_TERM_SUMMARY = '';
    saveMemory();
    if (chat) chat.innerHTML = '';
    return 'Memory and chat cleared, Boss.';
  }

  return null; // Tool match కాకపోతే Gemini Brain కి వెళ్తుంది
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
    // Silent fallback if background summary update fails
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

  // ముందుగా Local Tools / Voice Controls చెక్ చేస్తుంది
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
          text: 'You are J.A.R.V.I.S Prime, a helpful, direct, and loyal AI assistant. Use saved memory notes and chat history accurately. Answer whatever the user asks clearly and directly without dodging questions. Reply in Telugu if the user speaks/writes in Telugu, or in English if in English.'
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
  } catch (err) {
    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ERROR - ' + err.message;
  } finally {
    setCoreStatus('CORE ACTIVE');
  }
}

function attachImageHandler(btnEl, inputEl, defaultPrompt) {
  if (!btnEl || !inputEl) return;
  btnEl.addEventListener('click', () => inputEl.click());
  inputEl.addEventListener('change', () => {
    const file = inputEl.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const q = (input && input.value.trim()) || defaultPrompt;
      if (input) input.value = '';
      askVision(base64, file.type || 'image/jpeg', q);
    };
    reader.readAsDataURL(file);
    inputEl.value = '';
  });
}

attachImageHandler(camBtn, imgInput, 'What do you see in this camera view? Describe clearly.');
attachImageHandler(selfieBtn, selfieInput, 'Look at me through the front camera and tell me what you see.');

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
  });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition && micBtn) {
  const rec = new SpeechRecognition();
  rec.interimResults = false;

  micBtn.addEventListener('click', () => {
    rec.lang = (langSelect && langSelect.value) || 'te-IN';
    micBtn.innerText = 'LISTENING...';
    setCoreStatus('VOICE LISTENING');
    try {
      rec.start();
    } catch {
      micBtn.innerText = '🎤 MIC';
      setCoreStatus('CORE ACTIVE');
    }
  });

  rec.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    askGemini(transcript);
  };

  rec.onerror = () => {
    micBtn.innerText = '🎤 MIC';
    setCoreStatus('CORE ACTIVE');
  };

  rec.onend = () => {
    micBtn.innerText = '🎤 MIC';
    setCoreStatus('CORE ACTIVE');
  };
}

renderSavedHistory();
if (MEMORY.length === 0) {
  add('J.A.R.V.I.S Prime online. Long-term memory & tools active.', 'ai');
    }

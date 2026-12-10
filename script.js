const KEY_STORAGE = 'jarvis_prime_v2_key';
const MEM_STORAGE = 'jarvis_prime_v2_mem';
const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest'];

const apiKeyInput = document.getElementById('apiKeyInput');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const langSelect = document.getElementById('langSelect');
const galleryBtn = document.getElementById('galleryBtn');
const micBtn = document.getElementById('micBtn');
const camBtn = document.getElementById('camBtn');
const selfieBtn = document.getElementById('selfieBtn');
const clearBtn = document.getElementById('clearBtn');
const galleryInput = document.getElementById('galleryInput');
const camInput = document.getElementById('camInput');
const selfieInput = document.getElementById('selfieInput');
const chatBox = document.getElementById('chatBox');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const statusText = document.getElementById('statusText');
const opticEye = document.getElementById('opticEye');
const opticIris = document.getElementById('opticIris');
const eyeTitle = document.getElementById('eyeTitle');
const eyeSub = document.getElementById('eyeSub');

let apiKey = localStorage.getItem(KEY_STORAGE) || '';
if (apiKeyInput && apiKey) {
  apiKeyInput.value = apiKey;
}

let history = [];
try {
  history = JSON.parse(localStorage.getItem(MEM_STORAGE) || '[]');
  if (!Array.isArray(history)) history = [];
} catch {
  history = [];
}

function setStatus(label) {
  if (statusText) statusText.textContent = label;
}

function setEye(active, title, sub) {
  if (opticEye) opticEye.classList.toggle('scanning', Boolean(active));
  if (eyeTitle && title) eyeTitle.textContent = title;
  if (eyeSub && sub) eyeSub.textContent = sub;
}

function saveHistory() {
  try {
    localStorage.setItem(MEM_STORAGE, JSON.stringify(history.slice(-30)));
  } catch {}
}

function beep(freq = 760, ms = 85) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
    setTimeout(() => ctx.close().catch(() => {}), ms + 40);
  } catch {}
}

function speak(text) {
  if (!text || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = String(text).replace(/[*#_`]/g, '').trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    const chosen = (langSelect && langSelect.value) || 'te-IN';
    utter.lang = chosen;
    const voices = window.speechSynthesis.getVoices() || [];
    const prefix = chosen.slice(0, 2).toLowerCase();
    const v = voices.find((item) => item.lang && item.lang.toLowerCase().startsWith(prefix));
    if (v) {
      utter.voice = v;
      utter.lang = v.lang;
    }
    window.speechSynthesis.speak(utter);
  } catch {}
}

function addChat(text, role) {
  if (!chatBox) return null;
  const el = document.createElement('div');
  el.className = 'msg ' + (role === 'user' ? 'user' : 'ai');
  el.textContent = text;
  chatBox.appendChild(el);
  chatBox.scrollTop = chatBox.scrollHeight;
  return el;
}

function launchExternal(url) {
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
        window.location.href = url;
      }
    }, 300);
  } catch {
    window.location.href = url;
  }
}

function runLocalCommand(rawText) {
  const raw = (rawText || '').trim();
  const t = raw.toLowerCase();
  if (!raw) return null;

  // 1. Time
  if (/\btime\b/.test(t) || t.includes('టైమ్') || t.includes('సమయం') || t.includes('ఎంతైంది')) {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `ఇప్పుడు సమయం ${nowTime}, బాస్.`;
  }

  // 2. Timer
  const tm = t.match(/(\d+)\s*(seconds?|secs?|sec|minutes?|mins?|min|hours?|hrs?|hr|సెకన్లు|సెకండ్లు|నిమిషాలు|నిమిషం|గంటలు|గంట)/i);
  if (tm && (t.includes('timer') || t.includes('టైమర్') || t.includes('టైమ్ పెట్టు') || t.includes('alarm') || t.includes('అలారం'))) {
    const num = parseInt(tm[1], 10);
    const unit = tm[2].toLowerCase();
    let mult = 1000;
    let label = 'సెకన్లు';
    if (/^(hours?|hrs?|hr|గంట)/.test(unit)) {
      mult = 3600000;
      label = 'గంటలు';
    } else if (/^(minutes?|mins?|min|నిమిష)/.test(unit)) {
      mult = 60000;
      label = 'నిమిషాలు';
    }
    setTimeout(() => {
      const done = `టైమర్ పూర్తయింది బాస్! ${num} ${label} అయ్యాయి.`;
      addChat('J.A.R.V.I.S: ' + done, 'ai');
      speak(done);
    }, num * mult);
    return `${num} ${label} కి టైమర్ పెట్టాను, బాస్.`;
  }

  // 3. Apps (YouTube, Instagram, WhatsApp, Google, etc.)
  const appList = [
    { keys: ['youtube', 'యూట్యూబ్'], name: 'YouTube', url: 'https://m.youtube.com/' },
    { keys: ['instagram', 'ఇన్‌స్టాగ్రామ్', 'ఇన్స్టాగ్రామ్'], name: 'Instagram', url: 'https://www.instagram.com/' },
    { keys: ['whatsapp', 'వాట్సాప్'], name: 'WhatsApp', url: 'https://wa.me/' },
    { keys: ['google', 'గూగుల్'], name: 'Google', url: 'https://www.google.com/' }
  ];

  const wantsOpen = t.includes('open') || t.includes('ఓపెన్') || t.includes('తెరువు') || t.includes('play') || t.includes('ప్లే');
  for (const app of appList) {
    if (app.keys.some((k) => t.includes(k)) && (wantsOpen || app.keys.includes(t))) {
      let url = app.url;
      let reply = `${app.name} ఓపెన్ చేస్తున్నాను, బాస్.`;
      if (app.name === 'YouTube') {
        const q = raw.replace(/(open|ఓపెన్|తెరువు|play|ప్లే|youtube|యూట్యూబ్|చేయ్|చేయి|ప్లీజ్)/gi, '').trim();
        if (q) {
          url = 'https://m.youtube.com/results?search_query=' + encodeURIComponent(q);
          reply = `YouTube లో ${q} ఓపెన్ చేస్తున్నాను, బాస్.`;
        }
      }
      speak(reply);
      setTimeout(() => launchExternal(url), 250);
      return reply;
    }
  }

  if (wantsOpen) {
    const custom = raw.replace(/(open|ఓపెన్|తెరువు|play|ప్లే|app|యాప్|చేయ్|చేయి|ప్లీజ్)/gi, '').trim();
    if (custom) {
      const reply = `${custom} ఓపెన్ చేస్తున్నాను, బాస్.`;
      speak(reply);
      setTimeout(() => launchExternal('https://www.google.com/search?q=' + encodeURIComponent(custom)), 250);
      return reply;
    }
  }

  // 4. Scroll / Reels Scroll
  if (t.includes('reels') || t.includes('రీల్స్') || t.includes('scroll') || t.includes('స్క్రోల్') || t.includes('కిందకి')) {
    if (chatBox) chatBox.scrollBy({ top: 340, behavior: 'smooth' });
    window.scrollBy({ top: 340, behavior: 'smooth' });
    return 'స్క్రోల్ చేశాను, బాస్.';
  }

  // 5. Clear
  if (t === 'clear' || t === 'క్లియర్' || t.includes('క్లియర్ చేయి')) {
    history = [];
    saveHistory();
    if (chatBox) chatBox.innerHTML = '';
    return 'చాట్ మరియు మెమరీ క్లియర్ చేశాను, బాస్.';
  }

  return null;
}

async function callGemini(parts) {
  if (!apiKey) {
    throw new Error('ముందు API Key పేస్ట్ చేసి SAVE నొక్కండి.');
  }
  let lastErr = null;
  for (const model of MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            systemInstruction: {
              parts: [{ text: 'You are J.A.R.V.I.S Prime. Reply clearly in Telugu or English matching the user.' }]
            }
          })
        }
      );
      const data = await res.json();
      if (!res.ok || data.error) {
        lastErr = new Error(data.error?.message || `HTTP ${res.status}`);
        continue;
      }
      const out = data.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n').trim();
      if (out) return out;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('సమాధానం రాలేదు.');
}

async function handleText(text) {
  const clean = (text || '').trim();
  if (!clean) return;

  addChat('YOU: ' + clean, 'user');
  history.push({ role: 'user', text: clean });
  saveHistory();

  const localReply = runLocalCommand(clean);
  if (localReply !== null) {
    addChat('J.A.R.V.I.S: ' + localReply, 'ai');
    history.push({ role: 'ai', text: localReply });
    saveHistory();
    if (!localReply.includes('ఓపెన్ చేస్తున్నాను')) speak(localReply);
    return;
  }

  const aiNode = addChat('J.A.R.V.I.S: ఆలోచిస్తున్నాను...', 'ai');
  setStatus('CORE THINKING');
  setEye(true, 'OPTIC EYE: THINKING', 'Processing response...');

  try {
    const reply = await callGemini([{ text: clean }]);
    if (aiNode) aiNode.textContent = 'J.A.R.V.I.S: ' + reply;
    history.push({ role: 'ai', text: reply });
    saveHistory();
    speak(reply);
  } catch (err) {
    if (aiNode) aiNode.textContent = 'J.A.R.V.I.S: ' + err.message;
  } finally {
    setStatus('CORE ACTIVE');
    setEye(false, 'OPTIC EYE: READY', 'Photos • Videos • PDFs • Voice Control');
  }
}

function handleFile(file, promptText) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const rawUrl = String(reader.result || '');
    const b64 = rawUrl.includes(',') ? rawUrl.split(',')[1] : '';
    const mime = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
    const prompt = (msgInput && msgInput.value.trim()) || promptText;
    if (msgInput) msgInput.value = '';

    addChat('YOU: [FILE] ' + file.name, 'user');
    const aiNode = addChat('J.A.R.V.I.S: చూస్తున్నాను...', 'ai');
    setStatus('OPTIC SCANNING');
    setEye(true, 'OPTIC EYE: SCANNING', file.name);

    try {
      const reply = await callGemini([
        { text: prompt },
        { inline_data: { mime_type: mime, data: b64 } }
      ]);
      if (aiNode) aiNode.textContent = 'J.A.R.V.I.S: ' + reply;
      speak(reply);
    } catch (err) {
      if (aiNode) aiNode.textContent = 'J.A.R.V.I.S: ' + err.message;
    } finally {
      setStatus('CORE ACTIVE');
      setEye(false, 'OPTIC EYE: READY', 'Scanned: ' + file.name);
    }
  };
  reader.readAsDataURL(file);
}

saveKeyBtn?.addEventListener('click', () => {
  beep(800, 80);
  apiKey = (apiKeyInput?.value || '').trim();
  localStorage.setItem(KEY_STORAGE, apiKey);
  const msg = apiKey ? 'API Key సేవ్ అయింది, బాస్.' : 'API Key క్లియర్ అయింది.';
  addChat('SYSTEM: ' + msg, 'ai');
  speak(msg);
});

sendBtn?.addEventListener('click', () => {
  beep(800, 80);
  const v = (msgInput?.value || '').trim();
  if (!v) return;
  if (msgInput) msgInput.value = '';
  handleText(v);
});

msgInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sendBtn?.click();
  }
});

clearBtn?.addEventListener('click', () => {
  beep(500, 100);
  history = [];
  saveHistory();
  if (chatBox) chatBox.innerHTML = '';
  const msg = 'క్లియర్ చేశాను, బాస్.';
  addChat('SYSTEM: ' + msg, 'ai');
  speak(msg);
});

galleryBtn?.addEventListener('click', () => {
  beep(760, 80);
  galleryInput?.click();
});

galleryInput?.addEventListener('change', () => {
  const f = galleryInput.files?.[0];
  handleFile(f, 'ఈ ఫోటో/వీడియో/PDF లో ఏముంది? వివరాలు చెప్పు.');
  galleryInput.value = '';
});

camBtn?.addEventListener('click', () => {
  beep(760, 80);
  camInput?.click();
});

camInput?.addEventListener('change', () => {
  const f = camInput.files?.[0];
  handleFile(f, 'ఈ కెమెరా ఫోటోలో ఏం కనిపిస్తోంది? స్పష్టంగా చెప్పు.');
  camInput.value = '';
});

selfieBtn?.addEventListener('click', () => {
  beep(760, 80);
  selfieInput?.click();
});

selfieInput?.addEventListener('change', () => {
  const f = selfieInput.files?.[0];
  handleFile(f, 'ఫ్రంట్ కెమెరాలో ఏం కనిపిస్తోంది?');
  selfieInput.value = '';
});

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (micBtn) {
  if (!SpeechRec) {
    micBtn.addEventListener('click', () => {
      addChat('SYSTEM: ఈ బ్రౌజర్‌లో MIC సపోర్ట్ లేదు. Chrome వాడండి.', 'ai');
    });
  } else {
    const rec = new SpeechRec();
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    micBtn.addEventListener('click', () => {
      beep(920, 90);
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      rec.lang = langSelect?.value || 'te-IN';
      micBtn.textContent = '🎤 LISTENING...';
      setStatus('VOICE LISTENING');
      setEye(true, 'OPTIC EYE: LISTENING', 'మాట్లాడండి...');
      try {
        rec.start();
      } catch {
        micBtn.textContent = '🎤 MIC';
        setStatus('CORE ACTIVE');
        setEye(false, 'OPTIC EYE: READY', 'Photos • Videos • PDFs • Voice Control');
      }
    });

    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || '';
      if (spoken) handleText(spoken);
    };

    rec.onerror = (e) => {
      micBtn.textContent = '🎤 MIC';
      setStatus('CORE ACTIVE');
      setEye(false, 'OPTIC EYE: READY', 'Photos • Videos • PDFs • Voice Control');
      addChat('SYSTEM: Mic error - ' + (e.error || 'పర్మిషన్ చెక్ చేయండి'), 'ai');
    };

    rec.onend = () => {
      micBtn.textContent = '🎤 MIC';
      setStatus('CORE ACTIVE');
      setEye(false, 'OPTIC EYE: READY', 'Photos • Videos • PDFs • Voice Control');
    };
  }
}

if (opticIris) {
  let tick = 0;
  setInterval(() => {
    tick += 0.06;
    const dx = Math.round(Math.sin(tick) * 6);
    const dy = Math.round(Math.cos(tick * 0.8) * 3);
    opticIris.style.transform = `translate(${dx}px, ${dy}px)`;
  }, 90);
}

if (history.length > 0) {
  for (const item of history) {
    addChat((item.role === 'user' ? 'YOU: ' : 'J.A.R.V.I.S: ') + item.text, item.role);
  }
} else {
  addChat('J.A.R.V.I.S Prime v2 సిద్ధంగా ఉంది, బాస్.', 'ai');
        }

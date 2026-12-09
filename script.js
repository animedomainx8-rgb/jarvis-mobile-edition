const API_KEY_STORAGE = 'jarvis_key';
const MEMORY_STORAGE = 'jarvis_memory';
const SUMMARY_STORAGE = 'jarvis_memory_summary';
const MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

let API_KEY = localStorage.getItem(API_KEY_STORAGE) || '';
if (!API_KEY) {
  const enteredKey = prompt('Enter your Gemini API Key:');
  if (enteredKey && enteredKey.trim()) {
    API_KEY = enteredKey.trim();
    localStorage.setItem(API_KEY_STORAGE, API_KEY);
  }
}

let MEMORY = [];
try {
  MEMORY = JSON.parse(localStorage.getItem(MEMORY_STORAGE) || '[]');
  if (!Array.isArray(MEMORY)) MEMORY = [];
} catch {
  MEMORY = [];
}

let LONG_TERM_SUMMARY = localStorage.getItem(SUMMARY_STORAGE) || '';

const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const sendBtn = document.getElementById('send');
const clearBtn = document.getElementById('clear-btn');
const micBtn = document.getElementById('mic-btn');
const camBtn = document.getElementById('cam-btn');
const imgInput = document.getElementById('img-input');

function saveMemory() {
  localStorage.setItem(MEMORY_STORAGE, JSON.stringify(MEMORY));
  localStorage.setItem(SUMMARY_STORAGE, LONG_TERM_SUMMARY);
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
  const match = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('te')) ||
                voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}

async function generateFromModels(payloadBody) {
  if (!API_KEY) {
    throw new Error('Gemini API key missing. Please set your API key first.');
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
  const botEl = add('J.A.R.V.I.S: Thinking...', 'ai');

  MEMORY.push({ role: 'user', text: clean });
  saveMemory();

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
  }
}

async function askVision(base64Data, mimeType, questionText) {
  const q = (questionText || 'What do you see? Describe clearly.').trim();
  add('YOU: [IMAGE] ' + q, 'user');
  const botEl = add('J.A.R.V.I.S: Analyzing image...', 'ai');

  MEMORY.push({ role: 'user', text: `[Image sent] ${q}` });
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
          text: 'You are J.A.R.V.I.S Prime with vision enabled. Analyze images accurately and answer directly.'
        }]
      }
    });

    MEMORY.push({ role: 'model', text: reply });
    saveMemory();

    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ' + reply;
    speak(reply);
  } catch (err) {
    if (botEl) botEl.innerText = 'J.A.R.V.I.S: ERROR - ' + err.message;
  }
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
  });
}

if (camBtn && imgInput) {
  camBtn.addEventListener('click', () => imgInput.click());
  imgInput.addEventListener('change', () => {
    const file = imgInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const q = input ? input.value : '';
      if (input) input.value = '';
      askVision(base64, file.type || 'image/jpeg', q);
    };
    reader.readAsDataURL(file);
    imgInput.value = '';
  });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition && micBtn) {
  const rec = new SpeechRecognition();
  rec.interimResults = false;

  micBtn.addEventListener('click', () => {
    rec.lang = 'te-IN';
    micBtn.innerText = 'LISTENING...';
    rec.start();
  });

  rec.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    askGemini(transcript);
  };

  rec.onend = () => {
    micBtn.innerText = '🎤 MIC';
  };
}

renderSavedHistory();
if (MEMORY.length === 0) {
  add('J.A.R.V.I.S Prime online. Long-term memory active.', 'ai');
}

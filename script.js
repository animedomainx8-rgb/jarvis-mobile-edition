const MODEL_NAME = 'gemini-3.5-flash-lite';
const STORAGE_KEY = 'jarvis_gemini_api_key';

const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const sendBtn = document.getElementById('send');
const apiKeyInput = document.getElementById('apiKey');
const saveKeyBtn = document.getElementById('saveKey');
const langSelect = document.getElementById('langSelect');
const micBtn = document.getElementById('micBtn');
const coreText = document.getElementById('coreText');
const voiceStatus = document.getElementById('voiceStatus');
const memStatus = document.getElementById('memStatus');
const netStatus = document.getElementById('netStatus');

const history = [];

const savedKey = localStorage.getItem(STORAGE_KEY) || '';
if (savedKey) {
  apiKeyInput.value = savedKey;
}

function updateNet() {
  if (navigator.onLine) {
    netStatus.textContent = 'ONLINE';
    netStatus.className = 'on';
  } else {
    netStatus.textContent = 'OFFLINE';
    netStatus.className = 'off';
  }
}
window.addEventListener('online', updateNet);
window.addEventListener('offline', updateNet);
updateNet();

function add(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who;
  d.innerText = text;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}

function updateMemory() {
  memStatus.textContent = `${history.length} ACTIVE`;
  memStatus.className = history.length > 0 ? 'on' : 'off';
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = langSelect.value;
  utter.onstart = () => {
    voiceStatus.textContent = 'SPEAKING';
    voiceStatus.className = 'on';
    coreText.textContent = 'SPEAKING...';
  };
  utter.onend = () => {
    voiceStatus.textContent = 'READY';
    voiceStatus.className = 'off';
    coreText.textContent = 'CORE ACTIVE';
  };
  window.speechSynthesis.speak(utter);
}

saveKeyBtn.onclick = () => {
  const key = apiKeyInput.value.trim();
  localStorage.setItem(STORAGE_KEY, key);
  add(key ? 'J.A.R.V.I.S: API key saved locally.' : 'J.A.R.V.I.S: API key cleared.', 'ai');
};

async function sendMessage(overrideText) {
  const t = (overrideText ?? input.value).trim();
  if (!t) return;

  const apiKey = apiKeyInput.value.trim() || localStorage.getItem(STORAGE_KEY) || '';
  if (!overrideText) input.value = '';

  add('YOU: ' + t, 'user');
  const botMsg = add('J.A.R.V.I.S: Processing...', 'ai');

  if (!apiKey) {
    botMsg.innerText = 'J.A.R.V.I.S: Enter and save your Gemini API key first.';
    return;
  }

  coreText.textContent = 'PROCESSING...';
  history.push({ role: 'user', parts: [{ text: t }] });
  updateMemory();

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: history,
        systemInstruction: {
          parts: [{
            text: langSelect.value === 'te-IN'
              ? 'You are J.A.R.V.I.S, a mobile AI assistant. Reply clearly and concisely in Telugu.'
              : 'You are J.A.R.V.I.S, a mobile AI assistant. Reply clearly and concisely.'
          }]
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `HTTP ${response.status}`);
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n') || 'Systems online. How may I assist you, Boss?';

    history.push({ role: 'model', parts: [{ text: reply }] });
    updateMemory();
    botMsg.innerText = 'J.A.R.V.I.S: ' + reply;
    speak(reply);
  } catch (err) {
    botMsg.innerText = 'J.A.R.V.I.S: Error - ' + err.message;
  } finally {
    coreText.textContent = 'CORE ACTIVE';
  }
}

sendBtn.onclick = () => sendMessage();
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.interimResults = false;

  micBtn.onclick = () => {
    recognition.lang = langSelect.value;
    voiceStatus.textContent = 'LISTENING';
    voiceStatus.className = 'on';
    coreText.textContent = 'LISTENING...';
    recognition.start();
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    input.value = transcript;
    sendMessage(transcript);
  };

  recognition.onerror = () => {
    voiceStatus.textContent = 'READY';
    voiceStatus.className = 'off';
    coreText.textContent = 'CORE ACTIVE';
  };

  recognition.onend = () => {
    if (voiceStatus.textContent === 'LISTENING') {
      voiceStatus.textContent = 'READY';
      voiceStatus.className = 'off';
      coreText.textContent = 'CORE ACTIVE';
    }
  };
} else {
  micBtn.disabled = true;
  micBtn.textContent = 'MIC N/A';
}

add('J.A.R.V.I.S: Systems online. Save your Gemini API key and ask anything.', 'ai');
      

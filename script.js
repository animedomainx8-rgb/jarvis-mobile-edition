const STORAGE_KEY_NAME = "jarvis_user_api_key";
const GEMINI_MODEL = "gemini-3.5-flash-lite";

const orb = document.getElementById("jarvis-orb");
const ring = document.getElementById("orb-ring");
const pulse = document.getElementById("orb-pulse");
const statusEl = document.getElementById("status");
const replyEl = document.getElementById("reply");
const promptEl = document.getElementById("prompt");
const mediaPicker = document.getElementById("media-picker");
const apiKeyPanel = document.getElementById("apikey-panel");
const apiKeyToggleBtn = document.getElementById("apikey-toggle-btn");
const apiKeyInput = document.getElementById("api-key-input");
const keyStatusMsg = document.getElementById("key-status-msg");

let lastReplyText = "";
let speakFallbackTimer = null;

const STATES = {
  IDLE: {
    main: "#00ffff",
    dark: "#004d66",
    label: "SYSTEM READY • IDLE"
  },
  LISTENING: {
    main: "#22c55e",
    dark: "#14532d",
    label: "LISTENING FOR VOICE..."
  },
  THINKING: {
    main: "#f59e0b",
    dark: "#78350f",
    label: "THINKING • PROCESSING..."
  },
  SPEAKING: {
    main: "#a855f7",
    dark: "#3b0764",
    label: "✓ ACTIVE • RESPONDING"
  }
};

function setJarvisVisualState(state) {
  const key = String(state || "IDLE").toUpperCase();
  const cfg = STATES[key] || STATES.IDLE;

  document.documentElement.style.setProperty("--orb-main", cfg.main);
  document.documentElement.style.setProperty("--orb-dark", cfg.dark);

  if (orb) {
    orb.style.background = `radial-gradient(circle, #ffffff 0%, ${cfg.main} 45%, ${cfg.dark} 100%)`;
    orb.style.boxShadow = `0 0 28px ${cfg.main}, inset 0 0 16px #ffffff`;
  }
  if (ring) ring.style.borderColor = cfg.main;
  if (pulse) pulse.style.borderColor = cfg.main;
  if (statusEl) {
    statusEl.innerText = cfg.label;
    statusEl.style.color = cfg.main;
    statusEl.style.borderColor = cfg.main;
  }
}

// 🔑 API KEY VAULT CONTROLS
function getSavedApiKey() {
  return (localStorage.getItem(STORAGE_KEY_NAME) || "").trim();
}

function updateKeyBadge() {
  const saved = getSavedApiKey();
  if (keyStatusMsg) {
    keyStatusMsg.innerText = saved
      ? `✓ API Key సేవ్ అయి ఉంది (${saved.slice(0, 6)}••••)`
      : "⚠️ ఇంకా API Key సేవ్ చేయలేదు.";
  }
}

function toggleApiKeyBox() {
  if (!apiKeyPanel) return;
  const isHidden = apiKeyPanel.classList.toggle("hidden");
  if (apiKeyToggleBtn) apiKeyToggleBtn.classList.toggle("active", !isHidden);
  if (!isHidden) {
    const saved = getSavedApiKey();
    if (apiKeyInput) apiKeyInput.value = saved;
    updateKeyBadge();
    if (apiKeyInput) apiKeyInput.focus();
  }
}

function saveApiKey() {
  const val = (apiKeyInput?.value || "").trim();
  if (!val) {
    if (keyStatusMsg) keyStatusMsg.innerText = "⚠️ ముందు బాక్స్‌లో మీ API Key పేస్ట్ చేయండి!";
    return;
  }
  localStorage.setItem(STORAGE_KEY_NAME, val);
  updateKeyBadge();
  replyEl.innerText = "✓ API Key మీ ఫోన్ బ్రౌజర్‌లో సేవ్ అయింది! ఇప్పుడు SEND REQUEST లేదా VOICE నొక్కండి.";
}

function removeApiKey() {
  localStorage.removeItem(STORAGE_KEY_NAME);
  if (apiKeyInput) apiKeyInput.value = "";
  updateKeyBadge();
  replyEl.innerText = "API Key తొలగించబడింది.";
}

function clearOutput() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  clearTimeout(speakFallbackTimer);
  lastReplyText = "";
  replyEl.innerText = "Cleared. Ready for new command.";
  setJarvisVisualState("IDLE");
}

// PHOTOS / VIDEOS
function openMediaPicker(acceptType) {
  if (!mediaPicker) return;
  mediaPicker.removeAttribute("capture");
  mediaPicker.accept = acceptType;
  mediaPicker.click();
}

function handleMediaSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const isVideo = file.type.startsWith("video/");
  const mediaLabel = isVideo ? "VIDEO" : "PHOTO";
  const sizeMB = (file.size / (1024 * 1024)).toFixed(2);

  promptEl.value = `Analyze this ${mediaLabel.toLowerCase()} file info: name="${file.name}", type="${file.type || "unknown"}", size=${sizeMB} MB. Give me a quick practical tip.`;
  replyEl.innerText = `✓ ${mediaLabel} Selected: ${file.name} (${sizeMB} MB)\nPrompt ready. Tap "⚡ SEND REQUEST" to ask J.A.R.V.I.S.`;
  setJarvisVisualState("IDLE");
  event.target.value = "";
}

// QUICK STATUS
function runQuickStatus() {
  setJarvisVisualState("THINKING");
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const netStatus = navigator.onLine ? "ONLINE" : "OFFLINE";
  const keyReady = getSavedApiKey() ? "SAVED ✓" : "MISSING ⚠️";

  const report =
    `⚡ J.A.R.V.I.S QUICK STATUS\n` +
    `• Date: ${dateStr}\n` +
    `• Time: ${timeStr}\n` +
    `• Network: ${netStatus}\n` +
    `• Model: ${GEMINI_MODEL}\n` +
    `• API Key: ${keyReady}`;

  lastReplyText = report;
  replyEl.innerText = report;
  speakText(`System online. Current time is ${timeStr}.`);
}

// "Hello Jarvis" అని చెబితే లేదా టైప్ చేస్తే "Hello Boss" అని చెప్పే ప్రత్యేక రిప్లై
function checkWakeGreeting(rawText) {
  const normalized = (rawText || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (
    normalized === "hello jarvis" ||
    normalized === "hi jarvis" ||
    normalized === "hey jarvis" ||
    normalized === "హలో జార్విస్" ||
    normalized === "హాయ్ జార్విస్"
  ) {
    return "Hello Boss";
  }
  return null;
}

async function ask(overrideText) {
  const text = (typeof overrideText === "string" ? overrideText : promptEl.value).trim();
  if (!text) {
    replyEl.innerText = "దయచేసి ముందు ఏదైనా ప్రశ్న రాయండి లేదా VOICE బటన్ నొక్కండి.";
    return;
  }

  // ముందుగా "Hello Jarvis" గ్రీటింగ్ చెక్ చేస్తుంది
  const greetingReply = checkWakeGreeting(text);
  if (greetingReply) {
    lastReplyText = greetingReply;
    replyEl.innerText = greetingReply;
    speakText(greetingReply);
    return;
  }

  const apiKey = getSavedApiKey();
  if (!apiKey) {
    replyEl.innerText = "⚠️ ముందు పైన ఉన్న '🔑 API KEY' బటన్ నొక్కి, బాక్స్‌లో మీ API Key పేస్ట్ చేసి SAVE నొక్కండి.";
    if (apiKeyPanel && apiKeyPanel.classList.contains("hidden")) {
      toggleApiKeyBox();
    }
    return;
  }

  setJarvisVisualState("THINKING");
  replyEl.innerText = "PROCESSING...";

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }]
        })
      }
    );

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `HTTP ${res.status}`);
    }

    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || "No text returned.";
    lastReplyText = answer;
    replyEl.innerText = answer;
    speakText(answer);
  } catch (err) {
    replyEl.innerText = `ERROR: ${err.message}`;
    if (statusEl) {
      statusEl.innerText = "ERROR • CHECK MODEL / KEY";
      statusEl.style.color = "#f87171";
      statusEl.style.borderColor = "#f87171";
    }
    setTimeout(() => setJarvisVisualState("IDLE"), 2500);
  }
}

function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    replyEl.innerText = "ఈ బ్రౌజర్‌లో Voice Recognition సపోర్ట్ లేదు. Google Chrome వాడండి.";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    setJarvisVisualState("LISTENING");
    replyEl.innerText = "🎙️ వింటున్నాను... 'Hello Jarvis' అని చెప్పండి.";
  };

  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    promptEl.value = spoken;

    const greetingReply = checkWakeGreeting(spoken);
    if (greetingReply) {
      lastReplyText = greetingReply;
      replyEl.innerText = greetingReply;
      speakText(greetingReply);
    } else {
      ask(spoken);
    }
  };

  recognition.onerror = (event) => {
    replyEl.innerText = `VOICE ERROR: ${event.error}`;
    setJarvisVisualState("IDLE");
  };

  recognition.onend = () => {
    if (statusEl && statusEl.innerText.includes("LISTENING")) {
      setJarvisVisualState("IDLE");
    }
  };

  try {
    recognition.start();
  } catch (e) {
    replyEl.innerText = `MIC START FAILED: ${e.message}`;
    setJarvisVisualState("IDLE");
  }
}

function speakLastReply() {
  const txt = lastReplyText || replyEl?.innerText || "";
  if (!txt || txt === "Waiting for response...") return;
  speakText(txt);
}

function speakText(text) {
  clearTimeout(speakFallbackTimer);

  if (!("speechSynthesis" in window) || !text) {
    setJarvisVisualState("SPEAKING");
    speakFallbackTimer = setTimeout(() => setJarvisVisualState("IDLE"), 2200);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const cleanText = text.replace(/[*#`•⚡]/g, " ").replace(/\s+/g, " ").trim().slice(0, 320);
    if (!cleanText) {
      setJarvisVisualState("IDLE");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const hasTelugu = /[\u0C00-\u0C7F]/.test(cleanText);

    const matchedVoice = voices.find((v) =>
      hasTelugu ? v.lang.toLowerCase().startsWith("te") : v.lang.toLowerCase().startsWith("en")
    );
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    } else {
      utterance.lang = hasTelugu ? "te-IN" : "en-US";
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    setJarvisVisualState("SPEAKING");
    speakFallbackTimer = setTimeout(() => setJarvisVisualState("IDLE"), 6000);

    utterance.onend = () => {
      clearTimeout(speakFallbackTimer);
      setJarvisVisualState("IDLE");
    };
    utterance.onerror = () => {
      clearTimeout(speakFallbackTimer);
      setJarvisVisualState("IDLE");
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    setJarvisVisualState("IDLE");
  }
}

if ("speechSynthesis" in window && window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

setJarvisVisualState("IDLE");

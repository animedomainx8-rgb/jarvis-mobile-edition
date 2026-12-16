const GEMINI_MODEL = "gemini-3.5-flash-lite";
const OPTIONAL_API_KEY = ""; // కావాలంటే ఇక్కడ పెట్టవచ్చు లేదా ఖాళీగా ఉంచవచ్చు

const orb = document.getElementById("jarvis-orb");
const ring = document.getElementById("orb-ring");
const pulse = document.getElementById("orb-pulse");
const statusEl = document.getElementById("status");
const replyEl = document.getElementById("reply");
const promptEl = document.getElementById("prompt");

let lastReplyText = "";
let speakFallbackTimer = null;
let countdownInterval = null;

const STATES = {
  IDLE: { main: "#00ffff", dark: "#004d66", label: "SYSTEM READY • IDLE" },
  LISTENING: { main: "#22c55e", dark: "#14532d", label: "LISTENING FOR VOICE..." },
  THINKING: { main: "#f59e0b", dark: "#78350f", label: "THINKING • PROCESSING..." },
  SPEAKING: { main: "#a855f7", dark: "#3b0764", label: "✓ ACTIVE • RESPONDING" }
};

const QUICK_IDEAS = [
  "Short anime suspense hook: 3 lines in Telugu with a dramatic twist.",
  "Give me a 1-hour daily skill practice plan with clear steps.",
  "Create a clean 3D web scene concept using HTML and Three.js.",
  "Give 3 sharp tips to improve accuracy and speed in practice."
];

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

// కొత్త మోడ్ బటన్లు
function activateMode(modeName) {
  if (modeName === "NIGHT") {
    document.body.classList.toggle("night-mode");
    const isNight = document.body.classList.contains("night-mode");
    replyEl.innerText = isNight ? "🌙 Night Mode ON" : "☀️ Night Mode OFF";
    return;
  }

  if (modeName === "FOCUS") {
    promptEl.value = "Give me a crisp focus plan for the next 60 minutes with zero distractions.";
    replyEl.innerText = "🎯 FOCUS MODE READY — SEND REQUEST నొక్కండి లేదా ప్లాన్ చూడండి.";
  } else if (modeName === "CREATOR") {
    promptEl.value = "Give 3 viral short-form video hooks and a fast editing flow for mobile.";
    replyEl.innerText = "🎬 CREATOR MODE READY — షార్ట్స్ & స్క్రిప్ట్ ప్రాంప్ట్ సెట్ అయింది.";
  } else if (modeName === "GAMING") {
    promptEl.value = "Give 3 practical drills to sharpen reaction speed, movement, and aim.";
    replyEl.innerText = "🎮 GAMING MODE READY — ప్రాక్టీస్ డ్రిల్స్ ప్రాంప్ట్ సెట్ అయింది.";
  }
}

// ⏱️ కొత్త TIMER బటన్ (60 సెకన్ల కౌంట్‌డౌన్)
function startQuickTimer() {
  clearInterval(countdownInterval);
  let secondsLeft = 60;
  setJarvisVisualState("THINKING");
  replyEl.innerText = `⏱️ TIMER STARTED: ${secondsLeft}s remaining...`;

  countdownInterval = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft > 0) {
      replyEl.innerText = `⏱️ TIMER RUNNING: ${secondsLeft}s remaining...`;
    } else {
      clearInterval(countdownInterval);
      replyEl.innerText = "⏰ 60 seconds completed, Boss!";
      setJarvisVisualState("SPEAKING");
      speakText("Time is up, Boss.");
    }
  }, 1000);
}

// 💡 కొత్త IDEA బటన్
function generateQuickIdea() {
  const randomIdea = QUICK_IDEAS[Math.floor(Math.random() * QUICK_IDEAS.length)];
  promptEl.value = randomIdea;
  lastReplyText = randomIdea;
  replyEl.innerText = `💡 NEW IDEA LOADED:\n${randomIdea}`;
  setJarvisVisualState("SPEAKING");
  speakText("New idea loaded in prompt box, Boss.");
}

// 📋 కొత్త COPY బటన్
function copyLastReply() {
  const txt = lastReplyText || replyEl?.innerText || "";
  if (!txt) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => {
      replyEl.innerText = `${txt}\n\n[✓ Copied to clipboard]`;
    }).catch(() => {});
  }
}

// 🌐 కొత్త TRANSLATE బటన్
async function translateLastReply() {
  const sourceText = (lastReplyText || replyEl?.innerText || "").trim();
  if (!sourceText || sourceText === "Waiting for response...") return;
  promptEl.value = `Translate this clearly into simple natural Telugu (or English if already Telugu):\n${sourceText}`;
  await ask();
}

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

  const greetingReply = checkWakeGreeting(text);
  if (greetingReply) {
    lastReplyText = greetingReply;
    replyEl.innerText = greetingReply;
    speakText(greetingReply);
    return;
  }

  if (!OPTIONAL_API_KEY) {
    lastReplyText = `Command received: "${text}". Add an API key in script.js if you want live AI replies.`;
    replyEl.innerText = lastReplyText;
    setJarvisVisualState("SPEAKING");
    speakText("Command received, Boss.");
    return;
  }

  setJarvisVisualState("THINKING");
  replyEl.innerText = "PROCESSING...";

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(OPTIONAL_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }] })
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);

    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || "No text returned.";
    lastReplyText = answer;
    replyEl.innerText = answer;
    speakText(answer);
  } catch (err) {
    replyEl.innerText = `ERROR: ${err.message}`;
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
    ask(spoken);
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
    const cleanText = text.replace(/[*#`•⚡⏱️💡📋🌐]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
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

function clearOutput() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  clearTimeout(speakFallbackTimer);
  clearInterval(countdownInterval);
  lastReplyText = "";
  replyEl.innerText = "Cleared. Ready for new command.";
  setJarvisVisualState("IDLE");
}

if ("speechSynthesis" in window && window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

setJarvisVisualState("IDLE");
  

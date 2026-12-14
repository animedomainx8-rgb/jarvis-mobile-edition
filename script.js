const API_KEY = 

const orb = document.getElementById("jarvis-orb");
const ring = document.getElementById("orb-ring");
const statusEl = document.getElementById("status");
const replyEl = document.getElementById("reply");
const promptEl = document.getElementById("prompt");
const mediaPicker = document.getElementById("media-picker");

const visualStates = {
  IDLE: {
    color: "#00ffff",
    dark: "#004d66",
    label: "SYSTEM READY • IDLE"
  },
  LISTENING: {
    color: "#00ff00",
    dark: "#004d1a",
    label: "LISTENING..."
  },
  THINKING: {
    color: "#ffa500",
    dark: "#663c00",
    label: "THINKING • PROCESSING..."
  },
  SPEAKING: {
    color: "#a855f7",
    dark: "#3b0764",
    label: "✓ BRAIN ONLINE • RESPONDING"
  }
};

function setJarvisVisualState(state) {
  const key = String(state || "IDLE").toUpperCase();
  const cfg = visualStates[key] || visualStates.IDLE;

  if (orb) {
    orb.style.background = `radial-gradient(circle, #ffffff 0%, ${cfg.color} 45%, ${cfg.dark} 100%)`;
    orb.style.boxShadow = `0 0 30px ${cfg.color}, inset 0 0 18px #ffffff`;
  }
  if (ring) {
    ring.style.borderColor = cfg.color;
  }
  if (statusEl) {
    statusEl.innerText = cfg.label;
    statusEl.style.color = cfg.color;
    statusEl.style.borderColor = cfg.color;
  }
}

// PHOTOS / VIDEOS ఫైల్ పిక్కర్
function openMediaPicker(acceptType) {
  if (!mediaPicker) return;
  mediaPicker.removeAttribute("capture");
  mediaPicker.accept = acceptType;
  mediaPicker.click();
}

function handleMediaSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const sizeKB = (file.size / 1024).toFixed(1);
  const mediaType = file.type.startsWith("video/") ? "Video" : "Photo";

  promptEl.value = `Selected ${mediaType}: "${file.name}" (${sizeKB} KB). Give me a short helpful tip for working with this ${mediaType.toLowerCase()}.`;
  replyEl.innerText = `${mediaType} selected: ${file.name} (${sizeKB} KB). Ready to send to J.A.R.V.I.S.`;
  setJarvisVisualState("IDLE");
  event.target.value = "";
}

// కొత్త ఫీచర్: QUICK STATUS (ప్రస్తుత సమయం, తేదీ, బ్రౌజర్/నెట్‌వర్క్ సమాచారం)
function runQuickStatus() {
  setJarvisVisualState("THINKING");
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateStr = now.toLocaleDateString();
  const onlineState = navigator.onLine ? "ONLINE" : "OFFLINE";

  const summary =
    `⚡ J.A.R.V.I.S QUICK STATUS\n` +
    `• Date: ${dateStr}\n` +
    `• Time: ${timeStr}\n` +
    `• Network: ${onlineState}\n` +
    `• Orb Engine: ACTIVE`;

  replyEl.innerText = summary;
  setJarvisVisualState("SPEAKING");
  speakText(`System online. Current time is ${timeStr}.`);
}

async function ask() {
  const userText = promptEl.value.trim();
  if (!userText) return;

  if (!API_KEY || API_KEY === "PASTE_YOUR_GEMINI_API_KEY_HERE") {
    replyEl.innerText = "ERROR: script.js లో డబుల్ కొటేషన్స్ లోపల మీ API Key పేస్ట్ చేయండి!";
    statusEl.innerText = "API KEY MISSING";
    statusEl.style.color = "#ff4444";
    return;
  }

  setJarvisVisualState("THINKING");
  replyEl.innerText = "PROCESSING...";

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: userText }] }]
        })
      }
    );

    const data = await res.json();

    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      const answer = data.candidates[0].content.parts[0].text;
      replyEl.innerText = answer;
      setJarvisVisualState("SPEAKING");
      speakText(answer);
    } else {
      replyEl.innerText = "ERROR: " + JSON.stringify(data, null, 2);
      statusEl.innerText = "API ERROR";
      statusEl.style.color = "#ff4444";
    }
  } catch (e) {
    replyEl.innerText = "NETWORK ERROR: " + e.message;
    statusEl.innerText = "CONNECTION FAILED";
    statusEl.style.color = "#ff4444";
  }
}

function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    replyEl.innerText = "ఈ బ్రౌజర్‌లో Voice Recognition సపోర్ట్ లేదు. Chrome వాడండి.";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;

  recognition.onstart = () => {
    setJarvisVisualState("LISTENING");
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    promptEl.value = transcript;
    ask();
  };

  recognition.onerror = (event) => {
    replyEl.innerText = "VOICE ERROR: " + event.error;
    setJarvisVisualState("IDLE");
  };

  recognition.start();
}

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    setTimeout(() => setJarvisVisualState("IDLE"), 2500);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.slice(0, 300));
  utterance.onend = () => setJarvisVisualState("IDLE");
  utterance.onerror = () => setJarvisVisualState("IDLE");
  window.speechSynthesis.speak(utterance);
}

setJarvisVisualState("IDLE");

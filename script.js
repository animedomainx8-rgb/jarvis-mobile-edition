// GitHub లో API Key పెట్టకుండా Cloudflare Worker URL ఇక్కడ పెట్టండి (లేదా ఖాళీగా ఉంచండి)
const WORKER_PROXY_URL = ""; // ఉదాహరణ: "https://your-worker.workers.dev/ask"
const DIRECT_GEMINI_KEY = ""; // ప్రత్యామ్నాయం మాత్రమే (GitHub లో పెట్టకపోవడమే మంచిది)

const orb = document.getElementById("jarvis-orb");
const ring = document.getElementById("orb-ring");
const pulse = document.getElementById("orb-pulse");
const statusEl = document.getElementById("status");
const replyEl = document.getElementById("reply");
const promptEl = document.getElementById("prompt");
const mediaPicker = document.getElementById("media-picker");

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

function clearOutput() {
  replyEl.innerText = "Cleared. Ready for new command.";
  setJarvisVisualState("IDLE");
}

// PHOTOS / VIDEOS (గ్యాలరీ నుండి సెలెక్ట్ చేయడం — కెమెరా/సెల్ఫీ లేదు)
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

// కొత్త ఫీచర్: QUICK STATUS (తేదీ, సమయం, నెట్‌వర్క్, బ్రౌజర్ వివరాల రిపోర్ట్)
function runQuickStatus() {
  setJarvisVisualState("THINKING");
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const netStatus = navigator.onLine ? "ONLINE" : "OFFLINE";
  const platform = navigator.platform || "Mobile Web";

  const report =
    `⚡ J.A.R.V.I.S QUICK STATUS\n` +
    `• Date: ${dateStr}\n` +
    `• Time: ${timeStr}\n` +
    `• Network: ${netStatus}\n` +
    `• Platform: ${platform}`;

  replyEl.innerText = report;
  setJarvisVisualState("SPEAKING");
  speakText(`System online. Current time is ${timeStr}.`);
}

async function ask() {
  const text = promptEl.value.trim();
  if (!text) {
    replyEl.innerText = "దయచేసి ముందు ఏదైనా ప్రశ్న లేదా కమాండ్ రాయండి.";
    return;
  }

  setJarvisVisualState("THINKING");
  replyEl.innerText = "PROCESSING...";

  try {
    let answer = "";

    if (WORKER_PROXY_URL) {
      const res = await fetch(WORKER_PROXY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Worker HTTP ${res.status}`);
      }
      answer = data.reply || data.text || JSON.stringify(data);
    } else if (DIRECT_GEMINI_KEY) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(DIRECT_GEMINI_KEY)}`,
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
        throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
      }
      answer = data.candidates?.[0]?.content?.parts?.[0]?.text || "No text returned.";
    } else {
      throw new Error(
        "API Key ఎక్కడ పెట్టాలో సెట్ చేయలేదు! GitHub లో కాకుండా Cloudflare Worker లో GEMINI_API_KEY పెట్టి WORKER_PROXY_URL లింక్ ఇక్కడ చేర్చండి."
      );
    }

    replyEl.innerText = answer;
    setJarvisVisualState("SPEAKING");
    speakText(answer);
  } catch (err) {
    replyEl.innerText = `ERROR: ${err.message}`;
    if (statusEl) {
      statusEl.innerText = "ERROR • CHECK CONFIG";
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
  recognition.lang = "te-IN"; // తెలుగు/ఇంగ్లీష్ వాయిస్ కోసం; ఇంగ్లీష్ మాత్రమే కావాలంటే "en-IN" మార్చొచ్చు
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    setJarvisVisualState("LISTENING");
    replyEl.innerText = "🎙️ వింటున్నాను... మాట్లాడండి.";
  };

  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    promptEl.value = spoken;
    ask();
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

function speakText(text) {
  if (!("speechSynthesis" in window) || !text) {
    setTimeout(() => setJarvisVisualState("IDLE"), 2200);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#`]/g, "").slice(0, 320);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => setJarvisVisualState("IDLE");
    utterance.onerror = () => setJarvisVisualState("IDLE");
    window.speechSynthesis.speak(utterance);
  } catch {
    setTimeout(() => setJarvisVisualState("IDLE"), 2200);
  }
}

setJarvisVisualState("IDLE");

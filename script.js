const MODEL = "gemini-3.5-flash-lite";
const KEY_STORAGE = "jarvis_personal_ai_key";
const DAILY_LOCK_KEY = "jarvis_once_a_day_ts";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const topOrb = document.getElementById("topOrb");
const qInput = document.getElementById("qInput");
const replyBox = document.getElementById("replyBox");
const shotInput = document.getElementById("shotInput");
const scanStage = document.getElementById("scanStage");
const scanPreview = document.getElementById("scanPreview");
const overlayWords = document.getElementById("overlayWords");
const scanStatusText = document.getElementById("scanStatusText");
const scanProgressFill = document.getElementById("scanProgressFill");
const keyInput = document.getElementById("keyInput");

let latestReply = "";

// ===== WAKE WORD ENGINE =====
let wakeWordEnabled = false;
const WAKE_WORD = "hey jarvis";
let wakeRecognition = null;

function setOrbLoading(isLoading) {
  if (!topOrb) return;
  topOrb.classList.toggle("loading", Boolean(isLoading));
}

function toggleDrawer(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle("open");
  if (id === "keyDrawer" && el.classList.contains("open")) {
    keyInput.value = localStorage.getItem(KEY_STORAGE) || "";
    keyInput.focus();
  }
}

function saveKey() {
  const k = keyInput.value.trim();
  if (!k) return;
  localStorage.setItem(KEY_STORAGE, k);
  document.getElementById("keyDrawer").classList.remove("open");
  replyBox.innerText = "✓ API key saved in this browser.";
}

function insertSym(sym) {
  const start = qInput.selectionStart ?? qInput.value.length;
  const end = qInput.selectionEnd ?? qInput.value.length;
  qInput.value = qInput.value.slice(0, start) + sym + qInput.value.slice(end);
  qInput.focus();
}

function applyQuickCmd(val) {
  const q = (val || "").toLowerCase().trim();
  if (q === "html") qInput.value = "Write a clean responsive HTML5 page template.";
  else if (q === "js") qInput.value = "Give a clean JavaScript fetch async/await example.";
  else if (q === "debug") qInput.value = "Find and fix bugs in this code:\n";
}

function runOnceADayCheck() {
  const now = Date.now();
  const last = Number(localStorage.getItem(DAILY_LOCK_KEY) || 0);
  if (now - last < ONE_DAY_MS) {
    const hrsLeft = Math.ceil((ONE_DAY_MS - (now - last)) / (60 * 60 * 1000));
    const msg = `Daily message already sent today. Next in ~${hrsLeft}h.`;
    replyBox.innerText = msg;
    speak(msg);
    return;
  }
  localStorage.setItem(DAILY_LOCK_KEY, String(now));
  const dailyMsg = "Daily check-in unlocked once for today, Boss.";
  latestReply = dailyMsg;
  replyBox.innerText = dailyMsg;
  speak(dailyMsg);
}

function openScreenScan() {
  shotInput.value = "";
  shotInput.click();
}

async function handleScreenshotScan(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    scanStage.classList.add("active");
    scanPreview.src = e.target.result;
    overlayWords.innerText = "Scanning letters on screenshot...";
    scanStatusText.innerText = "Loading text... 5%";
    scanProgressFill.style.width = "5%";
    setOrbLoading(true);

    try {
      if (typeof Tesseract === "undefined") {
        throw new Error("OCR library not loaded.");
      }

      const result = await Tesseract.recognize(e.target.result, "eng+tel", {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            const pct = Math.min(99, Math.round(m.progress * 100));
            scanProgressFill.style.width = pct + "%";
            scanStatusText.innerText = `Loading text & reading... ${pct}%`;
            overlayWords.innerText = `Extracting words... ${pct}%`;
          }
        }
      });

      const extracted = (result.data && result.data.text ? result.data.text : "").trim();
      scanProgressFill.style.width = "100%";
      scanStatusText.innerText = "Completed • Speaking text...";

      if (!extracted) {
        overlayWords.innerText = "No clear text found on image.";
        replyBox.innerText = "No text detected on that screenshot.";
        speak("No text found on image.");
      } else {
        overlayWords.innerText = extracted;
        latestReply = extracted;
        replyBox.innerText = extracted;
        speak(extracted);
      }
    } catch (err) {
      overlayWords.innerText = "Scan error: " + err.message;
      replyBox.innerText = "Error reading screenshot: " + err.message;
    } finally {
      setOrbLoading(false);
    }
  };
  reader.readAsDataURL(file);
}

function toggleWakeWord() {
  wakeWordEnabled = !wakeWordEnabled;
  const btn = document.getElementById("wake-btn");
  const status = document.getElementById("wake-status");

  if (wakeWordEnabled) {
    if (btn) btn.classList.add("active", "listening");
    if (status) {
      status.innerText = "LISTENING FOR 'HEY JARVIS'...";
      status.style.color = "#00ff00";
    }
    startContinuousListening();
  } else {
    if (btn) btn.classList.remove("active", "listening");
    if (status) {
      status.innerText = "WAKE: OFF";
      status.style.color = "#888";
    }
    stopContinuousListening();
  }
}

function startContinuousListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    replyBox.innerText = "Voice recognition is not supported in this browser.";
    return;
  }

  stopContinuousListening();

  wakeRecognition = new SpeechRecognition();
  wakeRecognition.lang = "en-IN";
  wakeRecognition.continuous = true;
  wakeRecognition.interimResults = true;

  wakeRecognition.onresult = (event) => {
    const lastIdx = event.results.length - 1;
    const transcript = (event.results[lastIdx][0]?.transcript || "").toLowerCase().trim();
    console.log("Heard:", transcript);

    if (transcript.includes(WAKE_WORD) || transcript.includes("hello jarvis")) {
      latestReply = "Yes Boss?";
      replyBox.innerText = "Yes Boss?";
      speak("Yes Boss?");

      wakeWordEnabled = false;
      stopContinuousListening();
      setTimeout(() => {
        if (!wakeWordEnabled) {
          toggleWakeWord();
        }
      }, 2500);
    }
  };

  wakeRecognition.onerror = (err) => {
    console.warn("Wake recognition error:", err.error);
  };

  wakeRecognition.onend = () => {
    if (wakeWordEnabled) {
      try {
        wakeRecognition.start();
      } catch {}
    }
  };

  try {
    wakeRecognition.start();
  } catch (e) {
    console.warn("Failed to start wake recognition:", e.message);
  }
}

function stopContinuousListening() {
  if (wakeRecognition) {
    try {
      wakeRecognition.onend = null;
      wakeRecognition.stop();
    } catch {}
    wakeRecognition = null;
  }
}

function checkGreeting(text) {
  const clean = (text || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  if (clean === "hello jarvis" || clean === "hi jarvis" || clean === "హలో జార్విస్") {
    return "Hello Boss";
  }
  return null;
}

async function sendText(preset) {
  const text = (typeof preset === "string" ? preset : qInput.value).trim();
  if (!text) return;
  qInput.value = text;

  const greet = checkGreeting(text);
  if (greet) {
    latestReply = greet;
    replyBox.innerText = greet;
    speak(greet);
    return;
  }

  const apiKey = (localStorage.getItem(KEY_STORAGE) || "").trim();
  if (!apiKey) {
    replyBox.innerText = "Tap '🔑 API Key' below to save your Gemini key first.";
    document.getElementById("keyDrawer").classList.add("open");
    return;
  }

  setOrbLoading(true);
  replyBox.innerText = "Thinking...";
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }] })
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "Request failed");
    const ans = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
    latestReply = ans;
    replyBox.innerText = ans;
    speak(ans);
  } catch (e) {
    replyBox.innerText = "Error: " + e.message;
  } finally {
    setOrbLoading(false);
  }
}

function voiceAsk() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    replyBox.innerText = "Voice recognition is not supported in this browser.";
    return;
  }
  const rec = new SR();
  rec.lang = "en-IN";
  rec.onstart = () => {
    setOrbLoading(true);
    replyBox.innerText = "Listening...";
  };
  rec.onresult = (ev) => {
    const spoken = ev.results[0][0].transcript;
    sendText(spoken);
  };
  rec.onerror = (ev) => {
    setOrbLoading(false);
    replyBox.innerText = "Mic error: " + ev.error;
  };
  rec.onend = () => setOrbLoading(false);
  rec.start();
}

function speak(txt) {
  if (!("speechSynthesis" in window) || !txt) return;
  try {
    window.speechSynthesis.cancel();
    const clean = txt.replace(/[*#`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 320);
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    const hasTe = /[\u0C00-\u0C7F]/.test(clean);
    u.lang = hasTe ? "te-IN" : "en-US";
    setOrbLoading(true);
    u.onend = () => setOrbLoading(false);
    u.onerror = () => setOrbLoading(false);
    window.speechSynthesis.speak(u);
  } catch {
    setOrbLoading(false);
  }
}

function speakReply() {
  const txt = latestReply || replyBox.innerText;
  if (txt) speak(txt);
    }

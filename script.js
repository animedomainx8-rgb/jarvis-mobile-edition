const MODEL_NAME = "gemini-3.5-flash-lite";
const STORAGE_KEYS = {
  apiKey: "jarvis_gemini_api_key",
  notes: "jarvis_code_pad_notes",
  dailyLock: "jarvis_daily_lock_date"
};

const el = {
  statusText: document.getElementById("statusText"),
  autopilotBtn: document.getElementById("autopilotBtn"),
  autopilotPanel: document.getElementById("autopilotPanel"),
  closeAutopilotBtn: document.getElementById("closeAutopilotBtn"),
  autopilotTip: document.getElementById("autopilotTip"),
  wakeBtn: document.getElementById("wakeBtn"),
  morningBriefBtn: document.getElementById("morningBriefBtn"),
  ocrCardBtn: document.getElementById("ocrCardBtn"),
  scanTextBtn: document.getElementById("scanTextBtn"),
  ocrFileInput: document.getElementById("ocrFileInput"),
  ytHelpBtn: document.getElementById("ytHelpBtn"),
  codePadBtn: document.getElementById("codePadBtn"),
  codePadPanel: document.getElementById("codePadPanel"),
  closeCodeBtn: document.getElementById("closeCodeBtn"),
  codePadArea: document.getElementById("codePadArea"),
  saveCodeBtn: document.getElementById("saveCodeBtn"),
  dailyLockBtn: document.getElementById("dailyLockBtn"),
  promptInput: document.getElementById("promptInput"),
  micBtn: document.getElementById("micBtn"),
  askBtn: document.getElementById("askBtn"),
  outputText: document.getElementById("outputText"),
  replyEngineTag: document.getElementById("replyEngineTag"),
  speakBtn: document.getElementById("speakBtn"),
  apiKeyBtn: document.getElementById("apiKeyBtn"),
  gameCanvas: document.getElementById("gameCanvas"),
  gameScore: document.getElementById("gameScore"),
  killCount: document.getElementById("killCount"),
  autoKillBtn: document.getElementById("autoKillBtn"),
  startGameBtn: document.getElementById("startGameBtn"),
  leftBtn: document.getElementById("leftBtn"),
  rightBtn: document.getElementById("rightBtn")
};

let selectedBrain = "gemini";
let wakeLock = null;
let wakeEnabled = false;
let autopilotEnabled = false;
let autoKillEnabled = true;
let recognition = null;

// --- AI Brain Switcher (Gemini / ChatGPT / Claude) ---
document.querySelectorAll(".brain-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".brain-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedBrain = btn.dataset.brain;
    const labelMap = {
      gemini: "రెస్పాన్స్ (తెలుగు • Gemini)",
      chatgpt: "రెస్పాన్స్ (తెలుగు • ChatGPT)",
      claude: "రెస్పాన్స్ (తెలుగు • Claude)"
    };
    el.replyEngineTag.textContent = labelMap[selectedBrain];
    setReply(`ఇప్పుడు ${selectedBrain.toUpperCase()} మోడ్ ఎంచుకున్నాను బాస్. పూర్తిగా తెలుగులో సహాయం చేస్తాను.`, true);
  });
});

// --- Always Speak & Reply in Telugu ---
function speakTelugu(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*#`]/g, "").slice(0, 600);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "te-IN";
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
}

function setReply(text, shouldSpeak = true) {
  el.outputText.textContent = text;
  if (shouldSpeak) speakTelugu(text);
}

// --- Screen Wake Lock ---
async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (e) {}
}

async function releaseWakeLock() {
  try {
    if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch (e) {}
}

el.wakeBtn.addEventListener("click", async () => {
  wakeEnabled = !wakeEnabled;
  el.wakeBtn.textContent = wakeEnabled ? "WAKE: ON" : "WAKE: OFF";
  el.wakeBtn.classList.toggle("active", wakeEnabled);
  if (wakeEnabled) {
    await requestWakeLock();
    startSpeechListener();
    setReply("వేక్ మోడ్ ఆన్ అయింది బాస్. స్క్రీన్ ఆన్ లో ఉన్నంతసేపు నేను మీతోనే ఉండి వింటాను.", true);
  } else {
    await releaseWakeLock();
    setReply("వేక్ మోడ్ ఆఫ్ అయింది.", true);
  }
});

document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible" && wakeEnabled && !wakeLock) {
    await requestWakeLock();
  }
});

// --- Autopilot Mode + Auto-Kill Enemy Mini Game ---
const editingTips = [
  "ఆటో పైలట్: వీడియో మొదటి 2 సెకన్లలోనే షాకింగ్ లేదా ఆసక్తికరమైన లైన్ పెట్టండి.",
  "ఆటో పైలట్: ప్రతి 3-4 సెకన్లకు కెమెరా యాంగిల్ లేదా కట్ మార్చండి, బోర్ కొట్టకుండా ఉంటుంది.",
  "ఆటో పైలట్: ఫ్రీ ఫైర్ / 3D హై-గ్రాఫిక్స్ క్లిప్స్‌కి తెలుగు సబ్‌టైటిల్స్ + సౌండ్ కట్స్ వాడండి."
];

const ctx = el.gameCanvas.getContext("2d");
let gameLoop = null;
let score = 0;
let kills = 0;
let playerX = 135;
let enemy = { x: 150, y: 20, r: 10, speed: 2.2 };
let bullet = null;

function drawGame() {
  ctx.clearRect(0, 0, el.gameCanvas.width, el.gameCanvas.height);

  // Player / Shooter
  ctx.fillStyle = "#00f0ff";
  ctx.fillRect(playerX, el.gameCanvas.height - 18, 52, 10);

  // Enemy target
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
  ctx.fillStyle = "#ef4444";
  ctx.fill();

  // Bullet
  if (bullet) {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(bullet.x - 2, bullet.y - 8, 4, 10);
  }
}

function stepGame() {
  // Move enemy down
  enemy.y += enemy.speed;

  // Auto-align & auto-shoot when Auto-Kill is ON
  if (autoKillEnabled) {
    const targetCenter = enemy.x - 26;
    if (playerX < targetCenter) playerX = Math.min(el.gameCanvas.width - 52, playerX + 4);
    if (playerX > targetCenter) playerX = Math.max(0, playerX - 4);
    if (!bullet) {
      bullet = { x: playerX + 26, y: el.gameCanvas.height - 20 };
    }
  }

  // Move bullet up
  if (bullet) {
    bullet.y -= 8;
    const dx = bullet.x - enemy.x;
    const dy = bullet.y - enemy.y;
    if (Math.hypot(dx, dy) <= enemy.r + 7) {
      kills += 1;
      score += 10;
      el.killCount.textContent = String(kills);
      el.gameScore.textContent = String(score);
      bullet = null;
      enemy.y = 18;
      enemy.x = 24 + Math.random() * (el.gameCanvas.width - 48);
      enemy.speed = Math.min(5.2, 2.2 + kills * 0.08);
    } else if (bullet.y < 0) {
      bullet = null;
    }
  }

  // Enemy reached bottom -> reset & small score
  if (enemy.y > el.gameCanvas.height - 14) {
    score += 1;
    el.gameScore.textContent = String(score);
    enemy.y = 18;
    enemy.x = 24 + Math.random() * (el.gameCanvas.width - 48);
  }

  drawGame();
}

function startMiniGame() {
  stopMiniGame();
  score = 0;
  kills = 0;
  bullet = null;
  el.gameScore.textContent = "0";
  el.killCount.textContent = "0";
  enemy = { x: 150, y: 20, r: 10, speed: 2.2 };
  gameLoop = setInterval(stepGame, 30);
  drawGame();
}

function stopMiniGame() {
  if (gameLoop) {
    clearInterval(gameLoop);
    gameLoop = null;
  }
}

el.autoKillBtn.addEventListener("click", () => {
  autoKillEnabled = !autoKillEnabled;
  el.autoKillBtn.textContent = autoKillEnabled ? "ఆటో కిల్: ఆన్" : "ఆటో కిల్: ఆఫ్";
  el.autoKillBtn.classList.toggle("active", autoKillEnabled);
});

el.startGameBtn.addEventListener("click", startMiniGame);
el.leftBtn.addEventListener("click", () => {
  playerX = Math.max(0, playerX - 24);
  drawGame();
});
el.rightBtn.addEventListener("click", () => {
  playerX = Math.min(el.gameCanvas.width - 52, playerX + 24);
  drawGame();
});

function openAutopilotWithGame() {
  autopilotEnabled = true;
  el.autopilotBtn.textContent = "ఆటో పైలట్: ఆన్";
  el.autopilotBtn.classList.add("active");
  el.autopilotPanel.classList.remove("hidden");
  const tip = editingTips[Math.floor(Math.random() * editingTips.length)];
  el.autopilotTip.textContent = tip;
  startMiniGame();
}

el.autopilotBtn.addEventListener("click", () => {
  if (!autopilotEnabled) {
    openAutopilotWithGame();
    setReply("ఆటో పైలట్ ఆన్ చేశాను బాస్. ఎనిమీస్‌ని ఆటోగా కిల్ చేస్తూ ఎడిటింగ్ సపోర్ట్ ఇస్తున్నాను.", true);
  } else {
    autopilotEnabled = false;
    el.autopilotBtn.textContent = "ఆటో పైలట్: ఆఫ్";
    el.autopilotBtn.classList.remove("active");
    el.autopilotPanel.classList.add("hidden");
    stopMiniGame();
    setReply("ఆటో పైలట్ ఆఫ్ చేశాను.", true);
  }
});

el.closeAutopilotBtn.addEventListener("click", () => {
  autopilotEnabled = false;
  el.autopilotBtn.textContent = "ఆటో పైలట్: ఆఫ్";
  el.autopilotBtn.classList.remove("active");
  el.autopilotPanel.classList.add("hidden");
  stopMiniGame();
});

// --- Video Blueprint + Multi-Brain (Gemini / ChatGPT / Claude) ---
function buildVideoBlueprint(topic) {
  return [
    `🎬 వీడియో ప్లాన్ (${topic}) — పూర్తిగా తెలుగులో:`,
    `1. హుక్ (0-3 సెకన్లు): "${topic} — ఈ క్లిప్ మిస్ అవ్వకండి!"`,
    `2. సీన్ 1 (3-12 సెకన్లు): హై-గ్రాఫిక్స్ 3D / గేమ్‌ప్లే యాక్షన్ విజువల్ చూపించండి.`,
    `3. సీన్ 2 (12-25 సెకన్లు): ఫాస్ట్ కట్స్, సౌండ్ ఎఫెక్ట్స్, పెద్ద తెలుగు సబ్‌టైటిల్స్ పెట్టండి.`,
    `4. ఎండింగ్: "మరిన్ని అప్‌డేట్స్ కోసం లైక్ & సబ్‌స్క్రైబ్ చేయండి!"`,
    `• AI వీడియో ప్రాంప్ట్: High-detail cinematic 3D action scene of ${topic}, dramatic neon lighting, 4k, smooth camera.`
  ].join("\n");
}

function launchExternalBrain(brainName, promptText) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(promptText).catch(() => {});
  }
  const targetUrl = brainName === "chatgpt" ? "https://chatgpt.com/" : "https://claude.ai/";
  window.open(targetUrl, "_blank", "noopener");
}

async function askAssistant(userPrompt) {
  const lower = userPrompt.toLowerCase();

  // Offline / game / autopilot trigger
  if (
    userPrompt.includes("ఆఫ్లైన్") ||
    userPrompt.includes("ఆఫ్‌లైన్") ||
    userPrompt.includes("కిల్") ||
    userPrompt.includes("ఆటో పైలట్") ||
    lower.includes("offline") ||
    lower.includes("kill") ||
    lower.includes("autopilot")
  ) {
    openAutopilotWithGame();
    setReply(
      "ఆఫ్‌లైన్ ఆటో పైలట్ గేమ్ ఆన్ చేశాను బాస్! ఇందులో ఎనిమీస్‌ని ఆటోగా షూట్ చేస్తూ కిల్ చేస్తూ ఉంటుంది, మీరు కూడా కంట్రోల్ చేయొచ్చు.",
      true
    );
    return;
  }

  // Video creation trigger
  if (userPrompt.includes("వీడియో") || lower.includes("video")) {
    setReply(buildVideoBlueprint(userPrompt), true);
    return;
  }

  // YouTube help trigger
  if (userPrompt.includes("యూట్యూబ్") || lower.includes("youtube")) {
    const ytMsg = [
      "📺 YouTube హెల్ప్ (తెలుగులో):",
      "• టైటిల్: ఆసక్తికరమైన ప్రశ్న లేదా ఫలితంతో మొదలుపెట్టండి.",
      "• ఎడిటింగ్: మొదటి 2 సెకన్లలోనే కంటెంట్ మొదలుపెట్టి ఫాస్ట్ కట్స్ వాడండి.",
      "• హ్యాష్‌ట్యాగ్స్: మీ టాపిక్‌కు తగ్గ తెలుగు మరియు గేమింగ్/ఎడిటింగ్ ట్యాగ్స్ వాడండి."
    ].join("\n");
    setReply(ytMsg, true);
    return;
  }

  // If user selected ChatGPT or Claude, open it with prompt copied + give Telugu response
  if (selectedBrain === "chatgpt" || selectedBrain === "claude") {
    launchExternalBrain(selectedBrain, userPrompt);
    setReply(
      `${selectedBrain.toUpperCase()} కోసం మీ ప్రశ్నను కాపీ చేసి కొత్త ట్యాబ్ ఓపెన్ చేశాను బాస్. అక్కడ పేస్ట్ చేస్తే మంచి సమాధానం వస్తుంది; నేను కూడా ఇక్కడే తెలుగులో మీతోనే ఉన్నాను.`,
      true
    );
    return;
  }

  // Default: Gemini API in Telugu
  const apiKey = localStorage.getItem(STORAGE_KEYS.apiKey);
  if (!apiKey) {
    setReply(
      "బాస్, Gemini API Key ఇంకా సెట్ చేయలేదు. '🔑 API Key' నొక్కి కీ సేవ్ చేయండి లేదా పైన ChatGPT / Claude బటన్ నొక్కి వాటిని వాడండి.",
      true
    );
    return;
  }

  el.statusText.textContent = "తెలుగులో సమాధానం సిద్ధం చేస్తున్నాను...";
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `ఎల్లప్పుడూ తెలుగులో మాత్రమే స్పష్టంగా, బాగా అర్థమయ్యేలా సమాధానం ఇవ్వండి: ${userPrompt}`
              }
            ]
          }
        ]
      })
    });
    const data = await res.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "క్షమించండి బాస్, రెస్పాన్స్ రాలేదు. మళ్ళీ ప్రయత్నించండి.";
    el.statusText.textContent = "సిద్ధంగా ఉంది • జెమిని + చాట్‌జిపిటి + క్లాడ్";
    setReply(reply, true);
  } catch (err) {
    el.statusText.textContent = "సిద్ధంగా ఉంది • జెమిని + చాట్‌జిపిటి + క్లాడ్";
    setReply("నెట్‌వర్క్ లేదా API లో సమస్య వచ్చింది బాస్.", true);
  }
}

el.askBtn.addEventListener("click", () => {
  const q = el.promptInput.value.trim();
  if (!q) return;
  el.promptInput.value = "";
  askAssistant(q);
});

el.promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") el.askBtn.click();
});

// --- Speech Recognition (Telugu + "హలో జార్విస్") ---
function startSpeechListener() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  if (recognition) {
    try { recognition.stop(); } catch (e) {}
  }
  recognition = new SR();
  recognition.lang = "te-IN";
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.trim();
    const cleaned = transcript.replace(/హలో జార్విస్|హే జార్విస్|jarvis/gi, "").trim();
    const finalQuery = cleaned || "నమస్కారం జార్విస్, నేను ఏం చేయాలి?";
    el.promptInput.value = finalQuery;
    askAssistant(finalQuery);
  };

  recognition.onend = () => {
    if (wakeEnabled) {
      setTimeout(() => {
        try { recognition.start(); } catch (e) {}
      }, 400);
    }
  };

  try { recognition.start(); } catch (e) {}
}

el.micBtn.addEventListener("click", () => {
  startSpeechListener();
  setReply("వింటున్నాను బాస్... తెలుగులో చెప్పండి.", true);
});

// --- OCR Image Reader ---
function triggerOcr() {
  el.ocrFileInput.click();
}
el.ocrCardBtn.addEventListener("click", triggerOcr);
el.scanTextBtn.addEventListener("click", triggerOcr);

el.ocrFileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  setReply("ఫోటోలోని అక్షరాలు స్కాన్ చేస్తున్నాను...", false);
  try {
    const result = await Tesseract.recognize(file, "eng+tel");
    const extracted = result.data.text.trim();
    if (!extracted) {
      setReply("ఈ ఫోటోలో స్పష్టమైన అక్షరాలు కనిపించలేదు బాస్.", true);
      return;
    }
    setReply(`స్కాన్ చేసిన టెక్స్ట్:\n${extracted}`, true);
  } catch (err) {
    setReply("ఇమేజ్ స్కాన్ చేయడంలో సమస్య వచ్చింది.", true);
  }
});

// --- Quick Buttons ---
el.morningBriefBtn.addEventListener("click", () => {
  setReply(
    "☀️ మార్నింగ్ బ్రీఫింగ్: నేను మీతోనే ఉన్నాను బాస్! ఈరోజు ఒక మంచి వీడియో ప్లాన్, YouTube ఐడియా లేదా 3D గేమ్ టూల్ ట్రై చేద్దాం.",
    true
  );
});

el.ytHelpBtn.addEventListener("click", () => {
  askAssistant("యూట్యూబ్ వీడియోలు & షార్ట్స్ కోసం బెస్ట్ ఐడియాలు చెప్పు");
});

el.codePadBtn.addEventListener("click", () => {
  el.codePadArea.value = localStorage.getItem(STORAGE_KEYS.notes) || "";
  el.codePadPanel.classList.toggle("hidden");
});
el.closeCodeBtn.addEventListener("click", () => el.codePadPanel.classList.add("hidden"));
el.saveCodeBtn.addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEYS.notes, el.codePadArea.value);
  setReply("కోడ్ ప్యాడ్ నోట్స్ సేవ్ అయ్యాయి బాస్.", true);
});

el.dailyLockBtn.addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  const locked = localStorage.getItem(STORAGE_KEYS.dailyLock) === today;
  if (locked) {
    localStorage.removeItem(STORAGE_KEYS.dailyLock);
    setReply("ఈరోజు డైలీ లాక్ అన్‌లాక్ అయింది.", true);
  } else {
    localStorage.setItem(STORAGE_KEYS.dailyLock, today);
    setReply("ఈరోజు డైలీ లాక్ ఆన్ అయింది బాస్.", true);
  }
});

el.speakBtn.addEventListener("click", () => {
  speakTelugu(el.outputText.textContent);
});

el.apiKeyBtn.addEventListener("click", () => {
  const current = localStorage.getItem(STORAGE_KEYS.apiKey) || "";
  const nextKey = prompt("మీ Gemini API Key ఎంటర్ చేయండి:", current);
  if (nextKey !== null) {
    localStorage.setItem(STORAGE_KEYS.apiKey, nextKey.trim());
    setReply("Gemini API Key సేవ్ అయింది బాస్.", true);
  }
});

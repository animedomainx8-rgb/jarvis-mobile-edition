const MODEL_NAME = "gemini-3.5-flash-lite";
const STORAGE_KEYS = {
  apiKey: "jarvis_gemini_api_key"
};

const el = {
  statusText: document.getElementById("statusText"),
  videoModeBtn: document.getElementById("videoModeBtn"),
  videoModePanel: document.getElementById("videoModePanel"),
  closeVideoBtn: document.getElementById("closeVideoBtn"),
  videoCanvas: document.getElementById("videoCanvas"),
  replayVideoBtn: document.getElementById("replayVideoBtn"),
  videoCaptionStatus: document.getElementById("videoCaptionStatus"),
  autopilotBtn: document.getElementById("autopilotBtn"),
  autopilotPanel: document.getElementById("autopilotPanel"),
  closeAutopilotBtn: document.getElementById("closeAutopilotBtn"),
  wakeBtn: document.getElementById("wakeBtn"),
  promptInput: document.getElementById("promptInput"),
  micBtn: document.getElementById("micBtn"),
  askBtn: document.getElementById("askBtn"),
  outputText: document.getElementById("outputText"),
  speakBtn: document.getElementById("speakBtn"),
  apiKeyBtn: document.getElementById("apiKeyBtn"),
  gameCanvas: document.getElementById("gameCanvas"),
  gameScore: document.getElementById("gameScore"),
  killCount: document.getElementById("killCount"),
  startGameBtn: document.getElementById("startGameBtn"),
  leftBtn: document.getElementById("leftBtn"),
  rightBtn: document.getElementById("rightBtn"),
  customGameTitle: document.getElementById("customGameTitle"),
  customScore: document.getElementById("customScore"),
  customGameCanvas: document.getElementById("customGameCanvas"),
  cgLeftBtn: document.getElementById("cgLeftBtn"),
  cgRightBtn: document.getElementById("cgRightBtn"),
  newGameBtn: document.getElementById("newGameBtn")
};

let wakeEnabled = false;
let autopilotEnabled = false;
let videoModeEnabled = false;
let recognition = null;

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

// --- Wake Mode inside JARVIS ---
function stopSpeechListener() {
  if (recognition) {
    try { recognition.stop(); } catch (e) {}
    recognition = null;
  }
}

function startSpeechListener() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || document.visibilityState !== "visible") return;
  stopSpeechListener();
  recognition = new SR();
  recognition.lang = "te-IN";
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.trim();
    el.promptInput.value = transcript;
    handlePrompt(transcript);
  };

  recognition.onend = () => {
    if (wakeEnabled && document.visibilityState === "visible") {
      setTimeout(() => {
        try { recognition.start(); } catch (e) {}
      }, 400);
    }
  };

  try { recognition.start(); } catch (e) {}
}

el.wakeBtn.addEventListener("click", () => {
  wakeEnabled = !wakeEnabled;
  el.wakeBtn.textContent = wakeEnabled ? "WAKE: ON" : "WAKE: OFF";
  el.wakeBtn.classList.toggle("active", wakeEnabled);
  if (wakeEnabled) {
    startSpeechListener();
    setReply("వేక్ మోడ్ ఆన్ అయింది బాస్.", true);
  } else {
    stopSpeechListener();
    setReply("వేక్ మోడ్ ఆఫ్ అయింది.", true);
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") stopSpeechListener();
  else if (wakeEnabled) startSpeechListener();
});

// --- In-App Live Video Mode (Animated Scenes + Telugu Voice) ---
const vctx = el.videoCanvas.getContext("2d");
let videoAnimId = null;
let videoStartTime = 0;
let activeVideoTopic = "జార్విస్ లైవ్ వీడియో";
let activeVideoDurationMs = 15000;

function parseDurationMs(text) {
  const minMatch = text.match(/(\d+)\s*(నిమిష|నిమిషాలు|min|minute|minutes)/i);
  if (minMatch) return Math.max(8, parseInt(minMatch[1], 10) * 60) * 1000;

  const secMatch = text.match(/(\d+)\s*(సెకన్|సెకన్లు|sec|second|seconds)/i);
  if (secMatch) return Math.max(5, parseInt(secMatch[1], 10)) * 1000;

  return 15000;
}

function renderVideoFrame(now) {
  if (!videoModeEnabled) return;
  const elapsed = now - videoStartTime;
  const progress = Math.min(1, elapsed / activeVideoDurationMs);
  const w = el.videoCanvas.width;
  const h = el.videoCanvas.height;

  // Dynamic animated background
  const hue = Math.floor((elapsed * 0.04) % 360);
  vctx.fillStyle = "#060913";
  vctx.fillRect(0, 0, w, h);

  // Moving neon rings / bars
  vctx.strokeStyle = `hsl(${hue}, 90%, 55%)`;
  vctx.lineWidth = 3;
  const radius = 20 + ((elapsed * 0.05) % 65);
  vctx.beginPath();
  vctx.arc(w / 2, h / 2 - 8, radius, 0, Math.PI * 2);
  vctx.stroke();

  // Title & Caption
  vctx.fillStyle = "#eef4ff";
  vctx.font = "bold 14px sans-serif";
  vctx.textAlign = "center";
  vctx.fillText(activeVideoTopic.slice(0, 36), w / 2, 30);

  const secNow = Math.floor(elapsed / 1000);
  const secTotal = Math.max(1, Math.floor(activeVideoDurationMs / 1000));
  vctx.fillStyle = "#00f0ff";
  vctx.font = "12px sans-serif";
  vctx.fillText(`సీన్ ప్లే అవుతోంది • ${secNow}s / ${secTotal}s`, w / 2, h - 24);

  // Progress bar
  vctx.fillStyle = "#1e293b";
  vctx.fillRect(16, h - 12, w - 32, 6);
  vctx.fillStyle = "#00f0ff";
  vctx.fillRect(16, h - 12, (w - 32) * progress, 6);

  if (elapsed < activeVideoDurationMs) {
    videoAnimId = requestAnimationFrame(renderVideoFrame);
  } else {
    el.videoCaptionStatus.textContent = "వీడియో పూర్తయింది";
  }
}

function startVideoMode(topicText) {
  activeVideoTopic = topicText || "జార్విస్ వీడియో మోడ్";
  activeVideoDurationMs = parseDurationMs(topicText || "");
  videoModeEnabled = true;
  el.videoModeBtn.textContent = "వీడియో మోడ్: ఆన్";
  el.videoModeBtn.classList.add("active");
  el.videoModePanel.classList.remove("hidden");
  el.videoCaptionStatus.textContent = "ప్లే అవుతోంది...";
  videoStartTime = performance.now();
  if (videoAnimId) cancelAnimationFrame(videoAnimId);
  videoAnimId = requestAnimationFrame(renderVideoFrame);
  setReply(`వీడియో మోడ్ స్టార్ట్ చేశాను బాస్: ${activeVideoTopic}`, true);
}

function stopVideoMode() {
  videoModeEnabled = false;
  el.videoModeBtn.textContent = "వీడియో మోడ్: ఆఫ్";
  el.videoModeBtn.classList.remove("active");
  el.videoModePanel.classList.add("hidden");
  if (videoAnimId) {
    cancelAnimationFrame(videoAnimId);
    videoAnimId = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

el.videoModeBtn.addEventListener("click", () => {
  if (!videoModeEnabled) startVideoMode("జార్విస్ లైవ్ వీడియో");
  else stopVideoMode();
});
el.closeVideoBtn.addEventListener("click", stopVideoMode);
el.replayVideoBtn.addEventListener("click", () => startVideoMode(activeVideoTopic));

// --- Custom Created Game inside JARVIS ---
const cctx = el.customGameCanvas.getContext("2d");
let cgScore = 0;
let cgPlayerX = 135;
let cgColor = "#00f0ff";
let cgItem = { x: 150, y: 15, r: 9, speed: 3 };

function drawCustomGame() {
  cctx.clearRect(0, 0, el.customGameCanvas.width, el.customGameCanvas.height);
  cctx.fillStyle = cgColor;
  cctx.fillRect(cgPlayerX, el.customGameCanvas.height - 16, 48, 10);

  cctx.beginPath();
  cctx.arc(cgItem.x, cgItem.y, cgItem.r, 0, Math.PI * 2);
  cctx.fillStyle = "#fbbf24";
  cctx.fill();
}

function createCustomGame(gameName) {
  el.customGameTitle.textContent = `గేమ్: ${gameName.slice(0, 28)}`;
  cgScore = 0;
  el.customScore.textContent = "0";
  const palette = ["#00f0ff", "#22c55e", "#f43f5e", "#a855f7"];
  cgColor = palette[Math.floor(Math.random() * palette.length)];
  cgItem = {
    x: 24 + Math.random() * (el.customGameCanvas.width - 48),
    y: 15,
    r: 9,
    speed: 2.8 + Math.random() * 1.5
  };
  drawCustomGame();
}

setInterval(() => {
  if (document.visibilityState !== "visible") return;
  cgItem.y += cgItem.speed;
  const hitY = el.customGameCanvas.height - 22;
  if (cgItem.y >= hitY && cgItem.x >= cgPlayerX && cgItem.x <= cgPlayerX + 48) {
    cgScore += 10;
    el.customScore.textContent = String(cgScore);
    cgItem.y = 14;
    cgItem.x = 24 + Math.random() * (el.customGameCanvas.width - 48);
  } else if (cgItem.y > el.customGameCanvas.height) {
    cgItem.y = 14;
    cgItem.x = 24 + Math.random() * (el.customGameCanvas.width - 48);
  }
  drawCustomGame();
}, 32);

el.cgLeftBtn.addEventListener("click", () => {
  cgPlayerX = Math.max(0, cgPlayerX - 26);
  drawCustomGame();
});
el.cgRightBtn.addEventListener("click", () => {
  cgPlayerX = Math.min(el.customGameCanvas.width - 48, cgPlayerX + 26);
  drawCustomGame();
});
el.newGameBtn.addEventListener("click", () => {
  createCustomGame("జార్విస్ కస్టమ్ గేమ్");
  setReply("కొత్త గేమ్ క్రియేట్ చేశాను బాస్. ఎడమ/కుడి బటన్స్‌తో ఆడండి.", true);
});
drawCustomGame();

// --- Autopilot Auto-Kill Mini Game ---
const ctx = el.gameCanvas.getContext("2d");
let gameLoop = null;
let score = 0;
let kills = 0;
let playerX = 135;
let enemy = { x: 150, y: 18, r: 9, speed: 2.3 };
let bullet = null;

function drawMiniGame() {
  ctx.clearRect(0, 0, el.gameCanvas.width, el.gameCanvas.height);
  ctx.fillStyle = "#00f0ff";
  ctx.fillRect(playerX, el.gameCanvas.height - 16, 50, 9);

  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
  ctx.fillStyle = "#ef4444";
  ctx.fill();

  if (bullet) {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(bullet.x - 2, bullet.y - 8, 4, 9);
  }
}

function stepMiniGame() {
  enemy.y += enemy.speed;
  const centerTarget = enemy.x - 25;
  if (playerX < centerTarget) playerX = Math.min(el.gameCanvas.width - 50, playerX + 4);
  if (playerX > centerTarget) playerX = Math.max(0, playerX - 4);
  if (!bullet) bullet = { x: playerX + 25, y: el.gameCanvas.height - 18 };

  if (bullet) {
    bullet.y -= 8;
    if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) <= enemy.r + 7) {
      kills += 1;
      score += 10;
      el.killCount.textContent = String(kills);
      el.gameScore.textContent = String(score);
      bullet = null;
      enemy.y = 18;
      enemy.x = 24 + Math.random() * (el.gameCanvas.width - 48);
      enemy.speed = Math.min(5, 2.3 + kills * 0.08);
    } else if (bullet.y < 0) {
      bullet = null;
    }
  }

  if (enemy.y > el.gameCanvas.height - 12) {
    enemy.y = 18;
    enemy.x = 24 + Math.random() * (el.gameCanvas.width - 48);
  }
  drawMiniGame();
}

function startMiniGame() {
  if (gameLoop) clearInterval(gameLoop);
  score = 0;
  kills = 0;
  bullet = null;
  el.gameScore.textContent = "0";
  el.killCount.textContent = "0";
  enemy = { x: 150, y: 18, r: 9, speed: 2.3 };
  gameLoop = setInterval(stepMiniGame, 30);
  drawMiniGame();
}

function stopMiniGame() {
  if (gameLoop) {
    clearInterval(gameLoop);
    gameLoop = null;
  }
}

el.autopilotBtn.addEventListener("click", () => {
  autopilotEnabled = !autopilotEnabled;
  el.autopilotBtn.textContent = autopilotEnabled ? "ఆటో పైలట్: ఆన్" : "ఆటో పైలట్: ఆఫ్";
  el.autopilotBtn.classList.toggle("active", autopilotEnabled);
  el.autopilotPanel.classList.toggle("hidden", !autopilotEnabled);
  if (autopilotEnabled) {
    startMiniGame();
    setReply("ఆటో పైలట్ ఆన్ చేశాను బాస్.", true);
  } else {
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

el.startGameBtn.addEventListener("click", startMiniGame);
el.leftBtn.addEventListener("click", () => {
  playerX = Math.max(0, playerX - 24);
  drawMiniGame();
});
el.rightBtn.addEventListener("click", () => {
  playerX = Math.min(el.gameCanvas.width - 50, playerX + 24);
  drawMiniGame();
});

// --- Prompt Router ---
async function handlePrompt(rawText) {
  const text = rawText.trim();
  if (!text) return;
  const lower = text.toLowerCase();

  if (text.includes("వీడియో మోడ్") || lower.includes("video mode") || text.includes("వీడియో")) {
    startVideoMode(text);
    return;
  }

  if (text.includes("గేమ్") || text.includes("క్రియేట్") || text.includes("తయారు") || lower.includes("game")) {
    createCustomGame(text);
    setReply(`'${text}' తో JARVIS లోపలే కొత్త గేమ్ క్రియేట్ చేశాను బాస్! ఇక్కడే ఆడండి.`, true);
    return;
  }

  const apiKey = localStorage.getItem(STORAGE_KEYS.apiKey);
  if (!apiKey) {
    setReply(
      "బాస్, 'వీడియో మోడ్' అని చెబితే ఇక్కడే వీడియో ప్లే చేస్తాను, గేమ్ పేరు చెబితే ఇక్కడే క్రియేట్ చేస్తాను. ఇతర AI ప్రశ్నలకు '🔑 API Key' సెట్ చేయండి.",
      true
    );
    return;
  }

  el.statusText.textContent = "తెలుగులో సమాధానం ఇస్తున్నాను...";
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: `ఎల్లప్పుడూ తెలుగులో మాత్రమే స్పష్టంగా సమాధానం ఇవ్వండి: ${text}` }]
          }
        ]
      })
    });
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "క్షమించండి బాస్, సమాధానం రాలేదు.";
    el.statusText.textContent = "సిద్ధంగా ఉంది • JARVIS లోపలే వీడియో & గేమ్స్";
    setReply(reply, true);
  } catch (err) {
    el.statusText.textContent = "సిద్ధంగా ఉంది • JARVIS లోపలే వీడియో & గేమ్స్";
    setReply("నెట్‌వర్క్ లేదా API లో సమస్య వచ్చింది బాస్.", true);
  }
}

el.askBtn.addEventListener("click", () => {
  const q = el.promptInput.value;
  el.promptInput.value = "";
  handlePrompt(q);
});

el.promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") el.askBtn.click();
});

el.micBtn.addEventListener("click", () => {
  startSpeechListener();
  setReply("వింటున్నాను బాస్... వీడియో మోడ్ లేదా గేమ్ పేరు చెప్పండి.", true);
});

el.speakBtn.addEventListener("click", () => speakTelugu(el.outputText.textContent));

el.apiKeyBtn.addEventListener("click", () => {
  const current = localStorage.getItem(STORAGE_KEYS.apiKey) || "";
  const nextKey = prompt("మీ Gemini API Key ఎంటర్ చేయండి:", current);
  if (nextKey !== null) {
    localStorage.setItem(STORAGE_KEYS.apiKey, nextKey.trim());
    setReply("Gemini API Key సేవ్ అయింది బాస్.", true);
  }
});

// --- High-Graphics 3D Car View inside JARVIS ---
(function init3DView() {
  const container = document.getElementById("threeGameContainer");
  if (!container || typeof THREE === "undefined") return;

  const w = container.clientWidth || 320;
  const h = container.clientHeight || 200;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b14);

  const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
  camera.position.set(0, 4.2, 7.5);
  camera.lookAt(0, 0.8, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x6688cc, 0.9));
  const dirLight = new THREE.DirectionalLight(0x00f0ff, 2.2);
  dirLight.position.set(5, 10, 6);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 60),
    new THREE.MeshStandardMaterial({ color: 0x0d1322, roughness: 0.35, metalness: 0.6 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(24, 24, 0x00f0ff, 0x1e293b);
  grid.position.y = 0.02;
  scene.add(grid);

  const car = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.55, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x00e5ff, roughness: 0.25, metalness: 0.8 })
  );
  body.position.y = 0.55;
  body.castShadow = true;
  car.add(body);
  scene.add(car);

  let targetX = 0;
  let boost = true;

  document.getElementById("g3LeftBtn")?.addEventListener("click", () => {
    targetX = Math.max(-4.5, targetX - 1.5);
  });
  document.getElementById("g3RightBtn")?.addEventListener("click", () => {
    targetX = Math.min(4.5, targetX + 1.5);
  });
  document.getElementById("g3BoostBtn")?.addEventListener("click", (e) => {
    boost = !boost;
    e.currentTarget.classList.toggle("active", boost);
  });
  document.getElementById("reset3dBtn")?.addEventListener("click", () => {
    targetX = 0;
    car.position.set(0, 0, 0);
  });

  function loop3D() {
    requestAnimationFrame(loop3D);
    if (document.visibilityState !== "visible") return;
    car.position.x += (targetX - car.position.x) * 0.14;
    grid.position.z += boost ? 0.35 : 0.16;
    if (grid.position.z > 1) grid.position.z = 0;
    renderer.render(scene, camera);
  }
  loop3D();
})();

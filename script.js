function setJarvisVisualState(state) {
  const normalizedState = String(state || "IDLE").toUpperCase();

  const colorMap = {
    IDLE: "#00ffff",
    LISTENING: "#00ff00",
    THINKING: "#ffa500",
    SPEAKING: "#a855f7"
  };

  const targetColor = colorMap[normalizedState] || colorMap.IDLE;

  // 1. orbs లైబ్రరీ instance ఉంటే దాని రంగు మార్చడం
  if (typeof orbInstance !== "undefined" && orbInstance && typeof orbInstance.setColor === "function") {
    orbInstance.setColor(targetColor);
  }

  // 2. మీ పేజీలో సొంత Orb ఎలిమెంట్ (#jarvis-orb లేదా .jarvis-orb) ఉంటే దాని స్టైల్ మార్చడం
  const customOrb = document.getElementById("jarvis-orb") || document.querySelector(".jarvis-orb");
  if (customOrb) {
    customOrb.style.backgroundColor = targetColor;
    customOrb.style.boxShadow = `0 0 20px ${targetColor}`;
  }
}

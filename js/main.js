window.addEventListener("DOMContentLoaded", () => {

  const logs = document.getElementById("logs");
  const status = document.querySelector("header p");
  const threatDisplay = document.getElementById("threat");

  let threatLevel = 0;

  const events = [
    "INFO System scan running...",
    "INFO User session active",
    "WARNING Suspicious activity detected",
    "WARNING Multiple login attempts",
    "CRITICAL Intrusion blocked"
  ];

  function addLog() {

    const msg = events[Math.floor(Math.random() * events.length)];

    const line = document.createElement("p");
    line.textContent = msg;

    // 🎯 logique menace
    if (msg.includes("CRITICAL")) {
      line.style.color = "red";
      threatLevel += 25;
      status.textContent = "Status: ALERT";
      status.style.color = "red";
    }
    else if (msg.includes("WARNING")) {
      line.style.color = "orange";
      threatLevel += 10;
    }
    else {
      line.style.color = "#a5f3fc";
      threatLevel -= 5;
    }

    // 🔒 limites
    if (threatLevel < 0) threatLevel = 0;
    if (threatLevel > 100) threatLevel = 100;

    logs.appendChild(line);

    if (logs.children.length > 8) {
      logs.removeChild(logs.firstChild);
    }

    // 📊 update affichage
    if (threatDisplay) {
      threatDisplay.textContent = "Threat Level: " + threatLevel + "%";
    }
  }

  setInterval(addLog, 2500);

});

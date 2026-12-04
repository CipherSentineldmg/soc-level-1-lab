import { getPlaybook } from "./api.js";

export const UI = (() => {

  const logs = document.getElementById("logs");
  const status = document.querySelector("header p");
  const threat = document.getElementById("threat");

function addLog(event, threatLevel) {
  const line = document.createElement("p");
  line.textContent = `[${event.level}] ${event.text}`;
  if (event.level === "CRITICAL") {
    document.body.style.background = "#120000";
    status.textContent = "Status: ALERT";
    status.style.color = "red";
    line.style.color = "red";
  } else if (event.level === "WARNING") {
    document.body.style.background = "#1a1a1a";
    status.textContent = "Status: DEGRADED";
    status.style.color = "orange";
    line.style.color = "orange";
  } else {
    document.body.style.background = "#0a0f14";
    status.textContent = "Status: ONLINE";
    status.style.color = "#a5f3fc";
    line.style.color = "#a5f3fc";
  }
  logs.appendChild(line);
  if (logs.children.length > 8) {
    logs.removeChild(logs.firstChild);
  }
  if (threat) {
    threat.textContent = `Threat Level: ${threatLevel}%`;
  }
}

function updateMetrics(metrics) {
  document.getElementById("total-events")
    .textContent = "Total Events: " + metrics.totalEvents;
  document.getElementById("info-count")
    .textContent = "INFO: " + metrics.infoCount;
  document.getElementById("warning-count")
    .textContent = "WARNING: " + metrics.warningCount;
  document.getElementById("critical-count")
    .textContent = "CRITICAL: " + metrics.criticalCount;
}

function updateThreatIntel(groups) {
  const container = document.getElementById("threat-groups");
  if (!container) return;
  container.innerHTML = "";
  groups.forEach(g => {
    const li = document.createElement("li");
    li.textContent = `${g.name} (${g.score.toFixed(0)}) - ${g.lastActivity}`;
    container.appendChild(li);
  });
}

function updateSystemHealth(health) {
  const el = document.getElementById("system-health");
  if (!el) return;
  el.innerHTML = `
    <div>CPU: ${health.cpu.toFixed(1)}%</div>
    <div>Memory: ${health.memory.toFixed(1)}%</div>
    <div>Load: ${health.load.toFixed(1)}%</div>
  `;
}

function updateIncidents(incidents) {
  const el = document.getElementById("incidents");
  if (!el) return;
  el.innerHTML = "";
  incidents.slice(-5).forEach(i => {
    const div = document.createElement("div");
    div.textContent = `[${i.level}] ${i.text}`;
    div.style.color = "red";
    el.appendChild(div);
  });
}

function filterLogs(query) {
  const items = logs.querySelectorAll("p");
  items.forEach(item => {
    const match = item.textContent.toLowerCase()
      .includes(query.toLowerCase());
    item.style.display = match ? "block" : "none";
  });
}

function filterLevel(level) {
  const items = logs.querySelectorAll("p");
  items.forEach(item => {
    if (level === "ALL") {
      item.style.display = "block";
      return;
    }
    item.style.display =
      item.textContent.includes(`[${level}]`) ? "block" : "none";
  });
}

window.filterLevel = filterLevel;

function updateLivePulses(pulses) {
  const container = document.getElementById("live-pulses");
  if (!container) return;
  container.innerHTML = "";
  if (!pulses || pulses.length === 0) {
    container.innerHTML = "<p>No live pulses available.</p>";
    return;
  }
  pulses.forEach(pulse => {
    // OTX data is third-party content: build nodes with textContent, never innerHTML.
    const div = document.createElement("div");
    div.style.cssText = "border-bottom:1px solid #1e2535;padding:.5rem 0;font-size:12px;";
    const name = document.createElement("strong");
    name.style.color = "#00c2ff";
    name.textContent = pulse.name ?? "Unnamed pulse";
    const adversary = document.createElement("span");
    adversary.style.color = "#f59e0b";
    adversary.textContent = `Adversary: ${pulse.adversary || "Unknown"}`;
    const description = document.createElement("span");
    description.style.color = "#64748b";
    description.textContent = pulse.description || "No description";
    div.append(name, document.createElement("br"), adversary, document.createElement("br"), description);
    container.appendChild(div);
  });
}

function updateAlerts(alerts) {
  const container = document.getElementById("alerts-list");
  if (!container) return;
  container.innerHTML = "";
  alerts.forEach(alert => {
    const div = document.createElement("div");
    div.style.cssText = "border-bottom:1px solid #1e2535;padding:.5rem 0;";
    const rule = document.createElement("div");
    rule.textContent = `Rule: ${alert.rule_triggered}`;
    const technique = document.createElement("div");
    technique.textContent = `MITRE Technique: ${alert.mitre_technique_id ?? "N/A"}`;
    const alertStatus = document.createElement("div");
    alertStatus.textContent = `Status: ${alert.status}`;
    div.appendChild(rule);
    div.appendChild(technique);
    div.appendChild(alertStatus);
    if (alert.mitre_technique_id !== null) {
      const button = document.createElement("button");
      button.textContent = "Playbook";
      button.addEventListener("click", () => {
        showPlaybook(alert.mitre_technique_id);
      });
      div.appendChild(button);
    }
    container.appendChild(div);
  });
}

function displaySearchResults(results) {
  const container = document.getElementById("logs");
  if (!container) return;
  container.innerHTML = "";
  if (!results || results.length === 0) {
    const p = document.createElement("p");
    p.textContent = "No results found.";
    p.style.color = "#64748b";
    container.appendChild(p);
    return;
  }
  results.forEach(log => {
    const p = document.createElement("p");
    p.textContent = `[${log.severity}] ${log.source} — ${log.message}`;
    if (log.severity === "CRITICAL") p.style.color = "red";
    else if (log.severity === "WARNING") p.style.color = "orange";
    else p.style.color = "#a5f3fc";
    container.appendChild(p);
  });
}

async function showPlaybook(techniqueId) {
  try {
    const data = await getPlaybook(techniqueId);
    const modal = document.createElement("div");
    modal.style.cssText =
      "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);" +
      "background:#1a1a2e;border:1px solid #00c2ff;padding:2rem;" +
      "z-index:9999;width:min(600px,90vw);max-height:85vh;overflow:auto;border-radius:8px;color:#e2e8f0;";
    const title = document.createElement("h2");
    title.textContent = `MITRE Playbook - ${techniqueId}`;
    const steps = document.createElement("ol");
    data.steps.forEach(step => {
      const li = document.createElement("li");
      li.textContent = step;
      steps.appendChild(li);
    });
    const closeButton = document.createElement("button");
    closeButton.textContent = "Close";
    closeButton.addEventListener("click", () => modal.remove());
    modal.appendChild(title);
    modal.appendChild(steps);
    modal.appendChild(closeButton);
    document.body.appendChild(modal);
  } catch (error) {
    console.error("Playbook Error:", error);
  }
}

return {
  addLog,
  updateMetrics,
  updateThreatIntel,
  updateSystemHealth,
  updateIncidents,
  filterLogs,
  filterLevel,
  updateLivePulses,
  updateAlerts,
  displaySearchResults
};

})();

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
  }

  else if (event.level === "WARNING") {

    document.body.style.background = "#1a1a1a";

    status.textContent = "Status: DEGRADED";
    status.style.color = "orange";

    line.style.color = "orange";
  }

  else {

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
    const card = document.createElement("div");
    card.className = "threat-card";

    const techniquesHtml = g.techniques
      .map(t => `<span class="mitre-tag" title="${t.name}">${t.id}</span>`)
      .join("");

    const sourcesHtml = (g.sources || [])
      .map(s => `<span class="source-tag">${s}</span>`)
      .join("");

    card.innerHTML = `
      <div class="threat-card-header">
        <h3>${g.name}</h3>
        <span class="alias">${g.alias || ""}</span>
      </div>

      <div class="threat-score">
        <div class="score-bar">
          <div class="score-fill" style="width:${g.score}%"></div>
        </div>
        <span>${g.score.toFixed(0)}%</span>
      </div>

      <div class="threat-meta">
        <div><strong>Origin:</strong> ${g.origin || g.region || "Unknown"}</div>
        <div><strong>Target:</strong> ${g.target || "Unknown"}</div>
        <div><strong>Campaign:</strong> ${g.campaign || "N/A"}</div>
      </div>

      <div class="threat-techniques">
        <strong>MITRE Techniques</strong>
        <div class="tag-list">${techniquesHtml}</div>
      </div>

      <div class="threat-latest">
        <strong>Latest Intelligence</strong>
        <p>${g.lastActivity}</p>
      </div>

      <div class="threat-sources">
        <strong>Sources</strong>
        <div class="tag-list">${sourcesHtml}</div>
      </div>
    `;

    container.appendChild(card);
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

    div.textContent =
      `[${i.level}] ${i.text}`;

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
      item.textContent.includes(`[${level}]`)
        ? "block"
        : "none";
  });
}

window.filterLevel = filterLevel;

function updateLivePulses(pulses) {
  const container = document.getElementById("live-pulses");
  if (!container) return;

  container.innerHTML = "";

  if (!pulses || pulses.length === 0) {
    container.innerHTML = `<p class="pulse-empty">No live pulses available.</p>`;
    return;
  }

  pulses.forEach(p => {
    const card = document.createElement("div");
    card.className = "pulse-card";

    const tagsHtml = (p.tags || [])
      .map(t => `<span class="pulse-tag">${t}</span>`)
      .join("");

    const familiesHtml = (p.malware_families || [])
      .map(f => `<span class="pulse-family">${f}</span>`)
      .join("");

    const date = p.created ? new Date(p.created).toLocaleDateString() : "";

    card.innerHTML = `
      <div class="pulse-header">
        <h4>${p.name}</h4>
        <span class="pulse-date">${date}</span>
      </div>
      <p class="pulse-desc">${p.description}</p>
      <div class="pulse-meta">
        <span><strong>Adversary:</strong> ${p.adversary}</span>
        <span><strong>Indicators:</strong> ${p.indicator_count}</span>
      </div>
      <div class="tag-list">${familiesHtml}${tagsHtml}</div>
    `;

    container.appendChild(card);
  });
}

return {
  addLog,
  updateMetrics,
  updateThreatIntel,
  updateLivePulses,
  updateSystemHealth,
  updateIncidents,
  filterLogs,
  filterLevel
};

})();

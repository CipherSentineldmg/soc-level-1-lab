import { getPlaybook } from "./api.js";

export const UI = (() => {

  const logs = document.getElementById("logs");
  const statusEl = document.getElementById("status");
  const threatEl = document.getElementById("threat");

  const MAX_LINES = 60;
  let activeLevel = "ALL";
  let activeQuery = "";
  let searchMode = false; // true while #logs holds server-side search results

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function clock(ts) {
    let value = ts;
    // The backend stores naive UTC datetimes ("2026-12-05T14:16:00.123"): without a
    // zone marker, Date would read them as local time and shift the display.
    if (typeof value === "string" && !/(Z|[+-]\d\d:?\d\d)$/i.test(value)) value += "Z";
    const d = value ? new Date(value) : new Date();
    return Number.isNaN(d.getTime()) ? "--:--:--" : d.toISOString().slice(11, 19);
  }

  /* ---------- event stream ---------- */

  function makeLogLine(level, text, ts, source) {
    const line = el("p", `log ${String(level).toLowerCase()}`);
    line.dataset.level = level;
    line.dataset.source = source || "";
    line.appendChild(el("span", "t", clock(ts)));
    line.appendChild(el("span", "lv", level));
    line.appendChild(el("span", "tx", text));
    return line;
  }

  function isVisible(line) {
    const levelOk = activeLevel === "ALL" || line.dataset.level === activeLevel;
    const queryOk = !activeQuery ||
      line.textContent.toLowerCase().includes(activeQuery) ||
      line.dataset.source.toLowerCase().includes(activeQuery);
    return levelOk && queryOk;
  }

  function applyFilters() {
    logs.querySelectorAll(".log").forEach(line => {
      line.hidden = !isVisible(line);
    });
  }

  function addLog(event, threatLevel) {
    if (statusEl) {
      const state = threatLevel >= 70 ? "alert" : threatLevel >= 40 ? "degraded" : "online";
      statusEl.dataset.state = state;
      statusEl.textContent = state === "alert" ? "ALERT" : state === "degraded" ? "DEGRADED" : "ONLINE";
    }
    if (threatEl) threatEl.textContent = `${Math.round(threatLevel)}%`;

    if (searchMode) return; // do not mix live lines into search results

    const nearBottom = logs.scrollHeight - logs.scrollTop - logs.clientHeight < 40;
    const line = makeLogLine(event.level, event.text, event.timestamp, event.source);
    line.hidden = !isVisible(line);
    logs.appendChild(line);
    while (logs.children.length > MAX_LINES) logs.removeChild(logs.firstChild);
    if (nearBottom) logs.scrollTop = logs.scrollHeight;
  }

  function filterLogs(query) {
    if (searchMode) {
      // Leaving advanced search: drop the search results and resume the live stream.
      searchMode = false;
      logs.replaceChildren();
    }
    activeQuery = query.trim().toLowerCase();
    applyFilters();
  }

  function filterLevel(level) {
    activeLevel = level;
    document.querySelectorAll(".filters button").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.level === level));
    });
    applyFilters();
  }

  function displaySearchResults(results) {
    if (!logs) return;
    searchMode = true;
    logs.replaceChildren();
    if (!results || results.length === 0) {
      logs.appendChild(el("p", "empty", "No results found."));
      return;
    }
    results.forEach(log => {
      logs.appendChild(
        makeLogLine(log.severity, `${log.source} — ${log.message}`, log.timestamp, log.source)
      );
    });
  }

  /* ---------- counters ---------- */

  function updateMetrics(metrics) {
    const set = (id, value) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(value);
    };
    set("total-events", metrics.totalEvents);
    set("info-count", metrics.infoCount);
    set("warning-count", metrics.warningCount);
    set("critical-count", metrics.criticalCount);
  }

  /* ---------- system health ---------- */

  const meters = {};

  function ensureMeters(container) {
    ["CPU", "Memory", "Load"].forEach(name => {
      if (meters[name]) return;
      const wrap = el("div", "meter");
      const head = el("div", "meter-head");
      const label = el("span", "", name.toUpperCase());
      const value = el("b", "", "0%");
      head.append(label, value);
      const track = el("div", "meter-track");
      const fill = el("div", "meter-fill");
      track.appendChild(fill);
      wrap.append(head, track);
      container.appendChild(wrap);
      meters[name] = { value, fill };
    });
  }

  function updateSystemHealth(health) {
    const container = document.getElementById("system-health");
    if (!container) return;
    ensureMeters(container);
    const values = { CPU: health.cpu, Memory: health.memory, Load: health.load };
    Object.entries(values).forEach(([name, v]) => {
      const m = meters[name];
      m.value.textContent = `${v.toFixed(1)}%`;
      m.fill.style.width = `${Math.max(0, Math.min(100, v))}%`;
      m.fill.className = `meter-fill${v >= 80 ? " hot" : v >= 60 ? " warm" : ""}`;
    });
  }

  /* ---------- incidents ---------- */

  function incidentDetails(incident) {
    // The engine stores {"warnings":n,"criticals":m} in the description.
    try {
      const d = JSON.parse(incident.description);
      if (d && typeof d === "object") return `${d.warnings ?? "?"} warnings, ${d.criticals ?? "?"} critical`;
    } catch (_) { /* plain-text description */ }
    return incident.description || "";
  }

  function updateIncidents(incidents, onClose) {
    const container = document.getElementById("incidents");
    if (!container) return;
    container.replaceChildren();
    if (!incidents.length) {
      container.appendChild(el("p", "empty", "No incidents correlated yet."));
      return;
    }
    incidents
      .slice()
      .sort((a, b) => b.id - a.id)
      .slice(0, 6)
      .forEach(incident => {
        const isOpen = incident.status === "open";
        const row = el("div", `incident${isOpen ? "" : " closed"}`);

        const head = el("div", "incident-head");
        head.appendChild(el("span", "it", incident.title));
        head.appendChild(el("span", `chip st-${isOpen ? "open" : "closed"}`, isOpen ? "OPEN" : "CLOSED"));
        row.appendChild(head);

        const detail = incidentDetails(incident);
        row.appendChild(el("span", "im", `#${incident.id} · ${clock(incident.created_at)} UTC${detail ? " · " + detail : ""}`));

        if (isOpen && onClose) {
          const btn = el("button", "btn", "Close incident");
          btn.type = "button";
          btn.setAttribute("aria-label", `Close incident ${incident.id}`);
          btn.addEventListener("click", async () => {
            btn.disabled = true;
            btn.textContent = "Closing...";
            try {
              await onClose(incident.id);
            } catch (error) {
              console.error("Close incident error:", error);
              btn.disabled = false;
              btn.textContent = "Retry close";
            }
          });
          row.appendChild(btn);
        }
        container.appendChild(row);
      });
  }

  /* ---------- threat intelligence ---------- */

  function updateThreatIntel(groups) {
    const list = document.getElementById("threat-groups");
    if (!list) return;
    list.replaceChildren();
    groups.forEach(g => {
      const li = el("li", "group");
      li.appendChild(el("span", "gname", g.name));
      li.appendChild(el("span", "gscore", `score ${g.score.toFixed(0)}`));
      const track = el("span", "bar-track");
      const fill = el("span", "bar-fill");
      fill.style.width = `${Math.max(0, Math.min(100, g.score))}%`;
      track.appendChild(fill);
      li.appendChild(track);
      list.appendChild(li);
    });
  }

  function updateLivePulses(pulses) {
    const container = document.getElementById("live-pulses");
    if (!container) return;
    container.replaceChildren();
    if (!pulses || pulses.length === 0) {
      container.appendChild(el("p", "empty", "No live pulses available."));
      return;
    }
    pulses.forEach(pulse => {
      // OTX data is third-party content: textContent only, never innerHTML.
      const card = el("div", "pulse");
      card.appendChild(el("span", "pn", pulse.name ?? "Unnamed pulse"));
      card.appendChild(el("span", "pa", `Adversary: ${pulse.adversary || "Unknown"}`));
      card.appendChild(el("span", "pd", pulse.description || "No description"));
      container.appendChild(card);
    });
  }

  /* ---------- alerts + playbook ---------- */

  function updateAlerts(alerts) {
    const container = document.getElementById("alerts-list");
    if (!container) return;
    container.replaceChildren();
    if (!alerts.length) {
      container.appendChild(el("p", "empty", "No alerts yet."));
      return;
    }
    alerts.forEach(alert => {
      const row = el("div", "alert-row");
      row.dataset.sev = alert.severity;
      row.appendChild(el("span", `chip ${alert.severity}`, alert.severity));
      row.appendChild(el("span", "rule", alert.rule_triggered));

      if (alert.mitre_technique_id) {
        const btn = el("button", "btn", "Playbook");
        btn.type = "button";
        btn.addEventListener("click", () => showPlaybook(alert.mitre_technique_id, btn));
        row.appendChild(btn);
      } else {
        row.appendChild(el("span"));
      }

      const meta = el("div", "meta");
      meta.appendChild(el("span", `chip tech`, alert.mitre_technique_id ?? "No technique"));
      meta.appendChild(el("span", "", `status: ${alert.status}`));
      meta.appendChild(el("span", "", `${clock(alert.timestamp)} UTC`));
      row.appendChild(meta);
      container.appendChild(row);
    });
  }

  async function showPlaybook(techniqueId, opener) {
    let steps = null;
    try {
      const data = await getPlaybook(techniqueId);
      steps = data.steps;
    } catch (error) {
      console.error("Playbook Error:", error);
    }

    const backdrop = el("div", "modal-backdrop");
    const modal = el("div", "modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "playbook-title");

    modal.appendChild(el("p", "mk", "Response playbook"));
    const title = el("h2", "", techniqueId);
    title.id = "playbook-title";
    modal.appendChild(title);

    if (steps) {
      const ol = el("ol");
      steps.forEach(step => ol.appendChild(el("li", "", step)));
      modal.appendChild(ol);
    } else {
      modal.appendChild(el("p", "empty", "Playbook unavailable."));
    }

    const close = el("button", "btn", "Close");
    close.type = "button";
    modal.appendChild(close);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    const dismiss = () => {
      backdrop.remove();
      document.removeEventListener("keydown", onKey);
      if (opener && opener.isConnected) opener.focus();
    };
    const onKey = e => { if (e.key === "Escape") dismiss(); };
    document.addEventListener("keydown", onKey);
    close.addEventListener("click", dismiss);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) dismiss(); });
    close.focus();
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
    displaySearchResults,
    showPlaybook
  };

})();

import { Engine } from "./engine.js";
import { UI } from "./ui.js";
import { Panels } from "./panels.js";
import { ThreatIntel } from "./threatIntel.js";
import { ThreatChart } from "./chart.js";
import { getAlerts, getIncidents, patchIncidentStatus, searchLogs, isDemoMode, exportDemoData } from "./api.js";

window.addEventListener("DOMContentLoaded", () => {

  console.log("SOC SYSTEM INITIALIZED");

  Panels.init();
  ThreatChart.init();

  // Export links point at the backend. In demo mode there is none, so build the file locally.
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-export]");
    if (!link || !isDemoMode()) return;
    event.preventDefault();
    exportDemoData(link.dataset.export, link.dataset.format);
  });

  // Severity filter buttons.
  document.querySelectorAll(".filters button").forEach(button => {
    button.addEventListener("click", () => UI.filterLevel(button.dataset.level));
  });

  // Curated threat-group reference panel (static data, not live).
  UI.updateThreatIntel(ThreatIntel.getTopGroups());
  const notes = document.getElementById("latest-attacks");
  if (notes) {
    notes.replaceChildren();
    ThreatIntel.getLatestAttacks().forEach(text => {
      const p = document.createElement("p");
      p.textContent = "• " + text;
      notes.appendChild(p);
    });
  }

  async function refreshLivePulses() {
    try {
      UI.updateLivePulses(await ThreatIntel.getLivePulses(5));
    } catch (error) {
      console.error("Live pulses error:", error);
    }
  }

  let isRunning = false;

  function runSOC() {
    if (isRunning) return;
    isRunning = true;
    const event = Engine.generateEvent();
    const alert = Engine.detectBruteForce();
    const incident = Engine.detectIncident();
    const metrics = Engine.getMetrics();
    const threat = Engine.getThreat();

    UI.addLog(event, threat);
    UI.updateMetrics(metrics);
    ThreatChart.update(threat);
    UI.updateSystemHealth(Engine.updateSystemHealth());
    if (alert) UI.addLog(alert, Engine.getThreat());
    if (incident) {
      UI.addLog(incident, Engine.getThreat());
      setTimeout(refreshIncidents, 600); // let the POST land, then show it
    }

    Panels.record(event);
    Panels.renderSources();
    Panels.renderGauge(Engine.getThreat());
    Panels.renderDonut(metrics);
    isRunning = false;
  }

  async function refreshAlerts() {
    try {
      const alerts = await getAlerts({ limit: 100 });
      UI.updateAlerts(alerts.slice(0, 8));
      Panels.renderCoverage(alerts, (id, tile) => UI.showPlaybook(id, tile));
    } catch (error) {
      console.error("Alert Refresh Error:", error);
    }
  }

  async function closeIncident(id) {
    await patchIncidentStatus(id, "closed");
    await refreshIncidents();
  }

  async function refreshIncidents() {
    try {
      UI.updateIncidents(await getIncidents({ limit: 50 }), closeIncident);
    } catch (error) {
      console.error("Incident Refresh Error:", error);
    }
  }

  const logSearch = document.getElementById("log-search");
  if (logSearch) {
    logSearch.addEventListener("input", async event => {
      const query = event.target.value.trim();
      if (query.includes(":")) {
        try {
          UI.displaySearchResults(await searchLogs(query));
        } catch (error) {
          console.error("Advanced log search error:", error);
        }
      } else {
        UI.filterLogs(query);
      }
    });
  }

  runSOC();
  setInterval(runSOC, 2500);

  refreshAlerts();
  setInterval(refreshAlerts, 10000);

  refreshIncidents();
  setInterval(refreshIncidents, 10000);

  refreshLivePulses();
  setInterval(refreshLivePulses, 60000);

});

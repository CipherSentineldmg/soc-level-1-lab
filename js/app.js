import { Engine } from "./engine.js";
import { UI } from "./ui.js";
import { ThreatIntel } from "./threatIntel.js";
import { ThreatChart } from "./chart.js";
import { getAlerts, searchLogs, isDemoMode, exportDemoData } from "./api.js";

window.addEventListener("DOMContentLoaded", async () => {

  console.log("SOC SYSTEM INITIALIZED");
  ThreatChart.init();

  // Export links point at the backend. In demo mode there is none, so build the file locally.
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-export]");
    if (!link || !isDemoMode()) return;
    event.preventDefault();
    exportDemoData(link.dataset.export, link.dataset.format);
  });

  await ThreatIntel.enrichTechniquesWithMitre();

  async function refreshLivePulses() {
    const pulses = await ThreatIntel.getLivePulses(5);
    UI.updateLivePulses(pulses);
  }

  await refreshLivePulses();
  setInterval(refreshLivePulses, 60000);

  UI.updateThreatIntel(ThreatIntel.getTopGroups());

  const attacksContainer = document.getElementById("latest-attacks");
  const attacks = ThreatIntel.getLatestAttacks();

  if (attacksContainer) {
    attacksContainer.innerHTML = "";
    attacks.forEach(attack => {
      const p = document.createElement("p");
      p.textContent = "• " + attack;
      attacksContainer.appendChild(p);
    });
  }

  let isRunning = false;

  function runSOC() {
    if (isRunning) return;
    isRunning = true;
    const event = Engine.generateEvent();
    const alert = Engine.detectBruteForce();
    const incident = Engine.detectIncident();
    UI.addLog(event, Engine.getThreat());
    UI.updateMetrics(Engine.getMetrics());
    ThreatChart.update(Engine.getThreat());
    const health = Engine.updateSystemHealth();
    UI.updateSystemHealth(health);
    UI.updateIncidents(Engine.getIncidents());
    if (alert) UI.addLog(alert, Engine.getThreat());
    if (incident) UI.addLog(incident, Engine.getThreat());
    isRunning = false;
  }

  async function refreshAlerts() {
    try {
      const alerts = await getAlerts({ limit: 10 });
      UI.updateAlerts(alerts);
    } catch (error) {
      console.error("Alert Refresh Error:", error);
    }
  }

  const logSearch = document.getElementById("log-search");
  if (logSearch) {
    logSearch.addEventListener("input", async (event) => {
      const query = event.target.value.trim();
      if (query.includes(":")) {
        try {
          const results = await searchLogs(query);
          UI.displaySearchResults(results);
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

});

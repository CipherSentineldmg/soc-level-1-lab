import { postLog, postAlert, postIncident } from "./api.js";

export const Engine = (() => {
  let threatLevel = 0;
  let totalEvents = 0;
  let infoCount = 0;
  let warningCount = 0;
  let criticalCount = 0;
  let eventHistory = [];
  let lastIncidentTime = 0;
  let systemHealth = {
    cpu: 10,
    memory: 20,
    load: 0
  };
  let incidents = [];

  const events = [
    { level: "INFO", text: "System scan running...", source: "system" },
    { level: "INFO", text: "User session active", source: "auth.log" },
    { level: "WARNING", text: "Suspicious activity detected", source: "ids" },
    { level: "WARNING", text: "Multiple login attempts", source: "auth.log" },
    { level: "CRITICAL", text: "Intrusion attempt blocked", source: "firewall" }
  ];

  function trackEvent(event) {
    eventHistory.push(event);
    if (eventHistory.length > 20) {
      eventHistory.shift();
    }
  }

  function generateEvent() {
    const event = events[Math.floor(Math.random() * events.length)];
    const enrichedEvent = {
      ...event,
      timestamp: Date.now()
    };
    updateThreat(event.level);
    trackEvent(enrichedEvent);

    postLog({
      severity: enrichedEvent.level,
      source: enrichedEvent.source,
      message: enrichedEvent.text,
      raw_data: JSON.stringify(enrichedEvent)
    }).catch(console.error);

    return enrichedEvent;
  }

  function updateThreat(level) {
    totalEvents++;
    if (level === "INFO") {
      infoCount++;
      threatLevel -= 2;
    } else if (level === "WARNING") {
      warningCount++;
      threatLevel += 10;
    } else if (level === "CRITICAL") {
      criticalCount++;
      threatLevel += 25;
    }
    if (threatLevel < 0) threatLevel = 0;
    if (threatLevel > 100) threatLevel = 100;
    return threatLevel;
  }

  function getThreat() {
    return threatLevel;
  }

  function getMetrics() {
    return { totalEvents, infoCount, warningCount, criticalCount };
  }

  function detectBruteForce() {
    const metrics = getMetrics();
    if (metrics.warningCount >= 5) {
      threatLevel = Math.min(100, threatLevel + 20);
      warningCount = 0;

      postAlert({
        rule_triggered: "BRUTE_FORCE",
        severity: "CRITICAL",
        source_ip: "0.0.0.0"
      }).catch(console.error);

      return {
        level: "CRITICAL",
        text: "BRUTE FORCE ATTACK DETECTED",
        source: "SIEM_RULE_ENGINE",
        timestamp: Date.now()
      };
    }
    return null;
  }

  function detectIncident() {
    const now = Date.now();
    if (now - lastIncidentTime < 5000) return null;
    const warnings = eventHistory.filter(e => e.level === "WARNING").length;
    const criticals = eventHistory.filter(e => e.level === "CRITICAL").length;
    if (warnings >= 5 && criticals >= 1) {
      lastIncidentTime = now;
      threatLevel = Math.min(100, threatLevel + 30);
      const incident = {
        level: "INCIDENT",
        text: "CORRELATED ATTACK DETECTED",
        source: "SIEM_CORRELATION_ENGINE",
        timestamp: Date.now(),
        details: { warnings, criticals }
      };
      incidents.push(incident);

      postIncident({
        title: "CORRELATED ATTACK DETECTED",
        description: JSON.stringify(incident.details)
      }).catch(console.error);

      return incident;
    }
    return null;
  }

  function updateSystemHealth() {
    systemHealth.cpu += (Math.random() - 0.5) * 5;
    systemHealth.memory += (Math.random() - 0.5) * 4;
    systemHealth.cpu = Math.max(5, Math.min(95, systemHealth.cpu));
    systemHealth.memory = Math.max(10, Math.min(95, systemHealth.memory));
    systemHealth.load = (systemHealth.cpu + systemHealth.memory) / 2;
    return systemHealth;
  }

  function getSystemHealth() {
    return systemHealth;
  }

  function getIncidents() {
    return incidents;
  }

  return {
    generateEvent,
    updateThreat,
    getThreat,
    getMetrics,
    detectBruteForce,
    detectIncident,
    trackEvent,
    updateSystemHealth,
    getSystemHealth,
    getIncidents
  };
})();

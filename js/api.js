/*
 * API layer with demo-mode fallback.
 *
 * - Local run (localhost / 127.0.0.1 / file://): talks to the FastAPI backend.
 *   If the backend cannot be reached (network error or timeout), switches to
 *   demo mode for the rest of the session.
 * - Hosted run (e.g. GitHub Pages): no backend exists, so demo mode is used
 *   from the start without probing.
 * - Demo mode: an in-memory store that mirrors the backend contract
 *   (same routes semantics, same MITRE mapping and playbooks, same
 *   exact-match search). Nothing is persisted; a banner tells the visitor.
 * - HTTP errors from a reachable backend (4xx/5xx) are NOT masked.
 */

export const API_BASE = "http://127.0.0.1:8001";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", ""];
const PROBE_TIMEOUT_MS = 1500;
const MAX_STORED = 500;

let demoMode = !LOCAL_HOSTS.includes(window.location.hostname);
let bannerShown = false;

export function isDemoMode() {
  return demoMode;
}

function showDemoBanner() {
  if (bannerShown) return;
  bannerShown = true;
  const render = () => {
    if (document.getElementById("demo-banner")) return;
    const bar = document.createElement("div");
    bar.id = "demo-banner";
    bar.setAttribute("role", "status");
    bar.style.cssText =
      "position:sticky;top:0;z-index:10000;padding:.5rem 1rem;text-align:center;" +
      "background:#a15c07;color:#fff;font:600 .85rem system-ui,sans-serif;";
    bar.textContent =
      "DEMO MODE: simulated data, no backend connected. Nothing is saved or sent. " +
      "Run the project locally to use the real FastAPI backend.";
    document.body.prepend(bar);
  };
  if (document.body) render();
  else window.addEventListener("DOMContentLoaded", render, { once: true });
}

function enterDemoMode(reason) {
  if (!demoMode) console.warn(`Backend unreachable, switching to demo mode (${reason}).`);
  demoMode = true;
  showDemoBanner();
}

/* ------------------------------------------------------------------ */
/* Demo data: copies of backend/mitre_mapping.py and backend/playbooks.py */
/* ------------------------------------------------------------------ */

const MITRE_MAPPING = {
  BRUTE_FORCE: "T1110",
  CORRELATED_ATTACK: "T1078",
  SUSPICIOUS_ACTIVITY: "T1059",
  INTRUSION_ATTEMPT: "T1190",
  MULTIPLE_LOGIN: "T1110.001"
};

const PLAYBOOKS = {
  "T1110": [
    "Identify all source IP addresses associated with the brute force activity.",
    "Temporarily block malicious IP addresses on perimeter firewalls and VPN gateways.",
    "Review authentication logs to identify compromised or targeted user accounts.",
    "Force password resets for affected accounts and enable MFA if not already configured.",
    "Document the attack timeline and escalate to Incident Response if successful authentication is detected."
  ],
  "T1110.001": [
    "Review authentication failures to determine the scope of the password guessing campaign.",
    "Apply account lockout policies or adaptive authentication controls.",
    "Block offending IP addresses and monitor for additional attempts from new sources.",
    "Verify whether any successful logins occurred after repeated failures.",
    "Notify affected users and require credential rotation if compromise is suspected."
  ],
  "T1078": [
    "Determine which valid account was used and verify whether the login was authorized.",
    "Review recent authentication history, privilege changes, and lateral movement indicators.",
    "Disable or isolate compromised accounts pending investigation.",
    "Collect endpoint and server artifacts associated with the authenticated session.",
    "Reset credentials and enforce MFA before restoring account access."
  ],
  "T1059": [
    "Capture command-line history and process execution logs from affected systems.",
    "Identify suspicious scripts or interpreters executed during the incident.",
    "Isolate impacted hosts to prevent further command execution.",
    "Acquire forensic evidence before terminating malicious processes when possible.",
    "Review persistence mechanisms and remove any unauthorized scheduled tasks or startup entries."
  ],
  "T1190": [
    "Identify the vulnerable public-facing application and determine the exploited entry point.",
    "Isolate or restrict external access to the affected service.",
    "Collect web server, WAF, and reverse proxy logs for forensic analysis.",
    "Apply the appropriate security patch or mitigation for the exploited vulnerability.",
    "Perform compromise assessment to identify persistence, web shells, or data exfiltration."
  ]
};

const store = { logs: [], alerts: [], incidents: [], seq: { logs: 0, alerts: 0, incidents: 0 } };

function nowIso(offsetSeconds = 0) {
  return new Date(Date.now() - offsetSeconds * 1000).toISOString();
}

function demoAddLog(data, ageSeconds = 0) {
  const log = { id: ++store.seq.logs, timestamp: nowIso(ageSeconds), ...data };
  store.logs.push(log);
  if (store.logs.length > MAX_STORED) store.logs.shift();
  return log;
}

function demoAddAlert(data, ageSeconds = 0) {
  const alert = {
    id: ++store.seq.alerts,
    timestamp: nowIso(ageSeconds),
    status: "open",
    mitre_technique_id: null,
    ...data
  };
  const technique = MITRE_MAPPING[data.rule_triggered];
  if (technique) alert.mitre_technique_id = technique;
  store.alerts.push(alert);
  if (store.alerts.length > MAX_STORED) store.alerts.shift();
  return alert;
}

function demoAddIncident(data, ageSeconds = 0) {
  const incident = {
    id: ++store.seq.incidents,
    created_at: nowIso(ageSeconds),
    status: "open",
    ...data
  };
  store.incidents.push(incident);
  if (store.incidents.length > MAX_STORED) store.incidents.shift();
  return incident;
}

function seedDemoData() {
  if (store.seq.logs > 0) return;
  const seed = [
    ["INFO", "system", "System scan running..."],
    ["INFO", "auth.log", "User session active"],
    ["WARNING", "auth.log", "Multiple login attempts"],
    ["WARNING", "ids", "Suspicious activity detected"],
    ["CRITICAL", "firewall", "Intrusion attempt blocked"]
  ];
  seed.forEach(([severity, source, message], i) =>
    demoAddLog({ severity, source, message, raw_data: "{}" }, (seed.length - i) * 30)
  );
  demoAddAlert({ rule_triggered: "MULTIPLE_LOGIN", severity: "WARNING", source_ip: "203.0.113.24" }, 240);
  demoAddAlert({ rule_triggered: "INTRUSION_ATTEMPT", severity: "CRITICAL", source_ip: "198.51.100.77" }, 150);
  demoAddAlert({ rule_triggered: "BRUTE_FORCE", severity: "CRITICAL", source_ip: "203.0.113.24" }, 60);
  demoAddIncident({
    title: "CORRELATED ATTACK DETECTED",
    description: "Seed example: repeated failed logins followed by a blocked intrusion attempt."
  }, 90);
}

function page(items, params) {
  const offset = params.offset ?? 0;
  const limit = params.limit ?? 50;
  return items.slice().reverse().slice(offset, offset + limit);
}

/* Mirrors backend/routers/logs.py search_logs: AND-separated field:value,
   exact (case-sensitive) match on source / level / message. */
function demoSearch(q, limit) {
  let results = store.logs.slice();
  q.split("AND").forEach(part => {
    const item = part.trim();
    if (!item.includes(":")) return;
    const idx = item.indexOf(":");
    const field = item.slice(0, idx).trim().toLowerCase();
    const value = item.slice(idx + 1).trim();
    if (!value) return;
    if (field === "source") results = results.filter(l => l.source === value);
    else if (field === "level") results = results.filter(l => l.severity === value);
    else if (field === "message") results = results.filter(l => l.message === value);
  });
  return results.reverse().slice(0, limit);
}

function demoRequest(endpoint, options) {
  seedDemoData();
  const method = (options.method || "GET").toUpperCase();
  const url = new URL(endpoint, "http://demo.local");
  const path = url.pathname.replace(/\/+$/, "");
  const q = url.searchParams;
  const params = {
    limit: q.has("limit") ? Number(q.get("limit")) : undefined,
    offset: q.has("offset") ? Number(q.get("offset")) : undefined
  };
  const body = options.body ? JSON.parse(options.body) : {};

  if (path === "/logs/search") {
    return demoSearch(q.get("q") || "", params.limit ?? 50);
  }
  if (path === "/logs") {
    if (method === "POST") return demoAddLog(body);
    const sev = q.get("severity");
    return page(sev ? store.logs.filter(l => l.severity === sev) : store.logs, params);
  }
  if (path === "/alerts") {
    if (method === "POST") return demoAddAlert(body);
    let items = store.alerts;
    if (q.get("status")) items = items.filter(a => a.status === q.get("status"));
    if (q.get("mitre_id")) items = items.filter(a => a.mitre_technique_id === q.get("mitre_id"));
    return page(items, params);
  }
  if (path.startsWith("/alerts/playbook/")) {
    const id = decodeURIComponent(path.slice("/alerts/playbook/".length));
    if (!PLAYBOOKS[id]) throw new Error("HTTP 404 - Playbook not found");
    return { technique_id: id, steps: PLAYBOOKS[id] };
  }
  if (path === "/incidents") {
    if (method === "POST") return demoAddIncident(body);
    const items = q.get("status") ? store.incidents.filter(i => i.status === q.get("status")) : store.incidents;
    return page(items, params);
  }
  const m = path.match(/^\/incidents\/(\d+)$/);
  if (m && method === "PATCH") {
    const incident = store.incidents.find(i => i.id === Number(m[1]));
    if (!incident) throw new Error("HTTP 404 - Incident not found");
    incident.status = body.status;
    return incident;
  }
  throw new Error(`HTTP 404 - Not found (demo): ${method} ${path}`);
}

const EXPORT_COLUMNS = {
  logs: ["id", "timestamp", "severity", "source", "message"],
  alerts: ["id", "timestamp", "rule_triggered", "severity", "source_ip", "mitre_technique_id", "status"],
  incidents: ["id", "created_at", "title", "description", "status"]
};

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection (=, +, -, @ at the start of a cell).
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/* Demo-mode equivalent of GET /export/{resource}/{json|csv}: builds the file
   in the browser from the in-memory store and triggers a download. */
export function exportDemoData(resource, format) {
  const columns = EXPORT_COLUMNS[resource];
  if (!columns || !["json", "csv"].includes(format)) {
    throw new Error(`Unsupported export: ${resource}/${format}`);
  }
  seedDemoData();
  const rows = store[resource].map(item =>
    Object.fromEntries(columns.map(c => [c, item[c] ?? null]))
  );
  let content;
  let type;
  if (format === "json") {
    content = JSON.stringify(rows, null, 2);
    type = "application/json";
  } else {
    content = [columns.join(","), ...rows.map(r => columns.map(c => csvCell(r[c])).join(","))].join("\n");
    type = "text/csv";
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${resource}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------------ */
/* Transport                                                            */
/* ------------------------------------------------------------------ */

async function request(endpoint, options = {}) {
  if (demoMode) {
    showDemoBanner();
    return structuredClone(demoRequest(endpoint, options));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      signal: controller.signal
    });
  } catch (error) {
    // Network failure or timeout only: backend is not there.
    enterDemoMode(error.name === "AbortError" ? "timeout" : error.message);
    return structuredClone(demoRequest(endpoint, options));
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} - ${response.statusText}`);
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
  return response.json();
}

/* ------------------------------------------------------------------ */
/* Public API (unchanged signatures)                                    */
/* ------------------------------------------------------------------ */

export async function postLog(logData) {
  return request("/logs/", {
    method: "POST",
    body: JSON.stringify(logData)
  });
}

export async function getLogs(params = {}) {
  const query = new URLSearchParams();
  if (params.severity) query.append("severity", params.severity);
  if (params.limit !== undefined) query.append("limit", params.limit);
  if (params.offset !== undefined) query.append("offset", params.offset);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/logs/${suffix}`);
}

export async function postAlert(alertData) {
  return request("/alerts/", {
    method: "POST",
    body: JSON.stringify(alertData)
  });
}

export async function getAlerts(params = {}) {
  const query = new URLSearchParams();
  if (params.status) query.append("status", params.status);
  if (params.mitre_id) query.append("mitre_id", params.mitre_id);
  if (params.limit !== undefined) query.append("limit", params.limit);
  if (params.offset !== undefined) query.append("offset", params.offset);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/alerts/${suffix}`);
}

export async function postIncident(incidentData) {
  return request("/incidents/", {
    method: "POST",
    body: JSON.stringify(incidentData)
  });
}

export async function getIncidents(params = {}) {
  const query = new URLSearchParams();
  if (params.status) query.append("status", params.status);
  if (params.limit !== undefined) query.append("limit", params.limit);
  if (params.offset !== undefined) query.append("offset", params.offset);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/incidents/${suffix}`);
}

export async function patchIncidentStatus(id, status) {
  // No trailing slash: the backend route is /incidents/{id}. A trailing slash
  // triggers a 307 redirect, which browsers can block on cross-origin PATCH.
  return request(`/incidents/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
}

export async function searchLogs(query) {
  const params = new URLSearchParams({
    q: query,
    limit: 20
  });
  return request(`/logs/search?${params.toString()}`);
}

export async function getPlaybook(techniqueId) {
  return request(`/alerts/playbook/${encodeURIComponent(techniqueId)}`);
}

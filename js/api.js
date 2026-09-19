const API_BASE = "http://127.0.0.1:8001";

async function request(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      ...options
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} - ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
}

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
  return request(`/incidents/${id}/`, {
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

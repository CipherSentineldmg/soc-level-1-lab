# Architecture

The lab is a small SIEM split into a browser front end and a FastAPI back end.
A browser-side engine simulates a stream of security events; the API stores
them, maps alerts to MITRE ATT&CK and serves investigation playbooks.

```mermaid
flowchart LR
  subgraph Browser
    E[engine.js<br/>event simulation + rules] -->|postLog / postAlert / postIncident| A[api.js]
    A --> U[ui.js<br/>dashboard rendering]
    A --> C[chart.js<br/>threat timeline]
    T[threatIntel.js<br/>OTX pulses + MITRE names] --> U
  end
  A -- "backend reachable" --> B
  A -. "no backend (GitHub Pages)" .-> D[(In-memory demo store)]
  subgraph FastAPI backend :8001
    B[routers: logs, alerts,<br/>incidents, export] --> M[mitre_mapping.py<br/>playbooks.py]
    B --> S[(SQLite siem.db)]
    P[/api/threat-intel/pulses/] --> O[(AlienVault OTX)]
  end
  T --> P
```

## Data flow

1. `engine.js` generates INFO / WARNING / CRITICAL events and applies two rules:
   five warnings raise a `BRUTE_FORCE` alert; warnings plus a critical event
   raise a correlated incident.
2. Every log, alert and incident goes through `api.js`.
3. On the server, `routers/alerts.py` looks up the MITRE technique for the
   triggered rule (`mitre_mapping.py`) and stores it with the alert.
4. The dashboard lists alerts with their technique; clicking one loads the
   matching playbook from `playbooks.py`.
5. Logs can be searched with `source:<x> AND level:<y>` (exact match) and
   exported as JSON or CSV.

## Demo mode

`api.js` decides where requests go:

- Hosted on a non-local domain: demo mode from the start, no network call.
- Local: it tries the backend for 1.5 s; a network error or timeout switches
  to demo mode. HTTP errors from a running backend are not hidden.
- Demo mode uses an in-memory store that mirrors the backend contract (same
  MITRE mapping, playbooks and search semantics). Nothing is saved, and a
  banner says so. Exports are generated in the browser.

## Detection rule to MITRE ATT&CK mapping

| Rule | Technique |
|------|-----------|
| BRUTE_FORCE | T1110 Brute Force |
| MULTIPLE_LOGIN | T1110.001 Password Guessing |
| CORRELATED_ATTACK | T1078 Valid Accounts |
| SUSPICIOUS_ACTIVITY | T1059 Command and Scripting Interpreter |
| INTRUSION_ATTEMPT | T1190 Exploit Public-Facing Application |

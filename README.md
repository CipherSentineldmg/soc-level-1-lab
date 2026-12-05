# SOC Level 1 Lab

A mini-SIEM I built to learn how a Security Operations Center works from the inside. Events come in, detection rules fire, alerts are mapped to MITRE ATT&CK, and each alert comes with an investigation playbook.

**Live demo:** https://ciphersentineldmg.github.io/soc-level-1-lab/ (runs in demo mode: simulated data, no backend)

> The data is simulated. This is a learning project, not a production SIEM.

## What it does

- **Event simulation** in the browser: INFO / WARNING / CRITICAL events with a live threat level.
- **Detection rules**: five warnings raise a `BRUTE_FORCE` alert; warnings plus a critical event raise a correlated incident.
- **MITRE ATT&CK mapping** on every alert (T1110, T1110.001, T1078, T1059, T1190).
- **Response playbooks**: five steps per technique, one click from the alert.
- **Log search** with `source:firewall AND level:CRITICAL` (exact match on `source`, `level`, `message`).
- **Threat intelligence**: pulses from AlienVault OTX, proxied by the backend so the API key stays server-side.
- **Incident tracking**: correlated incidents are stored by the API, which also supports status changes (`PATCH`). The dashboard does not have a close button yet.
- **Export** of logs, alerts and incidents as JSON or CSV.
- **Demo mode**: with no backend, the dashboard falls back to an in-memory store and says so in a banner.

## Stack

| Layer | Tech |
|-------|------|
| Backend | Python, FastAPI, SQLAlchemy, SQLite |
| Frontend | Vanilla JavaScript (ES modules), HTML, CSS |
| Charts | Chart.js (loaded from a CDN) |
| Threat intel | AlienVault OTX API |

## Run it locally

You need Python 3.10+.

```bash
# 1. Backend (port 8001)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # optional: add OTX_API_KEY for live threat-intel pulses
uvicorn main:app --port 8001

# 2. Frontend (port 8000), from the repository root, in a second terminal
python -m http.server 8000
```

Open http://localhost:8000/projects/soc-lab/index.html. If the backend is not running, the page switches to demo mode and shows a banner.

Without an `OTX_API_KEY`, the threat-intel panel shows clearly labelled sample entries instead of live pulses.

## API

| Method | Route | Purpose |
|--------|-------|---------|
| GET, POST | `/logs/` | List (filter by `severity`) or create logs |
| GET | `/logs/search?q=` | Search with the query syntax above |
| GET, POST | `/alerts/` | List (filter by `status`, `mitre_id`) or create alerts |
| GET | `/alerts/playbook/{technique_id}` | Playbook steps for a technique |
| GET, POST | `/incidents/` | List or create incidents |
| PATCH | `/incidents/{id}` | Change an incident status |
| GET | `/export/{logs,alerts,incidents}/{json,csv}` | Download data |
| GET | `/api/threat-intel/pulses` | OTX pulses (needs `OTX_API_KEY`) |

Interactive docs once the backend runs: http://127.0.0.1:8001/docs

## Project layout

```
backend/        FastAPI app, models, MITRE mapping, playbooks, routers
css/            Dashboard and portfolio styles
js/             engine, api (with demo mode), ui, chart, threat intel
projects/       soc-lab dashboard
docs/           Architecture and development log
index.html      Portfolio landing page
```

More detail in [docs/architecture.md](docs/architecture.md). The build history is in [docs/PROJECT_PROGRESS.md](docs/PROJECT_PROGRESS.md) and [docs/development-log/](docs/development-log/).

## Known limitations

- Events are generated in the browser. The brute-force alert uses a placeholder source IP (`0.0.0.0`) because no real traffic is analysed.
- No authentication on the API. Run it locally only.
- Demo mode keeps data in memory and loses it on reload.
- Only one detection rule and one correlation rule are implemented so far.

## Author

Charles Arsenault-Patry, working toward a SOC Level 1 role and then Purple Team.
Contact: charles.soc@proton.me

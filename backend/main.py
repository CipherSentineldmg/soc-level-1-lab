from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from routers import logs, alerts, incidents, export
from database import engine
from models import Base
import requests
import os
from dotenv import load_dotenv

load_dotenv()

Base.metadata.create_all(bind=engine)

OTX_API_KEY = os.getenv("OTX_API_KEY")
OTX_BASE_URL = "https://otx.alienvault.com/api/v1"

app = FastAPI(
    title="SOC Level 1 Backend",
    version="0.6.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8000", "http://127.0.0.1:8000"],
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["*"],
)

app.include_router(logs.router)
app.include_router(alerts.router)
app.include_router(incidents.router)
app.include_router(export.router)

@app.get("/")
def root():
    return {"message": "SOC Backend Online", "version": "0.6.0"}

@app.get("/api/threat-intel/pulses")
def get_pulses(limit: int = 5):
    if not OTX_API_KEY:
        raise HTTPException(status_code=500, detail="OTX_API_KEY not configured")
    headers = {"X-OTX-API-KEY": OTX_API_KEY}
    params = {"limit": limit}
    try:
        res = requests.get(
            f"{OTX_BASE_URL}/pulses/subscribed",
            headers=headers,
            params=params,
            timeout=10
        )
        res.raise_for_status()
        raw = res.json()
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=502, detail=f"OTX request failed: {str(e)}")
    simplified = []
    for pulse in raw.get("results", []):
        simplified.append({
            "name": pulse.get("name", "Unnamed campaign"),
            "description": (pulse.get("description") or "")[:280],
            "created": pulse.get("created"),
            "adversary": pulse.get("adversary") or "Unknown",
            "tags": pulse.get("tags", [])[:6],
            "malware_families": pulse.get("malware_families", []),
            "attack_ids": pulse.get("attack_ids", [])[:8],
            "targeted_countries": pulse.get("targeted_countries", []),
            "references": pulse.get("references", [])[:2],
            "indicator_count": len(pulse.get("indicators", []))
        })
    return {"count": len(simplified), "pulses": simplified}

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Alert
from schemas import AlertCreate, AlertResponse
from mitre_mapping import get_mitre
from playbooks import get_playbook

router = APIRouter(prefix="/alerts", tags=["Alerts"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/", response_model=AlertResponse)
def create_alert(alert: AlertCreate, db: Session = Depends(get_db)):
    alert_data = alert.model_dump()
    mitre = get_mitre(alert.rule_triggered)
    if mitre is not None:
        alert_data["mitre_technique_id"] = mitre["technique_id"]
    db_alert = Alert(**alert_data)
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

@router.get("/", response_model=list[AlertResponse])
def get_alerts(
    status: Optional[str] = None,
    mitre_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    query = db.query(Alert)
    if status:
        query = query.filter(Alert.status == status)
    if mitre_id:
        query = query.filter(Alert.mitre_technique_id == mitre_id)
    alerts = (
        query.order_by(Alert.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return alerts

@router.get("/playbook/{technique_id}")
def get_alert_playbook(technique_id: str):
    steps = get_playbook(technique_id)
    if steps is None:
        raise HTTPException(
            status_code=404,
            detail="Playbook not found"
        )
    return {
        "technique_id": technique_id,
        "steps": steps
    }

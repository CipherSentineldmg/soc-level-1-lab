from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Incident
from schemas import IncidentCreate, IncidentResponse

router = APIRouter(prefix="/incidents", tags=["Incidents"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class IncidentStatusUpdate(BaseModel):
    status: str

@router.post("/", response_model=IncidentResponse)
def create_incident(incident: IncidentCreate, db: Session = Depends(get_db)):
    db_incident = Incident(**incident.model_dump())
    db.add(db_incident)
    db.commit()
    db.refresh(db_incident)
    return db_incident

@router.get("/", response_model=list[IncidentResponse])
def get_incidents(
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    query = db.query(Incident)
    if status:
        query = query.filter(Incident.status == status)
    incidents = (
        query.order_by(Incident.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return incidents

@router.patch("/{id}", response_model=IncidentResponse)
def update_incident_status(
    id: int,
    update: IncidentStatusUpdate,
    db: Session = Depends(get_db),
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    incident.status = update.status
    db.commit()
    db.refresh(incident)
    return incident

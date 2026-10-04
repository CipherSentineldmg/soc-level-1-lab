import csv
import io

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Log, Alert, Incident

router = APIRouter(prefix="/export", tags=["Export"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _csv_response(rows, headers, filename):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    writer.writerows(rows)
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/logs/json")
def export_logs_json(db: Session = Depends(get_db)):
    logs = db.query(Log).limit(1000).all()
    return [
        {"id": log.id, "timestamp": log.timestamp, "severity": log.severity,
         "source": log.source, "message": log.message}
        for log in logs
    ]


@router.get("/logs/csv")
def export_logs_csv(db: Session = Depends(get_db)):
    logs = db.query(Log).limit(1000).all()
    headers = ["id", "timestamp", "severity", "source", "message"]
    rows = [[log.id, log.timestamp, log.severity, log.source, log.message]
            for log in logs]
    return _csv_response(rows, headers, "logs.csv")


@router.get("/alerts/json")
def export_alerts_json(db: Session = Depends(get_db)):
    alerts = db.query(Alert).all()
    return [
        {"id": a.id, "timestamp": a.timestamp, "rule_triggered": a.rule_triggered,
         "severity": a.severity, "source_ip": a.source_ip,
         "mitre_technique_id": a.mitre_technique_id, "status": a.status}
        for a in alerts
    ]


@router.get("/alerts/csv")
def export_alerts_csv(db: Session = Depends(get_db)):
    alerts = db.query(Alert).all()
    headers = ["id", "timestamp", "rule_triggered", "severity",
               "source_ip", "mitre_technique_id", "status"]
    rows = [[a.id, a.timestamp, a.rule_triggered, a.severity,
             a.source_ip, a.mitre_technique_id, a.status]
            for a in alerts]
    return _csv_response(rows, headers, "alerts.csv")


@router.get("/incidents/json")
def export_incidents_json(db: Session = Depends(get_db)):
    incidents = db.query(Incident).all()
    return [
        {"id": i.id, "created_at": i.created_at, "title": i.title,
         "description": i.description, "status": i.status}
        for i in incidents
    ]


@router.get("/incidents/csv")
def export_incidents_csv(db: Session = Depends(get_db)):
    incidents = db.query(Incident).all()
    headers = ["id", "created_at", "title", "description", "status"]
    rows = [[i.id, i.created_at, i.title, i.description, i.status]
            for i in incidents]
    return _csv_response(rows, headers, "incidents.csv")

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Log
from schemas import LogCreate, LogResponse

router = APIRouter(prefix="/logs", tags=["Logs"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=LogResponse)
def create_log(log: LogCreate, db: Session = Depends(get_db)):
    db_log = Log(**log.model_dump())
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return db_log


@router.get("/", response_model=list[LogResponse])
def get_logs(
    severity: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    query = db.query(Log)
    if severity:
        query = query.filter(Log.severity == severity)
    logs = (
        query.order_by(Log.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return logs


@router.get("/search", response_model=list[LogResponse])
def search_logs(
    q: str = Query(...),
    limit: int = 50,
    db: Session = Depends(get_db),
):
    query = db.query(Log)
    filters = q.split("AND")
    for filter_item in filters:
        filter_item = filter_item.strip()
        if ":" not in filter_item:
            continue
        field, value = filter_item.split(":", 1)
        field = field.strip().lower()
        value = value.strip()
        if not value:
            continue
        if field == "source":
            query = query.filter(Log.source == value)
        elif field == "level":
            query = query.filter(Log.severity == value)
        elif field == "message":
            query = query.filter(Log.message == value)
    logs = (
        query.order_by(Log.id.desc())
        .limit(limit)
        .all()
    )
    return logs

from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class LogCreate(BaseModel):
    severity: str
    source: str
    message: str
    raw_data: str

class LogResponse(LogCreate):
    id: int
    timestamp: datetime
    class Config:
        from_attributes = True

class AlertCreate(BaseModel):
    rule_triggered: str
    severity: str
    source_ip: str
    mitre_technique_id: Optional[str] = None

class AlertResponse(AlertCreate):
    id: int
    timestamp: datetime
    status: str
    class Config:
        from_attributes = True

class IncidentCreate(BaseModel):
    title: str
    description: str

class IncidentResponse(IncidentCreate):
    id: int
    created_at: datetime
    status: str
    class Config:
        from_attributes = True

from sqlalchemy import Column, Integer, String, DateTime, Text
from database import Base
from datetime import datetime

class Log(Base):
    __tablename__ = "logs"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    severity = Column(String)
    source = Column(String)
    message = Column(Text)
    raw_data = Column(Text)

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    rule_triggered = Column(String)
    severity = Column(String)
    source_ip = Column(String)
    mitre_technique_id = Column(String, nullable=True)
    status = Column(String, default="open")

class Incident(Base):
    __tablename__ = "incidents"
    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    title = Column(String)
    description = Column(Text)
    status = Column(String, default="open")
    playbook_id = Column(String, nullable=True)

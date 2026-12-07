from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from app.core.db import Base


class Ticket(Base):
    __tablename__ = "tickets"
    id = Column(Integer, primary_key=True)
    customer_id = Column(Integer, ForeignKey("users.id"))
    subject = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    category = Column(String(50))
    sentiment = Column(String(20))
    sentiment_score = Column(Float)
    priority = Column(String(20), default="low")
    status = Column(String(20), default="open")
    assigned_agent_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    first_response_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
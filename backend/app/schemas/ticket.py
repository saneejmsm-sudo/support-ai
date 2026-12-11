from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class TicketCreate(BaseModel):
    subject: str
    body: str


class TicketUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    assigned_agent_id: Optional[int] = None


class TicketOut(BaseModel):
    id: int
    customer_id: Optional[int]
    subject: str
    body: str
    category: Optional[str]
    sentiment: Optional[str]
    sentiment_score: Optional[float]
    priority: str
    status: str
    assigned_agent_id: Optional[int]
    created_at: datetime
    first_response_at: Optional[datetime]
    resolved_at: Optional[datetime]

    model_config = {"from_attributes": True}

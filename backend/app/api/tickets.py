from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.auth import get_current_user, require_role
from app.core.db import get_db
from app.models import Ticket, User
from app.schemas.ticket import TicketCreate, TicketOut, TicketUpdate
from app.services.pipeline import process_ticket

router = APIRouter(prefix="/tickets", tags=["tickets"])

STATUSES = {"open", "in_progress", "resolved", "closed"}
PRIORITIES = {"low", "medium", "high", "critical"}


@router.post("", response_model=TicketOut, status_code=201)
def create_ticket(
    data: TicketCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ticket = Ticket(customer_id=user.id, subject=data.subject, body=data.body)
    process_ticket(db, ticket)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("", response_model=List[TicketOut])
def list_tickets(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Ticket)
    if user.role == "customer":
        query = query.filter(Ticket.customer_id == user.id)
    if status:
        query = query.filter(Ticket.status == status)
    return query.order_by(Ticket.created_at.desc()).all()


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ticket = db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if user.role == "customer" and ticket.customer_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed")
    return ticket


@router.patch("/{ticket_id}", response_model=TicketOut)
def update_ticket(
    ticket_id: int,
    data: TicketUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("agent", "admin")),
):
    ticket = db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    changes = data.model_dump(exclude_unset=True)
    if "status" in changes and changes["status"] not in STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of {sorted(STATUSES)}")
    if "priority" in changes and changes["priority"] not in PRIORITIES:
        raise HTTPException(status_code=400, detail=f"priority must be one of {sorted(PRIORITIES)}")

    for field, value in changes.items():
        setattr(ticket, field, value)

    if ticket.first_response_at is None:
        ticket.first_response_at = datetime.utcnow()
    if changes.get("status") == "resolved":
        ticket.resolved_at = datetime.utcnow()

    db.commit()
    db.refresh(ticket)
    return ticket

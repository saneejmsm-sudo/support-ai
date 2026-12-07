import json
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.core.db import get_db
from app.core.redis_client import redis_client
from app.models import Ticket, User

router = APIRouter(prefix="/analytics", tags=["analytics"])
CACHE_SECONDS = 60


def _label(value):
    return getattr(value, "value", str(value))


def _count_by(db: Session, column):
    rows = db.query(column, func.count(Ticket.id)).group_by(column).all()
    return {_label(k): v for k, v in rows}


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    key = "analytics:summary"
    cached = redis_client.get(key)
    if cached:
        return json.loads(cached)

    avg_seconds = (
        db.query(func.avg(func.extract("epoch", Ticket.first_response_at - Ticket.created_at)))
        .filter(Ticket.first_response_at.isnot(None))
        .scalar()
    )
    per_day = (
        db.query(func.date(Ticket.created_at), func.count(Ticket.id))
        .group_by(func.date(Ticket.created_at))
        .order_by(func.date(Ticket.created_at))
        .all()
    )
    workload = (
        db.query(Ticket.assigned_agent_id, func.count(Ticket.id))
        .filter(Ticket.status == "open")
        .group_by(Ticket.assigned_agent_id)
        .all()
    )

    data = {
        "total_tickets": db.query(func.count(Ticket.id)).scalar(),
        "by_category": _count_by(db, Ticket.category),
        "by_priority": _count_by(db, Ticket.priority),
        "by_sentiment": _count_by(db, Ticket.sentiment),
        "by_status": _count_by(db, Ticket.status),
        "avg_first_response_minutes": round(float(avg_seconds) / 60, 1) if avg_seconds else None,
        "tickets_per_day": [{"date": str(d), "count": c} for d, c in per_day],
        "agent_workload": [{"agent_id": a, "open_tickets": c} for a, c in workload],
    }
    redis_client.setex(key, CACHE_SECONDS, json.dumps(data))
    return data
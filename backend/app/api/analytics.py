from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.api.auth import require_role
from app.core.db import get_db
from app.core.redis_client import redis_client
from app.models import Ticket, User

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _rows(query):
    return [{"name": str(name) if name is not None else "unclassified", "count": n}
            for name, n in query]


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("agent", "admin")),
):
    total = db.query(func.count(Ticket.id)).scalar() or 0
    by_category = _rows(db.query(Ticket.category, func.count(Ticket.id)).group_by(Ticket.category))
    by_priority = _rows(db.query(Ticket.priority, func.count(Ticket.id)).group_by(Ticket.priority))
    by_sentiment = _rows(db.query(Ticket.sentiment, func.count(Ticket.id)).group_by(Ticket.sentiment))
    by_status = _rows(db.query(Ticket.status, func.count(Ticket.id)).group_by(Ticket.status))
    per_day = _rows(
        db.query(func.date(Ticket.created_at), func.count(Ticket.id))
        .group_by(func.date(Ticket.created_at))
        .order_by(func.date(Ticket.created_at))
    )
    avg_first = db.query(
        func.avg(func.extract("epoch", Ticket.first_response_at - Ticket.created_at))
    ).scalar()
    avg_resolve = db.query(
        func.avg(func.extract("epoch", Ticket.resolved_at - Ticket.created_at))
    ).scalar()
    workload = _rows(
        db.query(Ticket.assigned_agent_id, func.count(Ticket.id))
        .filter(Ticket.status.in_(["open", "in_progress"]))
        .group_by(Ticket.assigned_agent_id)
    )

    day_rows = (
        db.query(func.date(Ticket.created_at), Ticket.status, func.count(Ticket.id))
        .group_by(func.date(Ticket.created_at), Ticket.status)
        .order_by(func.date(Ticket.created_at))
        .all()
    )
    by_day = {}
    for day, status, n in day_rows:
        by_day.setdefault(str(day), {})[status] = n
    per_day_status = [{"day": d, **v} for d, v in by_day.items()]
    chats = int(redis_client.get("stats:chat_total") or 0)
    escalated = int(redis_client.get("stats:chat_escalated") or 0)
    deflection = round((chats - escalated) / chats * 100, 1) if chats else None

    return {
        "total_tickets": total,
        "by_category": by_category,
        "by_priority": by_priority,
        "by_sentiment": by_sentiment,
        "by_status": by_status,
        "tickets_per_day": per_day,
        "avg_first_response_minutes": round(avg_first / 60, 1) if avg_first else None,
        "avg_resolution_minutes": round(avg_resolve / 60, 1) if avg_resolve else None,
        "agent_workload": workload,
        "per_day_status": per_day_status,
        "chat_total": chats,
        "chat_escalated": escalated,
        "bot_deflection_percent": deflection,
    }


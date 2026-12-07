from typing import Optional
from sqlalchemy.orm import Session
from app.models import Agent, Ticket


def current_load(db: Session, agent_id: int) -> int:
    return (
        db.query(Ticket)
        .filter(
            Ticket.assigned_agent_id == agent_id,
            Ticket.status.in_(["open", "in_progress"]),
        )
        .count()
    )


def assign_agent(db: Session, category: str) -> Optional[int]:
    agents = db.query(Agent).filter(Agent.is_available.is_(True)).all()
    with_load = [(a, current_load(db, a.user_id)) for a in agents]
    free = [(a, load) for a, load in with_load if load < a.max_load]

    skilled = [(a, load) for a, load in free if category in (a.skills or [])]
    pool = skilled or free  # fall back to any free agent
    if not pool:
        return None
    best_agent, _ = min(pool, key=lambda pair: pair[1])
    return best_agent.user_id
from sqlalchemy.orm import Session
from app.models import Ticket
from app.services.assignment import assign_agent
from app.services.nlp import analyze_sentiment, classify_category
from app.services.priority import detect_priority


def process_ticket(db: Session, ticket: Ticket) -> Ticket:
    text = f"{ticket.subject}. {ticket.body}"
    ticket.category = classify_category(text)
    ticket.sentiment, ticket.sentiment_score = analyze_sentiment(text)
    ticket.priority = detect_priority(ticket.category, ticket.sentiment_score, text)
    ticket.assigned_agent_id = assign_agent(db, ticket.category)
    return ticket
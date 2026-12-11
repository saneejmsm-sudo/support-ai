from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import Ticket, User
from app.services import kb
from app.services.pipeline import process_ticket

HUMAN_WORDS = ["human", "agent", "real person", "representative",
               "speak to someone", "talk to someone", "supervisor"]

SYSTEM_PROMPT = (
    "You are a customer support assistant. Answer the customer's question "
    "using ONLY the context provided. Be brief and friendly. If the context "
    "does not contain the answer, say you don't know."
)


def wants_human(message: str) -> bool:
    text = message.lower()
    return any(word in text for word in HUMAN_WORDS)


def generate_answer(question: str, chunks: list[dict]) -> str:
    if not settings.anthropic_api_key:
        return chunks[0]["text"]
    context = "\n\n".join(f"[{c['title']}] {c['text']}" for c in chunks)
    try:
        import anthropic
        client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        resp = client.messages.create(
            model="claude-sonnet-5-5",
            max_tokens=400,
            system=SYSTEM_PROMPT,
            messages=[{
                "role": "user",
                "content": f"Context:\n{context}\n\nQuestion: {question}",
            }],
        )
        return resp.content[0].text
    except Exception:
        return chunks[0]["text"]  # fall back to the plain article text


def escalate(db: Session, user: User, message: str) -> Ticket:
    ticket = Ticket(customer_id=user.id, subject=message[:80], body=message)
    process_ticket(db, ticket)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


def answer_message(db: Session, user: User, message: str) -> dict:
    if wants_human(message):
        ticket = escalate(db, user, message)
        return {
            "answer": "I've passed your request to our support team. An agent will contact you soon.",
            "sources": [],
            "escalated": True,
            "ticket_id": ticket.id,
        }

    chunks = kb.search(db, message, k=3)
    relevant = [c for c in chunks if c["score"] >= settings.relevance_threshold]

    if not relevant:
        ticket = escalate(db, user, message)
        return {
            "answer": "I couldn't find an answer to that, so I've created a support ticket and an agent will follow up.",
            "sources": [],
            "escalated": True,
            "ticket_id": ticket.id,
        }

    return {
        "answer": generate_answer(message, relevant),
        "sources": sorted({c["title"] for c in relevant if c["score"] >= relevant[0]["score"] - 0.05}),
        "escalated": False,
        "ticket_id": None,
    }

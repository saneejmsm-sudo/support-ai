import redis
from fastapi import FastAPI, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.db import Base, engine, get_db
from app import models  # registers the models
from app.api import auth, tickets, kb, chat

with engine.begin() as conn:
    conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Support Platform")
app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(kb.router)
app.include_router(chat.router)
r = redis.from_url(settings.redis_url)


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    r.ping()
    return {"status": "ok", "database": "up", "redis": "up"}
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import ARRAY
from pgvector.sqlalchemy import Vector
from app.core.db import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="customer")  # customer / agent / admin


class Agent(Base):
    __tablename__ = "agents"
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    skills = Column(ARRAY(String), default=list)
    max_load = Column(Integer, default=5)
    is_available = Column(Boolean, default=True)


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


class KBArticle(Base):
    __tablename__ = "kb_articles"
    id = Column(Integer, primary_key=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)


class KBChunk(Base):
    __tablename__ = "kb_chunks"
    id = Column(Integer, primary_key=True)
    article_id = Column(Integer, ForeignKey("kb_articles.id"), nullable=False)
    chunk_text = Column(Text, nullable=False)
    embedding = Column(Vector(384))
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from pgvector.sqlalchemy import Vector
from app.core.db import Base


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
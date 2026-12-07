from sqlalchemy import Column, Integer, String, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import ARRAY
from app.core.db import Base


class Agent(Base):
    __tablename__ = "agents"
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    skills = Column(ARRAY(String), default=list)
    max_load = Column(Integer, default=5)
    is_available = Column(Boolean, default=True)
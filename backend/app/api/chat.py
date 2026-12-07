from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.api.auth import get_current_user
from app.core.db import get_db
from app.models import User
from app.services.chatbot import answer_message

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatIn(BaseModel):
    message: str


class ChatOut(BaseModel):
    answer: str
    sources: List[str]
    escalated: bool
    ticket_id: Optional[int]


@router.post("", response_model=ChatOut)
def chat(
    data: ChatIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return answer_message(db, user, data.message)
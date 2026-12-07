from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.api.auth import get_current_user, require_role
from app.core.db import get_db
from app.models import User
from app.services import kb

router = APIRouter(prefix="/kb", tags=["knowledge-base"])


class ArticleIn(BaseModel):
    title: str
    content: str
    category: Optional[str] = None


@router.post("/articles", status_code=201)
def create_article(
    data: ArticleIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    article = kb.add_article(db, data.title, data.content, data.category)
    return {"id": article.id, "title": article.title}


@router.get("/search")
def search_kb(
    q: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return kb.search(db, q)
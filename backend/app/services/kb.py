import hashlib
import json
from fastembed import TextEmbedding
from sqlalchemy.orm import Session
from app.core.redis_client import redis_client
from app.models import KBArticle, KBChunk

_model = None
CACHE_SECONDS = 300


def _get_model():
    global _model
    if _model is None:
        _model = TextEmbedding("BAAI/bge-small-en-v1.5")  # 384 dimensions
    return _model


def embed(texts: list[str]) -> list[list[float]]:
    return [v.tolist() for v in _get_model().embed(texts)]


def chunk_text(text: str, size: int = 300, overlap: int = 50) -> list[str]:
    words = text.split()
    if len(words) <= size:
        return [text]
    chunks, start = [], 0
    while start < len(words):
        chunks.append(" ".join(words[start:start + size]))
        start += size - overlap
    return chunks


def clear_search_cache() -> None:
    for key in redis_client.scan_iter("kb:search:*"):
        redis_client.delete(key)


def add_article(db: Session, title: str, content: str, category: str | None) -> KBArticle:
    article = KBArticle(title=title, content=content, category=category)
    db.add(article)
    db.flush()
    chunks = chunk_text(f"{title}. {content}")
    for text, vector in zip(chunks, embed(chunks)):
        db.add(KBChunk(article_id=article.id, chunk_text=text, embedding=vector))
    db.commit()
    db.refresh(article)
    clear_search_cache()  # new article means old cached results are stale
    return article


def search(db: Session, query: str, k: int = 5) -> list[dict]:
    key = "kb:search:" + hashlib.md5(f"{k}:{query.strip().lower()}".encode()).hexdigest()
    cached = redis_client.get(key)
    if cached:
        return json.loads(cached)

    qvec = embed([query])[0]
    distance = KBChunk.embedding.cosine_distance(qvec).label("distance")
    rows = (
        db.query(KBChunk, KBArticle.title, distance)
        .join(KBArticle, KBArticle.id == KBChunk.article_id)
        .order_by(distance)
        .limit(k)
        .all()
    )
    result = [
        {
            "article_id": chunk.article_id,
            "title": title,
            "text": chunk.chunk_text,
            "score": round(1 - float(dist), 3),
        }
        for chunk, title, dist in rows
    ]
    redis_client.setex(key, CACHE_SECONDS, json.dumps(result))
    return result
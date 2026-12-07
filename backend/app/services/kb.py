from fastembed import TextEmbedding
from sqlalchemy.orm import Session
from app.models import KBArticle, KBChunk

_model = None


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


def add_article(db: Session, title: str, content: str, category: str | None) -> KBArticle:
    article = KBArticle(title=title, content=content, category=category)
    db.add(article)
    db.flush()
    chunks = chunk_text(f"{title}. {content}")
    for text, vector in zip(chunks, embed(chunks)):
        db.add(KBChunk(article_id=article.id, chunk_text=text, embedding=vector))
    db.commit()
    db.refresh(article)
    return article


def search(db: Session, query: str, k: int = 5) -> list[dict]:
    qvec = embed([query])[0]
    distance = KBChunk.embedding.cosine_distance(qvec).label("distance")
    rows = (
        db.query(KBChunk, KBArticle.title, distance)
        .join(KBArticle, KBArticle.id == KBChunk.article_id)
        .order_by(distance)
        .limit(k)
        .all()
    )
    return [
        {
            "article_id": chunk.article_id,
            "title": title,
            "text": chunk.chunk_text,
            "score": round(1 - float(dist), 3),
        }
        for chunk, title, dist in rows
    ]
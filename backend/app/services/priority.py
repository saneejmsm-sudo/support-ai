URGENT_WORDS = ["urgent", "asap", "immediately", "charged twice",
                "can't login", "cannot login", "outage", "emergency"]


def detect_priority(category: str, sentiment_score: float, text: str) -> str:
    text = text.lower()
    score = 0
    if sentiment_score < -0.6:
        score += 3
    elif sentiment_score < -0.2:
        score += 1
    if any(word in text for word in URGENT_WORDS):
        score += 2
    if category in ("billing", "account"):
        score += 2
    if score >= 6:
        return "critical"
    if score >= 4:
        return "high"
    if score >= 2:
        return "medium"
    return "low"

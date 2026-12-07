from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

_analyzer = SentimentIntensityAnalyzer()

CATEGORY_KEYWORDS = {
    "billing": ["charge", "charged", "refund", "invoice", "payment", "billing",
                "price", "subscription", "receipt", "overcharged"],
    "technical": ["error", "bug", "crash", "slow", "not working", "broken",
                  "install", "connect", "freeze", "failed", "outage"],
    "shipping": ["delivery", "shipping", "package", "tracking", "courier",
                 "arrived", "delayed", "parcel", "order"],
    "account": ["password", "login", "log in", "sign in", "account",
                "reset", "profile", "email address", "locked"],
}


def analyze_sentiment(text: str) -> tuple[str, float]:
    score = _analyzer.polarity_scores(text)["compound"]  # -1 to 1
    if score <= -0.05:
        label = "negative"
    elif score >= 0.05:
        label = "positive"
    else:
        label = "neutral"
    return label, round(score, 3)


def classify_category(text: str) -> str:
    text = text.lower()
    scores = {
        cat: sum(1 for word in words if word in text)
        for cat, words in CATEGORY_KEYWORDS.items()
    }
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else "general"
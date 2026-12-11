from app.services.nlp import analyze_sentiment, classify_category
from app.services.priority import detect_priority


def test_negative_sentiment():
    label, score = analyze_sentiment("This is terrible and I am very angry")
    assert label == "negative" and score < 0


def test_positive_sentiment():
    label, _ = analyze_sentiment("Thank you, great service")
    assert label == "positive"


def test_billing_category():
    assert classify_category("I was charged twice and want a refund") == "billing"


def test_general_fallback():
    assert classify_category("hello there") == "general"


def test_priority_critical():
    assert detect_priority("billing", -0.8, "charged twice urgent") in ("high", "critical")


def test_priority_low():
    assert detect_priority("general", 0.5, "thanks for the help") == "low"
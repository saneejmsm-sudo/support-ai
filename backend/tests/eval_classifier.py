from app.services.nlp import classify_category

DATA = [
    ("I was charged twice for my order", "billing"),
    ("Please send me a refund for the invoice", "billing"),
    ("My payment failed at checkout", "billing"),
    ("Cancel my subscription and refund me", "billing"),
    ("The app crashes when I open it", "technical"),
    ("Error message appears and it is not working", "technical"),
    ("The website is very slow and freezes", "technical"),
    ("Installation failed with an error", "technical"),
    ("My package delivery is delayed", "shipping"),
    ("Where is my parcel, the tracking shows nothing", "shipping"),
    ("The courier never arrived", "shipping"),
    ("I forgot my password and cannot log in", "account"),
    ("My account is locked", "account"),
    ("How do I reset my password", "account"),
    ("I need to update my profile", "account"),
    ("What are your opening hours", "general"),
    ("Do you have a partnership program", "general"),
]

correct = sum(classify_category(text) == label for text, label in DATA)
print(f"Classification accuracy: {correct}/{len(DATA)} = {correct / len(DATA):.0%}")
for text, label in DATA:
    got = classify_category(text)
    if got != label:
        print(f"MISS: '{text}' expected {label}, got {got}")
import random
from datetime import datetime, timedelta
from app.core.db import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import KBArticle, Ticket, User
from app.services.kb import add_article
from app.services.pipeline import process_ticket

random.seed(7)

ARTICLES = [
    ("Refund policy", "billing", "You can request a refund within 30 days of purchase. Refunds are returned to your original payment method within 5 to 7 business days. If you were charged twice, contact support and we will reverse the duplicate charge immediately."),
    ("Payment methods and failed payments", "billing", "We accept Visa, Mastercard and bank transfer. If a payment fails, check your card balance and billing address, then try again. Failed payments are not charged. If the problem continues, contact your bank or our support team."),
    ("Cancelling your subscription", "billing", "You can cancel your subscription at any time from Settings, then Billing, then Cancel plan. You keep access until the end of the billing period. No further charges are made after cancellation."),
    ("Resetting your password", "account", "To reset your password, click Forgot Password on the login page, enter your email address, and open the link we send you. The link expires after 30 minutes. If your account is locked, wait 15 minutes or contact support."),
    ("Updating your profile and email", "account", "Go to Settings, then Profile to change your name, phone number or email address. A confirmation link is sent to your new email address and must be clicked to finish the change."),
    ("Shipping and delivery times", "shipping", "Standard delivery takes 3 to 5 business days within Sri Lanka and 7 to 14 days internationally. You will receive a tracking number by email once your parcel ships. If a package is delayed by more than 10 days, contact support and we will investigate with the courier."),
    ("App crashes and errors", "technical", "If the app crashes or shows an error, update to the latest version, restart your phone, and clear the app cache. If the problem continues, reinstall the app. Contact support with a screenshot of the error if it still fails."),
    ("Support hours", "general", "Our support team is available Monday to Friday, 9 AM to 6 PM Sri Lanka time. The chatbot is available 24 hours a day, 7 days a week."),
]

CUSTOMERS = [
    ("Amal Jayasinghe", "amal@demo.test"),
    ("Dilini Perera", "dilini@demo.test"),
    ("Kasun Wickrama", "kasun@demo.test"),
]

TICKETS = [
    ("Charged twice on my order", "I was charged twice for order 5521 and need a refund urgently. This is unacceptable!"),
    ("Refund not received", "I returned my item two weeks ago and still have no refund. Very disappointed with this service."),
    ("Invoice shows wrong price", "My invoice shows a higher price than the one advertised. Please correct the billing."),
    ("Payment failed at checkout", "My payment failed three times at checkout but the money left my account."),
    ("Cancel my subscription", "Please cancel my subscription and confirm I will not be charged again."),
    ("App crashes on startup", "The mobile app crashes every time I open it and shows an error message."),
    ("Website very slow", "The website is extremely slow and freezes when I try to place an order."),
    ("Cannot install update", "The update installation failed with an error and now nothing is working."),
    ("Connection keeps dropping", "The app cannot connect to the server and keeps disconnecting."),
    ("Outage in my area", "The service has been down all morning. This outage is costing me customers, please fix it immediately!"),
    ("Parcel delayed", "My package delivery is delayed and the tracking has not updated for a week."),
    ("Wrong item delivered", "The courier delivered the wrong parcel to my address. I need this fixed asap."),
    ("Where is my order", "I ordered 10 days ago and the order has not arrived. Can you check the tracking please?"),
    ("Package arrived damaged", "My parcel arrived damaged and the box was open. I am very upset."),
    ("Cannot log in", "I forgot my password and my account is locked. I cannot sign in to my profile."),
    ("Reset link not working", "The password reset email never arrives. I cannot log in at all."),
    ("Change my email address", "Please help me update the email address on my account."),
    ("Account hacked", "Someone changed my password and I cannot login to my account. This is an emergency!"),
    ("Thank you", "Just wanted to say thanks, the support team was very helpful and friendly. Great service."),
    ("Question about opening hours", "Hello, could you tell me what your working hours are?"),
    ("Partnership enquiry", "Hi, we are a small company and would like to discuss a partnership."),
    ("Worst service ever", "I am furious. Nobody answers my emails and I want to speak to someone immediately!"),
    ("Feature suggestion", "It would be great to have a dark mode. Love the app otherwise, thanks!"),
    ("Order never arrived", "My order never arrived and nobody is helping me. This is terrible and I want my money back."),
]

Base.metadata.create_all(bind=engine)
db = SessionLocal()

for title, category, content in ARTICLES:
    if not db.query(KBArticle).filter(KBArticle.title == title).first():
        add_article(db, title, content, category)
        print("Added article:", title)

users = []
for name, email in CUSTOMERS:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(name=name, email=email, password_hash=hash_password("test12345"), role="customer")
        db.add(user)
        db.commit()
        db.refresh(user)
    users.append(user)

now = datetime.utcnow()
added = 0
for subject, body in TICKETS:
    if db.query(Ticket).filter(Ticket.subject == subject).first():
        continue
    created = now - timedelta(days=random.randint(0, 6), hours=random.randint(0, 20))
    status = random.choices(["open", "in_progress", "resolved", "closed"], weights=[2, 2, 5, 3])[0]
    t = Ticket(customer_id=random.choice(users).id, subject=subject, body=body, status=status, created_at=created)
    if status != "open":
        t.first_response_at = created + timedelta(minutes=random.randint(5, 90))
    if status in ("resolved", "closed"):
        t.resolved_at = created + timedelta(hours=random.randint(1, 24))
    process_ticket(db, t)
    db.add(t)
    db.commit()
    added += 1

db.close()
print(f"Added {added} tickets. Demo data ready.")

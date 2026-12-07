from app.core.db import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import Agent, User

AGENTS = [
    ("Nimal Perera", "nimal@support.test", ["billing", "account"], 5),
    ("Kamala Silva", "kamala@support.test", ["technical"], 5),
    ("Ruwan Fernando", "ruwan@support.test", ["shipping", "general"], 5),
]

Base.metadata.create_all(bind=engine)
db = SessionLocal()
for name, email, skills, max_load in AGENTS:
    if db.query(User).filter(User.email == email).first():
        continue
    user = User(name=name, email=email, password_hash=hash_password("agent12345"), role="agent")
    db.add(user)
    db.flush()
    db.add(Agent(user_id=user.id, skills=skills, max_load=max_load))
db.commit()
db.close()
print("Seeded agents")

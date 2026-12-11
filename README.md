# AI-Powered Customer Support Platform

A customer support platform that automatically triages tickets and answers common questions with an AI chatbot grounded in a knowledge base.

Built with **FastAPI, React, PostgreSQL (pgvector), Redis and Python NLP**.

## Features

- **AI chatbot (RAG):** answers questions from knowledge-base articles using semantic vector search, and shows the source article. If no relevant answer is found, or the customer asks for a human, it creates a ticket automatically.
- **Automatic ticket classification:** billing, technical, shipping, account or general.
- **Sentiment analysis:** positive, neutral or negative using VADER.
- **Priority detection:** combines sentiment, urgent keywords and category into low, medium, high or critical.
- **Ticket assignment:** skill-based and workload-aware assignment to agents.
- **Knowledge-base search:** article chunks embedded with fastembed and searched with pgvector cosine similarity.
- **Analytics:** tickets by category, priority, sentiment and day, response and resolution times, agent workload, bot deflection rate.
- **Redis:** caches searches and rate-limits chat requests per user.
- **Authentication:** JWT login with customer, agent and admin roles.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy |
| Database | PostgreSQL 16 with pgvector |
| Cache / rate limiting | Redis 7 |
| NLP | VADER, keyword classifier, fastembed |
| Frontend | React (Vite) |
| Infrastructure | Docker Compose |
| Testing | pytest |

## Architecture

```
React (tickets, chat widget, analytics)
        |  REST
FastAPI backend
 |- Auth, Tickets, Knowledge base, Chatbot, Analytics
 |- NLP pipeline: classify -> sentiment -> priority -> assign
        |
PostgreSQL + pgvector        Redis
```

## Results

- Category classification accuracy: **XX%** on a **YY**-example test set
- Unit tests with pytest

## Getting started

1. Start the databases: `docker compose up -d`
2. Backend:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload
```

3. Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend docs: http://localhost:8000/docs  
Frontend: http://localhost:5173

Create `backend/.env` with `DATABASE_URL`, `REDIS_URL` and optionally `SECRET_KEY` and `ANTHROPIC_API_KEY`.

## Future improvements

- Machine-learning ticket classifier compared with the keyword baseline
- Background jobs and WebSocket notifications
- Dockerfiles and cloud deployment
- Sinhala and Tamil support

## Author

**Mohamed Saneej** - https://github.com/saneejmsm-sudo

# AI Expense Management & Prediction System

Full-stack starter project: React + FastAPI + MySQL + scikit-learn.

## Features
- Register/login with JWT
- Add, edit, delete, and list expenses
- Categories and monthly budgets
- Dashboard totals and category breakdown
- Monthly expense forecast (RandomForest when enough history exists; moving-average fallback)
- Unusual-expense flag using a simple statistical threshold
- CSV export

## Requirements
- Python 3.10+
- Node.js 18+
- MySQL 8+

## 1. Database
Create a MySQL database:
```sql
CREATE DATABASE expense_ai;
```

## 2. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```
Copy `.env.example` to `.env`, then update the MySQL username/password and a long random `SECRET_KEY`.

Run:
```bash
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

The backend creates its tables automatically on startup.

## 3. Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (normally http://localhost:5173).

## Notes
- This is an educational starter, not financial advice or a production financial system.
- Forecasts need historical expense data to be meaningful. With fewer than 3 months of data, the API uses a recent-average fallback.
- The anomaly flag is a heuristic, not a fraud detector.
- For production, add HTTPS, stronger rate limiting, migrations, backups, refresh-token handling, and security review.

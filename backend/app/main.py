import os, csv, io
from datetime import date
from collections import defaultdict
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import extract
from dotenv import load_dotenv
from .database import Base, engine, get_db
from . import models, schemas
from .security import hash_password, verify_password, create_token, get_current_user
from .ml import forecast_monthly_expense, detect_anomalies

load_dotenv()
Base.metadata.create_all(bind=engine)
app = FastAPI(title="AI Expense Management API", version="1.0.0")
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

@app.get("/")
def health():
    return {"message": "AI Expense Management API is running"}

@app.post("/auth/register", response_model=schemas.TokenOut, status_code=201)
def register(payload: schemas.RegisterIn, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == payload.email).first():
        raise HTTPException(409, "Email is already registered")
    user = models.User(name=payload.name, email=payload.email, hashed_password=hash_password(payload.password))
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_token(user.id), "name": user.name}

@app.post("/auth/login", response_model=schemas.TokenOut)
def login(payload: schemas.LoginIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_token(user.id), "name": user.name}

@app.get("/auth/me")
def me(user: models.User = Depends(get_current_user)):
    return {"id": user.id, "name": user.name, "email": user.email}

@app.get("/expenses", response_model=list[schemas.ExpenseOut])
def list_expenses(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return db.query(models.Expense).filter(models.Expense.user_id == user.id).order_by(models.Expense.expense_date.desc()).all()

@app.post("/expenses", response_model=schemas.ExpenseOut, status_code=201)
def create_expense(payload: schemas.ExpenseIn, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    item = models.Expense(**payload.model_dump(), user_id=user.id)
    db.add(item); db.commit(); db.refresh(item)
    return item

@app.put("/expenses/{expense_id}", response_model=schemas.ExpenseOut)
def update_expense(expense_id: int, payload: schemas.ExpenseIn, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    item = db.query(models.Expense).filter(models.Expense.id == expense_id, models.Expense.user_id == user.id).first()
    if not item: raise HTTPException(404, "Expense not found")
    for key, value in payload.model_dump().items(): setattr(item, key, value)
    db.commit(); db.refresh(item)
    return item

@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    item = db.query(models.Expense).filter(models.Expense.id == expense_id, models.Expense.user_id == user.id).first()
    if not item: raise HTTPException(404, "Expense not found")
    db.delete(item); db.commit()
    return {"message": "Expense deleted"}

@app.get("/dashboard")
def dashboard(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    items = db.query(models.Expense).filter(models.Expense.user_id == user.id).all()
    current_month = date.today().strftime("%Y-%m")
    month_items = [e for e in items if e.expense_date.strftime("%Y-%m") == current_month]
    category_totals = defaultdict(float)
    for e in month_items: category_totals[e.category] += e.amount
    return {
        "month": current_month,
        "total_expenses": round(sum(e.amount for e in month_items), 2),
        "transaction_count": len(month_items),
        "category_breakdown": [{"category": k, "amount": round(v, 2)} for k, v in sorted(category_totals.items())],
        "recent_expenses": [{"id": e.id, "amount": e.amount, "category": e.category,
                             "description": e.description, "expense_date": e.expense_date.isoformat()}
                            for e in sorted(items, key=lambda x: x.expense_date, reverse=True)[:5]]
    }

@app.post("/budgets")
def set_budget(payload: schemas.BudgetIn, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    budget = db.query(models.Budget).filter(models.Budget.user_id == user.id, models.Budget.month == payload.month).first()
    if budget: budget.amount = payload.amount
    else:
        budget = models.Budget(user_id=user.id, month=payload.month, amount=payload.amount); db.add(budget)
    db.commit()
    return {"month": budget.month, "amount": budget.amount}

@app.get("/budgets/{month}")
def get_budget(month: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    budget = db.query(models.Budget).filter(models.Budget.user_id == user.id, models.Budget.month == month).first()
    spent = sum(e.amount for e in db.query(models.Expense).filter(models.Expense.user_id == user.id).all() if e.expense_date.strftime("%Y-%m") == month)
    return {"month": month, "budget": budget.amount if budget else 0, "spent": round(spent, 2),
            "remaining": round((budget.amount if budget else 0) - spent, 2)}

@app.get("/ai/forecast")
def forecast(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    items = db.query(models.Expense).filter(models.Expense.user_id == user.id).all()
    return forecast_monthly_expense(items)

@app.get("/ai/anomalies")
def anomalies(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    items = db.query(models.Expense).filter(models.Expense.user_id == user.id).all()
    return {"anomalies": detect_anomalies(items), "note": "Heuristic alerts; review each item yourself."}

@app.get("/expenses/export.csv")
def export_csv(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    items = db.query(models.Expense).filter(models.Expense.user_id == user.id).order_by(models.Expense.expense_date.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["date", "amount", "category", "description"])
    for e in items: writer.writerow([e.expense_date, e.amount, e.category, e.description])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=expenses.csv"})

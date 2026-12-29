from datetime import date
from pydantic import BaseModel, EmailStr, Field, ConfigDict

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    name: str

class ExpenseIn(BaseModel):
    amount: float = Field(gt=0)
    category: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=255)
    expense_date: date

class ExpenseOut(ExpenseIn):
    id: int
    model_config = ConfigDict(from_attributes=True)

class BudgetIn(BaseModel):
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    amount: float = Field(gt=0)

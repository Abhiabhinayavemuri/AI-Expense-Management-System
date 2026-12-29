\# AI Expense Management \& Prediction System



A full-stack web application to manage personal expenses, track monthly budgets, visualize spending patterns, and predict future expenses using machine learning.



\## Tech Stack



\- \*\*Frontend:\*\* React, Vite

\- \*\*Backend:\*\* Python, FastAPI

\- \*\*Database:\*\* MySQL

\- \*\*Machine Learning:\*\* Scikit-learn

\- \*\*Authentication:\*\* JWT



\## Features



\- User registration and login

\- Secure JWT authentication

\- Add and delete expenses

\- Expense categorization

\- Monthly budget management

\- Dashboard with spending statistics

\- Spending by category charts

\- AI-based monthly expense forecasting

\- Unusual spending detection

\- CSV expense export



\## Requirements



\- Python 3.10+

\- Node.js 18+

\- MySQL 8+

\- Git



\## Installation and Setup



\### 1. Clone the Repository



```bash

git clone https://github.com/Abhiabhinayavemuri/AI-Expense-Management-System.git

cd AI-Expense-Management-System

```



\### 2. Database Setup



Create a MySQL database:



```sql

CREATE DATABASE expense\\\_ai;

```



\### 3. Backend Setup



Open PowerShell inside the project folder:



```powershell

cd backend

python -m venv venv

.\\\\venv\\\\Scripts\\\\Activate

pip install -r requirements.txt

```



Create a `.env` file using `.env.example` and configure your database connection and a secure SECRET\_KEY.



\*\*Never upload your `.env` file or passwords to GitHub.\*\*



Start the backend:



```powershell

python -m uvicorn app.main:app --port 8001

```



Backend API documentation:



http://127.0.0.1:8001/docs



\### 4. Frontend Setup



Open another terminal:



```powershell

cd frontend

npm install

npm run dev

```



Open the frontend:



http://localhost:5173



\## AI Features



\- \*\*Monthly Forecast:\*\* Estimates future expenses based on recorded spending.

\- \*\*Unusual Spending Detection:\*\* Identifies potentially unusual expense patterns.



\## Project Structure



```text

AI-Expense-Management-System/

├── backend/

│   ├── app/

│   ├── requirements.txt

│   └── .env.example

├── frontend/

│   ├── src/

│   ├── package.json

│   └── vite.config.js

├── .gitignore

└── README.md

```



\## Notes



\- This project is developed for educational purposes.

\- Forecasts are estimates and depend on available expense history.

\- Unusual spending detection is a basic statistical indicator, not a fraud detector.

\- Do not use this application as a substitute for professional financial advice.



\## Author



Developed as an AI-powered Expense Management project.




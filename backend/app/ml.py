from collections import defaultdict
from datetime import date, timedelta
import numpy as np
from sklearn.ensemble import RandomForestRegressor

def forecast_monthly_expense(expenses):
    # Aggregate transaction amounts by calendar month.
    totals = defaultdict(float)
    for e in expenses:
        key = e.expense_date.strftime("%Y-%m")
        totals[key] += float(e.amount)

    if not totals:
        return {"predicted_amount": 0.0, "method": "no_data", "message": "Add expenses to generate a forecast."}

    # Build a continuous monthly series, filling missing months with zero.
    first = min(date.fromisoformat(k + "-01") for k in totals)
    last = max(date.fromisoformat(k + "-01") for k in totals)
    months, values = [], []
    cursor = first
    while cursor <= last:
        key = cursor.strftime("%Y-%m")
        months.append(len(months))
        values.append(totals.get(key, 0.0))
        year = cursor.year + (cursor.month // 12)
        month = cursor.month % 12 + 1
        cursor = date(year, month, 1)

    if len(values) >= 3:
        X = np.array(months).reshape(-1, 1)
        y = np.array(values, dtype=float)
        model = RandomForestRegressor(n_estimators=150, random_state=42, max_depth=4)
        model.fit(X, y)
        prediction = float(model.predict(np.array([[len(values)]]))[0])
        method = "RandomForestRegressor"
    else:
        prediction = float(np.mean(values[-3:]))
        method = "recent_month_average"
    return {"predicted_amount": round(max(0.0, prediction), 2), "method": method,
            "message": "Estimate based on your recorded monthly expenses."}

def detect_anomalies(expenses):
    amounts = np.array([float(e.amount) for e in expenses], dtype=float)
    if len(amounts) < 5:
        return []
    median = float(np.median(amounts))
    mad = float(np.median(np.abs(amounts - median)))
    threshold = median + max(3.5 * 1.4826 * mad, median * 1.5, 1.0)
    return [{"expense_id": e.id, "amount": round(float(e.amount), 2),
             "category": e.category, "description": e.description,
             "date": e.expense_date.isoformat()}
            for e in expenses if float(e.amount) > threshold]

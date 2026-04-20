import numpy as np
from datetime import datetime, timedelta
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from typing import List, Dict, Any


class LoadPredictor:
    """
    Patient load forecasting using polynomial regression.
    Predicts future patient inflow based on historical appointment data.
    """

    def predict(
        self,
        historical_data: List[Dict],
        current_patients: int,
        total_beds: int,
        days_ahead: int = 7
    ) -> Dict[str, Any]:

        if len(historical_data) < 3:
            # Not enough data — use simple trend
            return self._simple_forecast(current_patients, total_beds, days_ahead)

        # Build feature matrix: day index → patient count
        counts = [d["count"] for d in historical_data]
        X = np.array(range(len(counts))).reshape(-1, 1)
        y = np.array(counts)

        # Polynomial regression (degree 2)
        poly = PolynomialFeatures(degree=2)
        X_poly = poly.fit_transform(X)
        model = LinearRegression()
        model.fit(X_poly, y)

        # Predict future days
        future_indices = np.array(range(len(counts), len(counts) + days_ahead)).reshape(-1, 1)
        future_poly = poly.transform(future_indices)
        raw_predictions = model.predict(future_poly)

        # Clamp predictions to reasonable range
        avg = np.mean(counts)
        std = np.std(counts) if len(counts) > 1 else avg * 0.2
        predictions = []

        for i, pred in enumerate(raw_predictions):
            clamped = max(0, min(total_beds, int(pred)))
            # Add slight weekly seasonality
            day_of_week = (datetime.now() + timedelta(days=i + 1)).weekday()
            seasonality = 1.1 if day_of_week < 5 else 0.85  # weekdays higher
            adjusted = int(clamped * seasonality)
            adjusted = max(0, min(total_beds, adjusted))

            predictions.append({
                "day": i + 1,
                "date": (datetime.now() + timedelta(days=i + 1)).strftime("%Y-%m-%d"),
                "predicted_patients": adjusted,
                "occupancy_rate": round((adjusted / total_beds * 100) if total_beds > 0 else 0, 1),
                "status": "overloaded" if adjusted / total_beds > 0.85 else
                          "medium" if adjusted / total_beds > 0.6 else "available"
            })

        # Calculate model score
        score = max(0.5, min(0.95, model.score(X_poly, y)))

        return {
            "predictions": predictions,
            "model": "polynomial_regression",
            "confidence": round(score, 3),
            "historical_avg": round(float(avg), 1),
            "trend": "increasing" if raw_predictions[-1] > raw_predictions[0] else "decreasing"
        }

    def _simple_forecast(self, current_patients: int, total_beds: int, days_ahead: int) -> Dict:
        predictions = []
        for i in range(days_ahead):
            variation = current_patients * (1 + (np.random.random() - 0.5) * 0.15)
            adjusted = max(0, min(total_beds, int(variation)))
            predictions.append({
                "day": i + 1,
                "date": (datetime.now() + timedelta(days=i + 1)).strftime("%Y-%m-%d"),
                "predicted_patients": adjusted,
                "occupancy_rate": round((adjusted / total_beds * 100) if total_beds > 0 else 0, 1),
                "status": "available"
            })
        return {
            "predictions": predictions,
            "model": "simple_average",
            "confidence": 0.55,
            "historical_avg": float(current_patients),
            "trend": "stable"
        }

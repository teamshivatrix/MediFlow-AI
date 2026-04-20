from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import numpy as np
from datetime import datetime, timedelta
import uvicorn

from models.load_predictor import LoadPredictor
from models.symptom_classifier import SymptomClassifier
from models.triage_classifier import TriageClassifier

app = FastAPI(title="MediFlow ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models
load_predictor = LoadPredictor()
symptom_classifier = SymptomClassifier()
triage_classifier = TriageClassifier()


# ─── Schemas ────────────────────────────────────────────────────────────────

class HistoricalDataPoint(BaseModel):
    date: str
    count: int

class LoadPredictionRequest(BaseModel):
    historical_data: List[HistoricalDataPoint]
    current_patients: int = 0
    total_beds: int = 100
    days_ahead: int = 7

class SymptomRequest(BaseModel):
    symptoms: List[str]
    age: Optional[int] = None
    gender: Optional[str] = None

class TriageRequest(BaseModel):
    symptoms: List[str]
    vitals: Optional[Dict[str, Any]] = None


# ─── Routes ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "service": "MediFlow ML", "timestamp": datetime.now().isoformat()}


@app.post("/predict/load")
def predict_load(req: LoadPredictionRequest):
    try:
        result = load_predictor.predict(
            historical_data=[{"date": d.date, "count": d.count} for d in req.historical_data],
            current_patients=req.current_patients,
            total_beds=req.total_beds,
            days_ahead=req.days_ahead
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/symptoms")
def predict_symptoms(req: SymptomRequest):
    try:
        result = symptom_classifier.classify(
            symptoms=req.symptoms,
            age=req.age,
            gender=req.gender
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/triage")
def predict_triage(req: TriageRequest):
    try:
        result = triage_classifier.classify(
            symptoms=req.symptoms,
            vitals=req.vitals
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

from typing import List, Optional, Dict, Any
import numpy as np


class SymptomClassifier:
    """
    Rule-based + weighted symptom classifier.
    Maps symptoms to diseases, departments, and severity levels.
    """

    SYMPTOM_DB = {
        # Critical conditions
        "chest pain": {"disease": "Acute Coronary Syndrome / Cardiac Issue", "department": "Cardiology", "severity": "Critical", "weight": 10},
        "heart attack": {"disease": "Myocardial Infarction", "department": "Cardiology", "severity": "Critical", "weight": 10},
        "stroke": {"disease": "Cerebrovascular Accident (Stroke)", "department": "Neurology", "severity": "Critical", "weight": 10},
        "difficulty breathing": {"disease": "Respiratory Failure", "department": "Pulmonology", "severity": "Critical", "weight": 9},
        "shortness of breath": {"disease": "Dyspnea / Respiratory Issue", "department": "Pulmonology", "severity": "Critical", "weight": 9},
        "unconscious": {"disease": "Loss of Consciousness", "department": "Emergency", "severity": "Critical", "weight": 10},
        "severe bleeding": {"disease": "Hemorrhage", "department": "Emergency", "severity": "Critical", "weight": 10},
        "seizure": {"disease": "Epilepsy / Seizure Disorder", "department": "Neurology", "severity": "Critical", "weight": 9},
        "anaphylaxis": {"disease": "Severe Allergic Reaction", "department": "Emergency", "severity": "Critical", "weight": 10},

        # Moderate conditions
        "high fever": {"disease": "Severe Infection / Sepsis", "department": "General Medicine", "severity": "Moderate", "weight": 7},
        "fever": {"disease": "Viral / Bacterial Infection", "department": "General Medicine", "severity": "Moderate", "weight": 5},
        "severe headache": {"disease": "Migraine / Hypertensive Crisis", "department": "Neurology", "severity": "Moderate", "weight": 6},
        "abdominal pain": {"disease": "Gastrointestinal Disorder", "department": "Gastroenterology", "severity": "Moderate", "weight": 5},
        "vomiting blood": {"disease": "Gastrointestinal Bleeding", "department": "Gastroenterology", "severity": "Moderate", "weight": 8},
        "severe pain": {"disease": "Acute Pain Syndrome", "department": "General Medicine", "severity": "Moderate", "weight": 6},
        "fracture": {"disease": "Bone Fracture", "department": "Orthopedics", "severity": "Moderate", "weight": 6},
        "dizziness": {"disease": "Vertigo / Hypertension", "department": "Neurology", "severity": "Moderate", "weight": 4},
        "palpitations": {"disease": "Cardiac Arrhythmia", "department": "Cardiology", "severity": "Moderate", "weight": 6},
        "urinary pain": {"disease": "Urinary Tract Infection", "department": "Urology", "severity": "Moderate", "weight": 4},
        "rash": {"disease": "Dermatological Condition / Allergy", "department": "Dermatology", "severity": "Moderate", "weight": 3},
        "joint pain": {"disease": "Arthritis / Musculoskeletal Issue", "department": "Orthopedics", "severity": "Moderate", "weight": 3},

        # Normal conditions
        "headache": {"disease": "Tension Headache / Migraine", "department": "Neurology", "severity": "Normal", "weight": 2},
        "cough": {"disease": "Upper Respiratory Infection", "department": "Pulmonology", "severity": "Normal", "weight": 2},
        "cold": {"disease": "Common Cold", "department": "General Medicine", "severity": "Normal", "weight": 1},
        "nausea": {"disease": "Gastrointestinal Upset", "department": "General Medicine", "severity": "Normal", "weight": 2},
        "back pain": {"disease": "Musculoskeletal Back Pain", "department": "Orthopedics", "severity": "Normal", "weight": 2},
        "fatigue": {"disease": "General Fatigue / Anemia", "department": "General Medicine", "severity": "Normal", "weight": 1},
        "sore throat": {"disease": "Pharyngitis / Tonsillitis", "department": "ENT", "severity": "Normal", "weight": 1},
        "eye pain": {"disease": "Conjunctivitis / Eye Strain", "department": "Ophthalmology", "severity": "Normal", "weight": 2},
        "ear pain": {"disease": "Otitis Media / Ear Infection", "department": "ENT", "severity": "Normal", "weight": 2},
        "skin irritation": {"disease": "Dermatitis / Eczema", "department": "Dermatology", "severity": "Normal", "weight": 1},
    }

    SEVERITY_PRIORITY = {"Critical": 3, "Moderate": 2, "Normal": 1}

    def classify(
        self,
        symptoms: List[str],
        age: Optional[int] = None,
        gender: Optional[str] = None
    ) -> Dict[str, Any]:

        if not symptoms:
            return self._default_result()

        symptoms_lower = [s.lower().strip() for s in symptoms]
        matches = []

        for symptom_input in symptoms_lower:
            for key, data in self.SYMPTOM_DB.items():
                if key in symptom_input or symptom_input in key:
                    matches.append({**data, "matched_symptom": key})

        if not matches:
            # Fuzzy partial match
            for symptom_input in symptoms_lower:
                words = symptom_input.split()
                for key, data in self.SYMPTOM_DB.items():
                    if any(word in key for word in words if len(word) > 3):
                        matches.append({**data, "matched_symptom": key})

        if not matches:
            return self._default_result()

        # Pick highest severity + weight
        matches.sort(key=lambda x: (self.SEVERITY_PRIORITY[x["severity"]], x["weight"]), reverse=True)
        best = matches[0]

        # Age-based adjustments
        confidence = 0.78
        if age:
            if age < 12 and best["department"] not in ["Pediatrics", "Emergency"]:
                best = {**best, "department": "Pediatrics"}
            if age > 65:
                confidence = min(0.95, confidence + 0.05)

        recommendations = self._get_recommendations(best["severity"], best["department"])

        return {
            "disease": best["disease"],
            "department": best["department"],
            "severity": best["severity"],
            "confidence": round(confidence, 2),
            "model": "symptom_classifier_v1",
            "matched_symptoms": list({m["matched_symptom"] for m in matches[:3]}),
            "recommendations": recommendations,
            "all_possible_conditions": [
                {"disease": m["disease"], "department": m["department"], "severity": m["severity"]}
                for m in matches[:3]
            ]
        }

    def _get_recommendations(self, severity: str, department: str) -> List[str]:
        base = [f"Visit the {department} department"]
        if severity == "Critical":
            return ["SEEK IMMEDIATE EMERGENCY CARE", "Call emergency services (911)", "Do not drive yourself"] + base
        elif severity == "Moderate":
            return ["Schedule an urgent appointment within 24 hours", "Monitor symptoms closely"] + base + ["Bring previous medical records"]
        else:
            return ["Schedule a routine appointment"] + base + ["Rest and stay hydrated", "Over-the-counter medication may help"]

    def _default_result(self) -> Dict:
        return {
            "disease": "Unspecified Condition",
            "department": "General Medicine",
            "severity": "Normal",
            "confidence": 0.5,
            "model": "symptom_classifier_v1",
            "matched_symptoms": [],
            "recommendations": ["Please consult a General Physician for proper diagnosis"],
            "all_possible_conditions": []
        }

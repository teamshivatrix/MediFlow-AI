from typing import List, Optional, Dict, Any


class TriageClassifier:
    """
    Smart triage system that classifies patient severity into Critical / Moderate / Normal
    based on symptoms and vital signs.
    """

    CRITICAL_SYMPTOMS = [
        "chest pain", "heart attack", "stroke", "unconscious", "not breathing",
        "severe bleeding", "anaphylaxis", "seizure", "difficulty breathing",
        "shortness of breath", "cardiac arrest", "choking", "poisoning",
        "severe head injury", "spinal injury"
    ]

    MODERATE_SYMPTOMS = [
        "high fever", "severe pain", "vomiting blood", "fracture", "dislocation",
        "severe abdominal pain", "palpitations", "severe dizziness", "confusion",
        "severe allergic reaction", "urinary retention", "severe dehydration"
    ]

    VITAL_THRESHOLDS = {
        "heartRate": {"critical_high": 130, "critical_low": 45, "moderate_high": 110, "moderate_low": 55},
        "oxygenSat": {"critical_low": 90, "moderate_low": 94},
        "temperature": {"critical_high": 40.0, "critical_low": 35.0, "moderate_high": 39.0},
        "bloodPressureSystolic": {"critical_high": 180, "critical_low": 80, "moderate_high": 160, "moderate_low": 90},
        "respiratoryRate": {"critical_high": 30, "critical_low": 8, "moderate_high": 24}
    }

    def classify(
        self,
        symptoms: List[str],
        vitals: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:

        symptoms_lower = [s.lower().strip() for s in (symptoms or [])]
        level = "Normal"
        reasons = []

        # Check symptoms
        for symptom in symptoms_lower:
            for critical in self.CRITICAL_SYMPTOMS:
                if critical in symptom or symptom in critical:
                    level = "Critical"
                    reasons.append(f"Critical symptom: {critical}")
                    break

        if level != "Critical":
            for symptom in symptoms_lower:
                for moderate in self.MODERATE_SYMPTOMS:
                    if moderate in symptom or symptom in moderate:
                        level = "Moderate"
                        reasons.append(f"Moderate symptom: {moderate}")
                        break

        # Check vitals
        if vitals:
            vital_level, vital_reasons = self._check_vitals(vitals)
            reasons.extend(vital_reasons)
            if vital_level == "Critical":
                level = "Critical"
            elif vital_level == "Moderate" and level == "Normal":
                level = "Moderate"

        priority_map = {"Critical": 1, "Moderate": 2, "Normal": 3}
        action_map = {
            "Critical": "Immediate resuscitation / emergency intervention required",
            "Moderate": "Urgent assessment within 30 minutes",
            "Normal": "Standard queue — assessment within 2 hours"
        }
        department_map = {
            "Critical": "Emergency / Resuscitation Bay",
            "Moderate": "Urgent Care / Emergency",
            "Normal": "General Medicine / OPD"
        }
        color_map = {"Critical": "red", "Moderate": "yellow", "Normal": "green"}

        return {
            "triageLevel": level,
            "priority": priority_map[level],
            "color": color_map[level],
            "action": action_map[level],
            "department": department_map[level],
            "reasons": reasons if reasons else ["Routine assessment"],
            "confidence": 0.85 if reasons else 0.65,
            "model": "triage_classifier_v1",
            "estimatedWaitTime": 0 if level == "Critical" else 30 if level == "Moderate" else 120
        }

    def _check_vitals(self, vitals: Dict) -> tuple:
        level = "Normal"
        reasons = []
        thresholds = self.VITAL_THRESHOLDS

        hr = vitals.get("heartRate")
        if hr:
            if hr > thresholds["heartRate"]["critical_high"] or hr < thresholds["heartRate"]["critical_low"]:
                level = "Critical"
                reasons.append(f"Critical heart rate: {hr} bpm")
            elif hr > thresholds["heartRate"]["moderate_high"] or hr < thresholds["heartRate"]["moderate_low"]:
                if level != "Critical":
                    level = "Moderate"
                reasons.append(f"Abnormal heart rate: {hr} bpm")

        spo2 = vitals.get("oxygenSat")
        if spo2:
            if spo2 < thresholds["oxygenSat"]["critical_low"]:
                level = "Critical"
                reasons.append(f"Critical oxygen saturation: {spo2}%")
            elif spo2 < thresholds["oxygenSat"]["moderate_low"]:
                if level != "Critical":
                    level = "Moderate"
                reasons.append(f"Low oxygen saturation: {spo2}%")

        temp = vitals.get("temperature")
        if temp:
            if temp > thresholds["temperature"]["critical_high"] or temp < thresholds["temperature"]["critical_low"]:
                level = "Critical"
                reasons.append(f"Critical temperature: {temp}°C")
            elif temp > thresholds["temperature"]["moderate_high"]:
                if level != "Critical":
                    level = "Moderate"
                reasons.append(f"High fever: {temp}°C")

        sbp = vitals.get("bloodPressureSystolic")
        if sbp:
            if sbp > thresholds["bloodPressureSystolic"]["critical_high"] or sbp < thresholds["bloodPressureSystolic"]["critical_low"]:
                level = "Critical"
                reasons.append(f"Critical blood pressure: {sbp} mmHg")
            elif sbp > thresholds["bloodPressureSystolic"]["moderate_high"] or sbp < thresholds["bloodPressureSystolic"]["moderate_low"]:
                if level != "Critical":
                    level = "Moderate"
                reasons.append(f"Abnormal blood pressure: {sbp} mmHg")

        rr = vitals.get("respiratoryRate")
        if rr:
            if rr > thresholds["respiratoryRate"]["critical_high"] or rr < thresholds["respiratoryRate"]["critical_low"]:
                level = "Critical"
                reasons.append(f"Critical respiratory rate: {rr}/min")
            elif rr > thresholds["respiratoryRate"]["moderate_high"]:
                if level != "Critical":
                    level = "Moderate"
                reasons.append(f"Elevated respiratory rate: {rr}/min")

        return level, reasons

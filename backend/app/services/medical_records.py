import re
from typing import Any


def _num(patterns: list[str], text: str):
    for pattern in patterns:
        m = re.search(pattern, text, flags=re.I)
        if m:
            try:
                return float(m.group(1))
            except (ValueError, IndexError):
                continue
    return None


def parse_medical_text(text: str) -> dict[str, Any]:
    t = " ".join(text.split())
    summary: dict[str, Any] = {"findings": [], "suggested_profile": {}, "family_history": {}}

    age = _num([r"Age\s*[:\-]?\s*(\d{1,3})\s*(?:years|yrs|y)?", r"(\d{1,3})\s*(?:years|yrs)\s*old"], t)
    bmi = _num([r"BMI\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    glucose = _num([r"Fasting\s*(?:blood\s*)?glucose\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)",
                     r"\bFBS\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)",
                     r"Random\s*(?:blood\s*)?glucose\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    a1c = _num([r"HbA1c\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)", r"Hemoglobin\s*A1c\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    ldl = _num([r"LDL\s*(?:cholesterol)?\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    hdl = _num([r"HDL\s*(?:cholesterol)?\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    triglycerides = _num([r"Triglycerides?\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    total_chol = _num([r"Total\s*cholesterol\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    vitamin_d = _num([r"Vitamin\s*D(?:\s*\(?25[- ]?OH\)?)?\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    vitamin_b12 = _num([r"Vitamin\s*B\s*-?\s*12\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    tsh = _num([r"TSH\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    hemoglobin = _num([r"H(?:ae|e)moglobin\s*(?:\(Hb\))?\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    creatinine = _num([r"Creatinine\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)"], t)
    bp = re.search(r"Blood\s*pressure\s*[:\-]?\s*([0-9]{2,3}\s*/\s*[0-9]{2,3})", t, flags=re.I)
    sleep = _num([r"Sleep\s*[:\-]?\s*(?:approximately\s*)?([0-9]+(?:\.[0-9]+)?)\s*hours?"], t)
    exercise = _num([r"Exercise\s*[:\-]?\s*(?:approximately\s*)?([0-9]+)\s*days?"], t)

    if age is not None: summary["suggested_profile"]["age"] = int(age)
    if bmi is not None: summary["suggested_profile"]["bmi"] = bmi
    if sleep is not None: summary["suggested_profile"]["sleep_hours"] = sleep
    if exercise is not None: summary["suggested_profile"]["exercise_days"] = int(exercise)

    if bmi is not None and bmi >= 25: summary["findings"].append({"type":"body_measurement","title":"BMI above usual healthy range","value":bmi,"severity":"attention"})
    if glucose is not None and glucose >= 100: summary["findings"].append({"type":"laboratory","title":"Fasting glucose flagged for review","value":glucose,"unit":"mg/dL","severity":"attention"})
    if a1c is not None and a1c >= 5.7: summary["findings"].append({"type":"laboratory","title":"HbA1c flagged for review","value":a1c,"unit":"%","severity":"attention"})
    if ldl is not None and ldl >= 130: summary["findings"].append({"type":"laboratory","title":"LDL cholesterol flagged for review","value":ldl,"unit":"mg/dL","severity":"attention"})
    if hdl is not None and hdl < 40: summary["findings"].append({"type":"laboratory","title":"HDL cholesterol lower than usual reference","value":hdl,"unit":"mg/dL","severity":"attention"})
    if triglycerides is not None and triglycerides >= 150: summary["findings"].append({"type":"laboratory","title":"Triglycerides flagged for review","value":triglycerides,"unit":"mg/dL","severity":"attention"})
    if total_chol is not None and total_chol >= 200: summary["findings"].append({"type":"laboratory","title":"Total cholesterol flagged for review","value":total_chol,"unit":"mg/dL","severity":"attention"})
    if vitamin_d is not None and vitamin_d < 20: summary["findings"].append({"type":"laboratory","title":"Vitamin D is low in this record","value":vitamin_d,"unit":"ng/mL","severity":"attention"})
    if vitamin_b12 is not None and vitamin_b12 < 200: summary["findings"].append({"type":"laboratory","title":"Vitamin B12 is low in this record","value":vitamin_b12,"unit":"pg/mL","severity":"attention"})
    if tsh is not None and (tsh < 0.4 or tsh > 4.0): summary["findings"].append({"type":"laboratory","title":"TSH outside usual reference range","value":tsh,"unit":"mIU/L","severity":"review"})
    if hemoglobin is not None and hemoglobin < 12: summary["findings"].append({"type":"laboratory","title":"Hemoglobin lower than usual reference","value":hemoglobin,"unit":"g/dL","severity":"attention"})
    if creatinine is not None and creatinine > 1.3: summary["findings"].append({"type":"laboratory","title":"Creatinine flagged for review","value":creatinine,"unit":"mg/dL","severity":"review"})
    if bp: summary["findings"].append({"type":"vital","title":"Blood pressure recorded for review","value":bp.group(1).replace(" ",""),"severity":"review"})

    lower = t.lower()
    for member, label in [("father","Father"),("mother","Mother"),("siblings","Sibling(?:s)?"),("grandparents","Grandparent(?:s)?")]:
        segment = re.search(rf"{label}\s*[:\-]([^\.]+(?:\.[^\.]+)?)", t, flags=re.I)
        if segment:
            s = segment.group(1).strip()
            if s and "no known" not in s.lower() and "none" not in s.lower()[:12]:
                summary["family_history"][member] = {"present": True, "text": s}

    if re.search(r"smok(?:e|ing)\s*[:\-]?\s*(sometimes|often|daily|yes|current)", lower):
        summary["suggested_profile"]["smoking"] = True
    if re.search(r"alcohol\s*[:\-]?\s*(sometimes|often|daily|yes|regular)", lower):
        summary["suggested_profile"]["alcohol"] = True
    if re.search(r"stress\s*[:\-]?\s*high", lower): summary["suggested_profile"]["stress_level"] = 4
    elif re.search(r"stress\s*[:\-]?\s*moderate", lower): summary["suggested_profile"]["stress_level"] = 3
    if "limited fruit and vegetable" in lower or "poor diet" in lower or "low diet quality" in lower:
        summary["suggested_profile"]["diet_quality"] = 2

    summary["care_review_recommended"] = len(summary["findings"]) >= 2 or any(x.get("severity") == "review" for x in summary["findings"])
    summary["disclaimer"] = "Extracted findings are for review and must not be treated as a diagnosis. Confirm important information against the original report with a qualified professional."
    return summary
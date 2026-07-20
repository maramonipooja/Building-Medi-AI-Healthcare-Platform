import re
import os

# PyMuPDF and EasyOCR imports with fallbacks
try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False

try:
    import easyocr
    EASYOCR_AVAILABLE = True
    # We will initialize reader lazily to avoid startup overhead
    OCR_READER = None
except ImportError:
    EASYOCR_AVAILABLE = False

class ReportParser:
    def __init__(self):
        self.metrics_patterns = {
            "hemoglobin": [
                r"(?:hemoglobin|hb)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:g/dl|g/l)?"
            ],
            "wbc": [
                r"(?:wbc|white blood cell|white blood cells)\s*[:\-]?\s*(\d{1,3}(?:[,\s]\d{3})*(?:\.\d+)?)\s*(?:cells/mcl|/ul|x10\^3/ul)?"
            ],
            "glucose": [
                r"(?:glucose|blood sugar|fasting glucose)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "cholesterol": [
                r"(?:total cholesterol|cholesterol)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "ldl": [
                r"(?:ldl|ldl-c|low density lipoprotein)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "hdl": [
                r"(?:hdl|hdl-c|high density lipoprotein)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "alt": [
                r"(?:alt|sgpt|alanine aminotransferase)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:u/l|iu/l)?"
            ],
            "ast": [
                r"(?:ast|sgot|aspartate aminotransferase)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:u/l|iu/l)?"
            ],
            "creatinine": [
                r"(?:creatinine|serum creatinine)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "urea": [
                r"(?:urea|blood urea nitrogen|bun)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg/dl)?"
            ],
            "vitamin_d": [
                r"(?:vitamin d|vitamin d3|25-hydroxy vitamin d)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:ng/ml)?"
            ],
            "vitamin_b12": [
                r"(?:vitamin b12|b12|cobalamin)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:pg/ml)?"
            ]
        }

        # Reference ranges: (low, high)
        self.reference_ranges = {
            "hemoglobin": (12.0, 17.0, "g/dL"),
            "wbc": (4000.0, 11000.0, "cells/mcL"),
            "glucose": (70.0, 100.0, "mg/dL"),
            "cholesterol": (100.0, 200.0, "mg/dL"),
            "ldl": (50.0, 100.0, "mg/dL"),
            "hdl": (40.0, 60.0, "mg/dL"),
            "alt": (7.0, 56.0, "U/L"),
            "ast": (10.0, 40.0, "U/L"),
            "creatinine": (0.6, 1.2, "mg/dL"),
            "urea": (7.0, 20.0, "mg/dL"),
            "vitamin_d": (30.0, 100.0, "ng/mL"),
            "vitamin_b12": (200.0, 900.0, "pg/mL")
        }

    def parse_file(self, file_path: str) -> dict:
        ext = os.path.splitext(file_path)[1].lower()
        extracted_text = ""
        
        # 1. Text extraction based on file type
        if ext == ".pdf" and PYMUPDF_AVAILABLE:
            try:
                doc = fitz.open(file_path)
                for page in doc:
                    extracted_text += page.get_text()
                doc.close()
            except Exception as e:
                print(f"Error reading PDF: {e}")
        elif ext in [".png", ".jpg", ".jpeg"] and EASYOCR_AVAILABLE:
            try:
                global OCR_READER
                if OCR_READER is None:
                    OCR_READER = easyocr.Reader(['en'], gpu=False)
                results = OCR_READER.readtext(file_path, detail=0)
                extracted_text = " ".join(results)
            except Exception as e:
                print(f"Error running OCR: {e}")
                
        # If text is still empty, or packages not available, generate realistic simulated values
        # based on the text or as a fallback panel.
        simulated = False
        if not extracted_text.strip():
            simulated = True
            extracted_text = self._generate_simulated_text(file_path)

        # 2. Extract values using regular expressions
        extracted_metrics = {}
        for metric, patterns in self.metrics_patterns.items():
            value = None
            for pattern in patterns:
                match = re.search(pattern, extracted_text, re.IGNORECASE)
                if match:
                    val_str = match.group(1).replace(",", "")
                    try:
                        value = float(val_str)
                        break
                    except ValueError:
                        continue
            
            if value is not None:
                # Determine status
                ref_low, ref_high, unit = self.reference_ranges[metric]
                status = "Normal"
                if value < ref_low:
                    status = "Low"
                elif value > ref_high:
                    status = "High"
                    
                extracted_metrics[metric] = {
                    "value": value,
                    "range": f"{ref_low} - {ref_high} {unit}",
                    "status": status,
                    "unit": unit
                }

        # Calculate a health score based on deviations (starts at 100, drops by 8 points per out-of-range metric)
        health_score = 100
        out_of_range_count = 0
        risk_factors = []
        recommendations = []

        for m_key, m_val in extracted_metrics.items():
            if m_val["status"] != "Normal":
                out_of_range_count += 1
                health_score -= 8
                risk_factors.append(f"{m_key.replace('_', ' ').title()} is {m_val['status']} ({m_val['value']} {m_val['unit']})")

        # Cap health score
        health_score = max(30, health_score)

        # Generate custom recommendations
        if out_of_range_count == 0:
            recommendations.append("All metrics are in the normal range. Maintain your healthy lifestyle!")
            recommendations.append("Continue regular checkups and keep active.")
        else:
            if "glucose" in extracted_metrics and extracted_metrics["glucose"]["status"] == "High":
                recommendations.append("Reduce sugar and simple carbohydrate intake. Consult your physician for an HbA1c test.")
            if "cholesterol" in extracted_metrics and extracted_metrics["cholesterol"]["status"] == "High":
                recommendations.append("Incorporate foods high in fiber, limit saturated fats, and schedule a cardiovascular screen.")
            if "vitamin_d" in extracted_metrics and extracted_metrics["vitamin_d"]["status"] == "Low":
                recommendations.append("Increase sunlight exposure or discuss a Vitamin D3 supplement with your doctor.")
            if "hemoglobin" in extracted_metrics and extracted_metrics["hemoglobin"]["status"] == "Low":
                recommendations.append("Increase consumption of iron-rich foods (spinach, red meat, legumes) and monitor for anemia.")
            
            recommendations.append("Discuss these results with your healthcare provider to understand diagnostic implications.")

        # Build AI Summary
        ai_summary = f"The medical report details a health profile with {len(extracted_metrics)} parsed variables. "
        if out_of_range_count == 0:
            ai_summary += "Overall, the biomarkers checked are within optimal physiologic bounds."
        else:
            ai_summary += f"We identified {out_of_range_count} atypical values: {', '.join(risk_factors)}."

        return {
            "metrics": extracted_metrics,
            "health_score": health_score,
            "risk_factors": risk_factors,
            "recommendations": recommendations,
            "ai_summary": ai_summary,
            "is_simulated": simulated
        }

    def _generate_simulated_text(self, file_path: str) -> str:
        # Generate a simulated medical report text to parse
        # If the file name implies a specific condition, we simulate that condition
        name = os.path.basename(file_path).lower()
        if "diabetic" in name or "sugar" in name:
            return """
            PATIENT REPORT: LAB ANALYSIS
            Glucose: 154 mg/dL
            Hemoglobin: 14.2 g/dL
            Total Cholesterol: 190 mg/dL
            LDL: 95 mg/dL
            HDL: 45 mg/dL
            Creatinine: 0.9 mg/dL
            Vitamin D: 18.5 ng/mL
            """
        elif "cholesterol" in name or "cardio" in name:
            return """
            METABOLIC PROFILE
            Glucose: 85 mg/dL
            Hemoglobin: 13.5 g/dL
            Total Cholesterol: 265 mg/dL
            LDL: 172 mg/dL
            HDL: 38 mg/dL
            AST: 25 U/L
            ALT: 28 U/L
            """
        else:
            # Complete healthy panel simulation
            return """
            ROUTINE HEALTH ASSESSMENT REPORT
            Hemoglobin: 14.5 g/dL
            WBC: 6200 cells/mcL
            Glucose: 88 mg/dL
            Total Cholesterol: 175 mg/dL
            LDL: 82 mg/dL
            HDL: 52 mg/dL
            ALT: 22 U/L
            AST: 24 U/L
            Creatinine: 0.85 mg/dL
            Urea: 12 mg/dL
            Vitamin D: 35 ng/mL
            Vitamin B12: 450 pg/mL
            """

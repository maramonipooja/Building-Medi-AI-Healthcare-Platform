import os
import uuid
import json
from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models.user import User, Patient
from app.models.report import MedicalReport
from ml_models.report_analyzer.parser import ReportParser

router = APIRouter()
parser = ReportParser()

@router.post("/upload", response_model=dict)
async def upload_medical_report(
    *,
    db: Session = Depends(deps.get_db),
    file: UploadFile = File(...),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can upload reports.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".pdf", ".png", ".jpg", ".jpeg"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload PDF, PNG, or JPG."
        )

    # Save file
    file_uuid = str(uuid.uuid4())
    unique_filename = f"{file_uuid}{ext}"
    save_path = os.path.join(settings.UPLOAD_DIR, "reports", unique_filename)
    
    try:
        contents = await file.read()
        with open(save_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # Parse file using OCR / RegEx parser
    try:
        parsed_results = parser.parse_file(save_path)
    except Exception as e:
        # Cleanup file on failure
        if os.path.exists(save_path):
            os.remove(save_path)
        raise HTTPException(status_code=500, detail=f"Failed to analyze report: {str(e)}")

    # Save to database
    db_report = MedicalReport(
        patient_id=patient.id,
        file_name=file.filename,
        file_path=save_path,
        extracted_data=json.dumps(parsed_results["metrics"]),
        ai_summary=parsed_results["ai_summary"],
        health_score=parsed_results["health_score"]
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)

    return {
        "id": db_report.id,
        "file_name": db_report.file_name,
        "health_score": db_report.health_score,
        "ai_summary": db_report.ai_summary,
        "metrics": parsed_results["metrics"],
        "risk_factors": parsed_results["risk_factors"],
        "recommendations": parsed_results["recommendations"],
        "is_simulated": parsed_results["is_simulated"],
        "created_at": db_report.created_at
    }

@router.get("/history", response_model=List[dict])
def get_reports_history(
    *,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can query report history.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        return []

    reports = db.query(MedicalReport).filter(MedicalReport.patient_id == patient.id).order_by(MedicalReport.created_at.desc()).all()
    
    results = []
    for r in reports:
        results.append({
            "id": r.id,
            "file_name": r.file_name,
            "health_score": r.health_score,
            "ai_summary": r.ai_summary,
            "metrics": json.loads(r.extracted_data),
            "created_at": r.created_at
        })
    return results

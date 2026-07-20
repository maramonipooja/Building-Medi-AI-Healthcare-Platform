import os
import uuid
from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models.user import User, Patient
from app.models.xray import XRayScan
from ml_models.chest_xray.model import ChestXRayClassifier

router = APIRouter()
classifier = ChestXRayClassifier()

@router.post("/upload", response_model=dict)
async def upload_chest_xray(
    *,
    db: Session = Depends(deps.get_db),
    file: UploadFile = File(...),
    modality: str = Form("xray"),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can upload chest X-rays.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a PNG or JPG."
        )

    # Save original file
    file_uuid = str(uuid.uuid4())
    unique_filename = f"{file_uuid}{ext}"
    save_path = os.path.join(settings.UPLOAD_DIR, "xrays", unique_filename)
    
    try:
        contents = await file.read()
        with open(save_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save image: {str(e)}")

    # Run Chest X-Ray detection & Grad-CAM heatmap generation
    try:
        output_heatmap_dir = os.path.join(settings.UPLOAD_DIR, "xrays")
        result = classifier.predict(save_path, output_heatmap_dir, modality=modality)
    except Exception as e:
        if os.path.exists(save_path):
            os.remove(save_path)
        raise HTTPException(status_code=500, detail=f"Failed to analyze chest X-ray: {str(e)}")

    # Map output heatmap path for client access (relative web URL)
    web_image_path = f"/uploads/xrays/{unique_filename}"
    web_heatmap_path = f"/uploads/xrays/{os.path.basename(result['heatmap_path'])}"

    # Save scan record to database
    db_scan = XRayScan(
        patient_id=patient.id,
        image_name=file.filename,
        image_path=web_image_path,
        classification=result["class"],
        confidence=result["confidence"],
        heatmap_path=web_heatmap_path,
        explanation=result["explanation"]
    )
    db.add(db_scan)
    db.commit()
    db.refresh(db_scan)

    return {
        "id": db_scan.id,
        "image_name": db_scan.image_name,
        "image_path": db_scan.image_path,
        "classification": db_scan.classification,
        "confidence": db_scan.confidence,
        "heatmap_path": db_scan.heatmap_path,
        "explanation": db_scan.explanation,
        "probabilities": result["probabilities"],
        "created_at": db_scan.created_at
    }

@router.get("/history", response_model=List[dict])
def get_xrays_history(
    *,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can query scan history.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        return []

    scans = db.query(XRayScan).filter(XRayScan.patient_id == patient.id).order_by(XRayScan.created_at.desc()).all()
    
    results = []
    for s in scans:
        results.append({
            "id": s.id,
            "image_name": s.image_name,
            "image_path": s.image_path,
            "classification": s.classification,
            "confidence": s.confidence,
            "heatmap_path": s.heatmap_path,
            "explanation": s.explanation,
            "created_at": s.created_at
        })
    return results

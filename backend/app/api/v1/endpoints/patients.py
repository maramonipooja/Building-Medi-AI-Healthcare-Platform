from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, Patient
from app.schemas.user import Patient as PatientSchema, PatientBase

router = APIRouter()

@router.get("/profile", response_model=PatientSchema)
def get_patient_profile(
    *,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="User is not a patient")
    
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        # Create profile on-the-fly if missing
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        db.commit()
        db.refresh(patient)
        
    return patient

@router.put("/profile", response_model=PatientSchema)
def update_patient_profile(
    *,
    db: Session = Depends(deps.get_db),
    profile_in: PatientBase,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="User is not a patient")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        
    if profile_in.date_of_birth is not None:
        patient.date_of_birth = profile_in.date_of_birth
    if profile_in.gender is not None:
        patient.gender = profile_in.gender
    if profile_in.weight is not None:
        patient.weight = profile_in.weight
    if profile_in.height is not None:
        patient.height = profile_in.height
    if profile_in.medical_history is not None:
        patient.medical_history = profile_in.medical_history
        
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient

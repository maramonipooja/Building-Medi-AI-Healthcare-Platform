import json
from datetime import datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, Patient, Doctor
from app.models.appointment import Appointment, Prescription
from app.models.reminder import MedicineReminder
from app.schemas.appointment import Appointment as AppointmentSchema, AppointmentCreate, AppointmentUpdate, PrescriptionCreate

router = APIRouter()

# --- Common Endpoints ---

@router.get("/doctors", response_model=List[dict])
def list_doctors(
    db: Session = Depends(deps.get_db),
    specialty: Optional[str] = None,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    query = db.query(Doctor).join(User)
    if specialty:
        query = query.filter(Doctor.specialty.ilike(f"%{specialty}%"))
        
    doctors = query.all()
    results = []
    for d in doctors:
        results.append({
            "id": d.id,
            "full_name": d.user.full_name,
            "specialty": d.specialty,
            "bio": d.bio,
            "consultation_fee": d.consultation_fee,
            "availability": json.loads(d.availability)
        })
    return results

@router.get("/", response_model=List[dict])
def get_appointments(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role == "patient":
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not patient:
            return []
        appointments = db.query(Appointment).filter(Appointment.patient_id == patient.id).order_by(Appointment.appointment_time.desc()).all()
    elif current_user.role == "doctor":
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
        appointments = db.query(Appointment).filter(Appointment.doctor_id == doctor.id).order_by(Appointment.appointment_time.desc()).all()
    else: # admin
        appointments = db.query(Appointment).order_by(Appointment.appointment_time.desc()).all()

    results = []
    for appt in appointments:
        results.append({
            "id": appt.id,
            "patient_id": appt.patient_id,
            "patient_name": appt.patient.user.full_name,
            "doctor_id": appt.doctor_id,
            "doctor_name": appt.doctor.user.full_name,
            "specialty": appt.doctor.specialty,
            "appointment_time": appt.appointment_time,
            "status": appt.status,
            "notes": appt.notes,
            "prescription": {
                "id": appt.prescription.id,
                "medicines": json.loads(appt.prescription.medicines),
                "notes": appt.prescription.notes
            } if appt.prescription else None
        })
    return results

# --- Patient Specific Endpoints ---

@router.post("/", response_model=AppointmentSchema)
def book_appointment(
    *,
    db: Session = Depends(deps.get_db),
    appt_in: AppointmentCreate,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can book appointments.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    # Verify doctor exists
    doctor = db.query(Doctor).filter(Doctor.id == appt_in.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    db_appt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_time=appt_in.appointment_time,
        notes=appt_in.notes,
        status="pending"
    )
    db.add(db_appt)
    db.commit()
    db.refresh(db_appt)
    return db_appt

@router.put("/{appt_id}/cancel")
def cancel_appointment(
    appt_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Validate ownership
    if current_user.role == "patient":
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not patient or appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Unauthorized action")
    elif current_user.role == "doctor":
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor or appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Unauthorized action")

    appt.status = "cancelled"
    db.add(appt)
    db.commit()
    return {"message": "Appointment has been cancelled successfully."}

# --- Doctor Specific Endpoints ---

@router.put("/{appt_id}/status")
def update_status(
    appt_id: int,
    status_update: AppointmentUpdate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "doctor":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only doctors can approve/reject appointments.")

    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    
    if not appt or appt.doctor_id != doctor.id:
        raise HTTPException(status_code=404, detail="Appointment not found or not assigned to this doctor.")

    if status_update.status not in ["accepted", "rejected"]:
        raise HTTPException(status_code=400, detail="Invalid status option. Must be 'accepted' or 'rejected'.")

    appt.status = status_update.status
    if status_update.notes:
        appt.notes = status_update.notes
        
    db.add(appt)
    db.commit()
    return {"message": f"Appointment status updated to {status_update.status}."}

@router.post("/{appt_id}/complete")
def complete_appointment(
    appt_id: int,
    prescription_in: PrescriptionCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "doctor":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only doctors can complete appointments.")

    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    
    if not appt or appt.doctor_id != doctor.id:
        raise HTTPException(status_code=404, detail="Appointment not found or not assigned to this doctor.")

    # Complete appointment
    appt.status = "completed"
    
    # Save prescription
    db_prescription = Prescription(
        appointment_id=appt.id,
        doctor_id=doctor.id,
        patient_id=appt.patient_id,
        medicines=prescription_in.medicines, # JSON string
        notes=prescription_in.notes
    )
    db.add(db_prescription)
    db.add(appt)
    db.commit()

    # Automatically add medicine reminders for the patient
    try:
        meds_list = json.loads(prescription_in.medicines)
        for med in meds_list:
            reminder = MedicineReminder(
                patient_id=appt.patient_id,
                medicine_name=med.get("name"),
                dosage=med.get("dosage", "1 dose"),
                frequency=med.get("frequency", "Daily"),
                time_of_day=med.get("time_of_day", "09:00"),
                start_date=datetime.now().strftime("%Y-%m-%d"),
                end_date=med.get("end_date", datetime.now().strftime("%Y-%m-%d")),
                is_active=True
            )
            db.add(reminder)
        db.commit()
    except Exception as e:
        print(f"Failed to automatically create reminders: {e}")

    return {"message": "Appointment completed and prescription issued."}

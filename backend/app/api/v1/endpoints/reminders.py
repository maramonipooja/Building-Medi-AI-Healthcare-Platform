from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, Patient
from app.models.reminder import MedicineReminder
from app.schemas.reminder import MedicineReminder as ReminderSchema, MedicineReminderCreate

router = APIRouter()

@router.get("/", response_model=List[ReminderSchema])
def get_reminders(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients have medicine reminders.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        return []
        
    reminders = db.query(MedicineReminder).filter(MedicineReminder.patient_id == patient.id).all()
    return reminders

@router.post("/", response_model=ReminderSchema)
def create_reminder(
    *,
    db: Session = Depends(deps.get_db),
    reminder_in: MedicineReminderCreate,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can create reminders.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
        
    db_reminder = MedicineReminder(
        patient_id=patient.id,
        medicine_name=reminder_in.medicine_name,
        dosage=reminder_in.dosage,
        frequency=reminder_in.frequency,
        time_of_day=reminder_in.time_of_day,
        start_date=reminder_in.start_date,
        end_date=reminder_in.end_date,
        is_active=reminder_in.is_active
    )
    db.add(db_reminder)
    db.commit()
    db.refresh(db_reminder)
    return db_reminder

@router.put("/{reminder_id}/toggle", response_model=ReminderSchema)
def toggle_reminder(
    reminder_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can manage reminders.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    reminder = db.query(MedicineReminder).filter(MedicineReminder.id == reminder_id).first()
    
    if not reminder or reminder.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Reminder not found or unauthorized.")
        
    reminder.is_active = not reminder.is_active
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    return reminder

@router.delete("/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if current_user.role != "patient":
        raise HTTPException(status_code=400, detail="Only patients can delete reminders.")
        
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    reminder = db.query(MedicineReminder).filter(MedicineReminder.id == reminder_id).first()
    
    if not reminder or reminder.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Reminder not found or unauthorized.")
        
    db.delete(reminder)
    db.commit()
    return {"message": "Reminder deleted successfully."}

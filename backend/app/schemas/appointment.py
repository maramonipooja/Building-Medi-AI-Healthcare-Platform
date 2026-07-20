from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# Prescription Schemas
class PrescriptionBase(BaseModel):
    medicines: str  # JSON String representing medicine details
    notes: Optional[str] = None

class PrescriptionCreate(PrescriptionBase):
    appointment_id: int
    doctor_id: int
    patient_id: int

class Prescription(PrescriptionBase):
    id: int
    appointment_id: int
    doctor_id: int
    patient_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Appointment Schemas
class AppointmentBase(BaseModel):
    doctor_id: int
    appointment_time: datetime
    notes: Optional[str] = None

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    status: str  # pending, accepted, rejected, completed
    notes: Optional[str] = None

class Appointment(AppointmentBase):
    id: int
    patient_id: int
    status: str
    created_at: datetime
    prescription: Optional[Prescription] = None

    class Config:
        from_attributes = True

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MedicineReminderBase(BaseModel):
    medicine_name: str
    dosage: str
    frequency: str
    time_of_day: str
    start_date: str
    end_date: str
    is_active: bool = True

class MedicineReminderCreate(MedicineReminderBase):
    pass

class MedicineReminder(MedicineReminderBase):
    id: int
    patient_id: int
    created_at: datetime

    class Config:
        from_attributes = True

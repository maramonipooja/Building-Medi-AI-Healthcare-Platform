from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MedicalReportBase(BaseModel):
    file_name: str
    file_path: str
    extracted_data: str  # JSON String
    ai_summary: Optional[str] = None
    health_score: int

class MedicalReport(MedicalReportBase):
    id: int
    patient_id: int
    created_at: datetime

    class Config:
        from_attributes = True

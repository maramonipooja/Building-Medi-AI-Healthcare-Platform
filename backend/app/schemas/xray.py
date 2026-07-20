from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class XRayScanBase(BaseModel):
    image_name: str
    image_path: str
    classification: str
    confidence: float
    heatmap_path: str
    explanation: Optional[str] = None

class XRayScan(XRayScanBase):
    id: int
    patient_id: int
    created_at: datetime

    class Config:
        from_attributes = True

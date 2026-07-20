from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# Patient Profile Schemas
class PatientBase(BaseModel):
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    weight: Optional[float] = None
    height: Optional[float] = None
    medical_history: Optional[str] = None

class PatientCreate(PatientBase):
    pass

class Patient(PatientBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

# Doctor Profile Schemas
class DoctorBase(BaseModel):
    specialty: str
    license_number: str
    bio: Optional[str] = None
    consultation_fee: float
    availability: Optional[str] = None  # JSON string

class DoctorCreate(DoctorBase):
    pass

class Doctor(DoctorBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "patient"

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None

class User(UserBase):
    id: int
    is_verified: bool
    created_at: datetime
    patient_profile: Optional[Patient] = None
    doctor_profile: Optional[Doctor] = None

    class Config:
        from_attributes = True

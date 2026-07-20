import json
from datetime import timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core import security
from app.core.config import settings
from app.api import deps
from app.models.user import User, Patient, Doctor
from app.schemas.user import User as UserSchema, UserCreate, Token, UserUpdate

router = APIRouter()

@router.post("/register", response_model=UserSchema)
def register_user(
    *,
    db: Session = Depends(deps.get_db),
    user_in: UserCreate
) -> Any:
    # Check if user already exists
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="A user with this email address already exists in the system."
        )
        
    db_obj = User(
        email=user_in.email,
        hashed_password=security.get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        is_verified=True # Auto-verify for ease of use/demonstration
    )
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)

    # Initialize patient or doctor profile based on selected role
    if db_obj.role == "patient":
        patient_profile = Patient(
            user_id=db_obj.id,
            date_of_birth="",
            gender="",
            weight=0.0,
            height=0.0,
            medical_history=""
        )
        db.add(patient_profile)
    elif db_obj.role == "doctor":
        doctor_profile = Doctor(
            user_id=db_obj.id,
            specialty="General Medicine",
            license_number=f"LIC-{db_obj.id}999",
            consultation_fee=100.0,
            bio="Medical practitioner.",
            availability=json.dumps([
                {"day": "Monday", "slots": ["09:00", "10:00", "11:00", "14:00"]},
                {"day": "Wednesday", "slots": ["09:00", "10:00", "11:00", "14:00"]}
            ])
        )
        db.add(doctor_profile)
        
    db.commit()
    db.refresh(db_obj)
    return db_obj

@router.post("/login", response_model=Token)
def login(
    db: Session = Depends(deps.get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password"
        )
    elif not user.is_verified:
        raise HTTPException(
            status_code=400,
            detail="User account is unverified"
        )
        
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user.email, expires_delta=access_token_expires
        ),
        "token_type": "bearer"
    }

@router.get("/me", response_model=UserSchema)
def read_user_me(
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    return current_user

@router.put("/me", response_model=UserSchema)
def update_user_me(
    *,
    db: Session = Depends(deps.get_db),
    user_in: UserUpdate,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    if user_in.full_name is not None:
        current_user.full_name = user_in.full_name
    if user_in.email is not None:
        # Check if email is already taken by another user
        existing_user = db.query(User).filter(User.email == user_in.email).first()
        if existing_user and existing_user.id != current_user.id:
            raise HTTPException(status_code=400, detail="Email already registered")
        current_user.email = user_in.email
    if user_in.password is not None:
        current_user.hashed_password = security.get_password_hash(user_in.password)
        
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/forgot-password")
def forgot_password(email: str, db: Session = Depends(deps.get_db)) -> Any:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Email not registered")
    # Simulate sending reset link
    return {"message": f"Password reset link generated and simulated for {email}. Reset link: http://localhost:5173/reset-password?email={email}"}

@router.post("/reset-password")
def reset_password(email: str, new_password: str, db: Session = Depends(deps.get_db)) -> Any:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = security.get_password_hash(new_password)
    db.add(user)
    db.commit()
    return {"message": "Password has been reset successfully."}

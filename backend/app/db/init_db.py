import json
from sqlalchemy.orm import Session
from app.core.database import Base, engine, SessionLocal
from app.core.security import get_password_hash
from app.models.user import User, Patient, Doctor
from app.models.appointment import Appointment, Prescription
from app.models.report import MedicalReport
from app.models.xray import XRayScan
from app.models.reminder import MedicineReminder

def init_db(db: Session) -> None:
    # Create all tables
    Base.metadata.create_all(bind=engine)

    # 1. Seed Admin
    admin_user = db.query(User).filter(User.email == "admin@mediai.com").first()
    if not admin_user:
        admin_user = User(
            email="admin@mediai.com",
            hashed_password=get_password_hash("admin123"),
            full_name="System Admin",
            role="admin",
            is_verified=True
        )
        db.add(admin_user)

    # 2. Seed Doctor 1 (Cardiologist)
    doc1_user = db.query(User).filter(User.email == "doctor.smith@mediai.com").first()
    if not doc1_user:
        doc1_user = User(
            email="doctor.smith@mediai.com",
            hashed_password=get_password_hash("doctor123"),
            full_name="Dr. Alice Smith",
            role="doctor",
            is_verified=True
        )
        db.add(doc1_user)
        db.flush()

        doc1_profile = Doctor(
            user_id=doc1_user.id,
            specialty="Cardiology",
            license_number="LIC12345",
            consultation_fee=150.0,
            bio="Board-certified Cardiologist with 12+ years of experience specializing in hypertension, chronic heart disease, and preventative cardiac care.",
            availability=json.dumps([
                {"day": "Monday", "slots": ["09:00", "10:00", "11:00", "14:00", "15:00"]},
                {"day": "Wednesday", "slots": ["09:00", "10:00", "11:00", "14:00", "15:00"]},
                {"day": "Friday", "slots": ["09:00", "10:00", "11:00"]}
            ])
        )
        db.add(doc1_profile)

    # 3. Seed Doctor 2 (Pulmonologist)
    doc2_user = db.query(User).filter(User.email == "doctor.jones@mediai.com").first()
    if not doc2_user:
        doc2_user = User(
            email="doctor.jones@mediai.com",
            hashed_password=get_password_hash("doctor123"),
            full_name="Dr. Robert Jones",
            role="doctor",
            is_verified=True
        )
        db.add(doc2_user)
        db.flush()

        doc2_profile = Doctor(
            user_id=doc2_user.id,
            specialty="Pulmonology",
            license_number="LIC67890",
            consultation_fee=130.0,
            bio="Leading pulmonology specialist focused on asthma, COPD, pneumonia diagnosis, and clinical interpretation of chest diagnostic scans.",
            availability=json.dumps([
                {"day": "Tuesday", "slots": ["10:00", "11:00", "13:00", "14:00", "15:00"]},
                {"day": "Thursday", "slots": ["10:00", "11:00", "13:00", "14:00", "15:00"]}
            ])
        )
        db.add(doc2_profile)

    # 4. Seed Doctor 3 (General Physician)
    doc3_user = db.query(User).filter(User.email == "doctor.davis@mediai.com").first()
    if not doc3_user:
        doc3_user = User(
            email="doctor.davis@mediai.com",
            hashed_password=get_password_hash("doctor123"),
            full_name="Dr. Sarah Davis",
            role="doctor",
            is_verified=True
        )
        db.add(doc3_user)
        db.flush()

        doc3_profile = Doctor(
            user_id=doc3_user.id,
            specialty="General Medicine",
            license_number="LIC11223",
            consultation_fee=100.0,
            bio="Experienced family practitioner offering comprehensive general health consults, wellness guidance, and preventative primary care.",
            availability=json.dumps([
                {"day": "Monday", "slots": ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]},
                {"day": "Tuesday", "slots": ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]},
                {"day": "Thursday", "slots": ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]}
            ])
        )
        db.add(doc3_profile)

    # 5. Seed Patient
    patient_user = db.query(User).filter(User.email == "patient@mediai.com").first()
    if not patient_user:
        patient_user = User(
            email="patient@mediai.com",
            hashed_password=get_password_hash("patient123"),
            full_name="John Doe",
            role="patient",
            is_verified=True
        )
        db.add(patient_user)
        db.flush()

        patient_profile = Patient(
            user_id=patient_user.id,
            date_of_birth="1990-05-15",
            gender="Male",
            weight=78.5,
            height=180.0,
            medical_history="Allergic to penicillin. No major past surgeries."
        )
        db.add(patient_profile)

    db.commit()
    print("Database tables initialized and seeded successfully.")

if __name__ == "__main__":
    db = SessionLocal()
    init_db(db)
    db.close()

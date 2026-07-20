from fastapi import APIRouter
from app.api.v1.endpoints import auth
from app.api.v1.endpoints import patients
from app.api.v1.endpoints import symptoms
from app.api.v1.endpoints import reports
from app.api.v1.endpoints import xray
from app.api.v1.endpoints import chatbot
from app.api.v1.endpoints import appointments
from app.api.v1.endpoints import reminders
from app.api.v1.endpoints import dashboard

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(patients.router, prefix="/patients", tags=["patients"])
api_router.include_router(symptoms.router, prefix="/symptoms", tags=["symptoms"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
api_router.include_router(xray.router, prefix="/xray", tags=["xray"])
api_router.include_router(chatbot.router, prefix="/chatbot", tags=["chatbot"])
api_router.include_router(appointments.router, prefix="/appointments", tags=["appointments"])
api_router.include_router(reminders.router, prefix="/reminders", tags=["reminders"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])

from typing import Any, List
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.api import deps
from app.models.user import User
from ml_models.symptom_checker.model import SymptomPredictor

router = APIRouter()

# Instantiate predictor (will trigger internal training if missing)
predictor = SymptomPredictor()

class SymptomCheckRequest(BaseModel):
    age: int
    gender: str
    weight: float
    height: float
    symptoms: List[str]

@router.post("/check", response_model=dict)
def check_symptoms(
    *,
    request: SymptomCheckRequest,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    # Run Scikit-Learn prediction + SHAP/fallback analysis
    prediction_result = predictor.predict(
        age=request.age,
        gender=request.gender,
        weight=request.weight,
        height=request.height,
        active_symptoms=request.symptoms
    )
    return prediction_result

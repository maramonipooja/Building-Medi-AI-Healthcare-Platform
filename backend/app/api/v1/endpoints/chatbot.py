from typing import Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.api import deps
from app.models.user import User
from ml_models.chatbot.rag import MedicalRAGEngine

router = APIRouter()
rag_engine = MedicalRAGEngine()

class ChatRequest(BaseModel):
    message: str

@router.post("/query", response_model=dict)
def query_chatbot(
    *,
    request: ChatRequest,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    # Query RAG engine
    response = rag_engine.query(request.message)
    return response

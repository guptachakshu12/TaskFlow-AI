
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from auth import get_current_user
from models import User
from rag.chatbot import ask_chatbot

router = APIRouter(
    prefix="/chat",
    tags=["RAG Chatbot"]
)


class ChatRequest(BaseModel):
    question: str


@router.post("/")
def chat(
    request: ChatRequest,
    current_user: User = Depends(get_current_user)
):

    answer = ask_chatbot(
        question=request.question,
        role=current_user.role,
        manager_id=(
            current_user.id
            if current_user.role == "manager"
            else None
        ),
        employee_id=(
            current_user.id
            if current_user.role == "employee"
            else None
        )
    )

    return {
        "question": request.question,
        "answer": answer
    }

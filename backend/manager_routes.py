
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import UserResponse
from auth import get_current_user

router = APIRouter(
    prefix="/manager",
    tags=["Manager"]
)


@router.get("/employees", response_model=list[UserResponse])
def get_employees(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "manager":
        raise HTTPException(
            status_code=403,
            detail="Only Managers can view this list"
        )

    employees = (
        db.query(User)
        .filter(
            User.manager_id == current_user.id,
            User.role == "employee"
        )
        .order_by(User.id.desc())
        .all()
    )

    return employees

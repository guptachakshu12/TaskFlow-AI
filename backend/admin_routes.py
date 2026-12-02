
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from database import get_db
from models import User
from auth import hash_password, get_current_user

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


# -------------------------
# REQUEST MODELS
# -------------------------

class ManagerCreate(BaseModel):
    name: str
    email: str
    password: str = Field(min_length=8)


class EmployeeCreate(BaseModel):
    name: str
    email: str
    password: str = Field(min_length=8)
    manager_id: int


# -------------------------
# ADMIN AUTHORIZATION
# -------------------------

def verify_admin(current_user: User):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Admin can perform this action"
        )


# -------------------------
# CREATE MANAGER
# -------------------------

@router.post("/create-manager")
def create_manager(
    data: ManagerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_admin(current_user)

    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_manager = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role="manager"
    )

    db.add(new_manager)
    db.commit()
    db.refresh(new_manager)

    return {
        "message": "Manager created successfully!",
        "manager": {
            "id": new_manager.id,
            "name": new_manager.name,
            "email": new_manager.email,
            "role": new_manager.role
        }
    }


# -------------------------
# GET ALL MANAGERS
# -------------------------

@router.get("/managers")
def get_all_managers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_admin(current_user)

    managers = db.query(User).filter(
        User.role == "manager"
    ).order_by(User.id.desc()).all()

    return [
        {
            "id": manager.id,
            "name": manager.name,
            "email": manager.email,
            "role": manager.role,
            "total_employees": db.query(User).filter(
                User.manager_id == manager.id,
                User.role == "employee"
            ).count()
        }
        for manager in managers
    ]


# -------------------------
# CREATE EMPLOYEE
# -------------------------

@router.post("/create-employee")
def create_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_admin(current_user)

    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    manager = db.query(User).filter(
        User.id == data.manager_id,
        User.role == "manager"
    ).first()

    if not manager:
        raise HTTPException(
            status_code=404,
            detail="Selected manager not found"
        )

    new_employee = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role="employee",
        manager_id=manager.id
    )

    db.add(new_employee)
    db.commit()
    db.refresh(new_employee)

    return {
        "message": "Employee created successfully!",
        "employee": {
            "id": new_employee.id,
            "name": new_employee.name,
            "email": new_employee.email,
            "role": new_employee.role,
            "manager_id": new_employee.manager_id,
            "manager_name": manager.name
        }
    }


# -------------------------
# GET ALL EMPLOYEES
# -------------------------

@router.get("/employees")
def get_all_employees(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_admin(current_user)

    employees = db.query(User).filter(
        User.role == "employee"
    ).order_by(User.id.desc()).all()

    result = []

    for employee in employees:
        manager = db.query(User).filter(
            User.id == employee.manager_id
        ).first()

        result.append({
            "id": employee.id,
            "name": employee.name,
            "email": employee.email,
            "role": employee.role,
            "manager_id": employee.manager_id,
            "manager_name": manager.name if manager else "Unassigned"
        })

    return result

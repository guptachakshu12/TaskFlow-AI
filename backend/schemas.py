
from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime


# Public employee signup
class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str


# Login
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# Create manager or employee
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


# User response - never expose password_hash
class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    manager_id: int | None = None

    model_config = ConfigDict(from_attributes=True)


# Create Task
class TaskCreate(BaseModel):
    title: str
    description: str | None = None
    priority: str = "medium"
    due_date: datetime | None = None
    assigned_to: int


# Update Task Status
class TaskStatusUpdate(BaseModel):
    status: str


# Task Response
class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    status: str
    priority: str
    due_date: datetime | None = None
    assigned_to: int
    created_by: int
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

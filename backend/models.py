
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text
from sqlalchemy.sql import func

from database import Base


# Users table: Admin, Managers and Employees
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)

    # Roles: admin, manager, employee
    role = Column(String, default="employee", nullable=False)

    # Employees belong to a manager
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)


# Tasks table
class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)

    status = Column(String, default="pending")
    priority = Column(String, default="medium")

    due_date = Column(DateTime, nullable=True)

    # Employee to whom the task is assigned
    assigned_to = Column(Integer, ForeignKey("users.id"))

    # User who created the task
    created_by = Column(Integer, ForeignKey("users.id"))

    created_at = Column(DateTime, server_default=func.now())


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from langchain_core.documents import Document

from database import get_db
from models import User, Task
from schemas import TaskCreate, TaskStatusUpdate, TaskResponse
from auth import get_current_user
from rag.vector_store import add_documents


router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)


# Convert task into a document for Gemini embeddings
def index_task(task):

    document = Document(
        page_content=f"""
        Task Title: {task.title}
        Description: {task.description}
        Priority: {task.priority}
        Status: {task.status}
        Due Date: {task.due_date}
        """,
        metadata={
            "manager_id": task.created_by,
            "employee_id": task.assigned_to,
            "task_id": task.id
        }
    )

    add_documents(
        documents=[document],
        ids=[str(task.id)]
    )


# 1. Manager creates and assigns a task
@router.post("/create", response_model=TaskResponse)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "manager":
        raise HTTPException(
            status_code=403,
            detail="Only managers can create tasks"
        )

    # Check whether employee belongs to this manager
    employee = db.query(User).filter(
        User.id == data.assigned_to,
        User.manager_id == current_user.id,
        User.role == "employee"
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found under your management"
        )

    if data.priority not in ["low", "medium", "high"]:
        raise HTTPException(
            status_code=400,
            detail="Priority must be low, medium, or high"
        )

    new_task = Task(
        title=data.title,
        description=data.description,
        priority=data.priority,
        due_date=data.due_date,
        assigned_to=data.assigned_to,
        created_by=current_user.id,
        status="pending"
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    # Store task in ChromaDB using Gemini embeddings
    index_task(new_task)

    return new_task


# 2. Manager views tasks created by them
@router.get("/manager", response_model=list[TaskResponse])
def get_manager_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "manager":
        raise HTTPException(
            status_code=403,
            detail="Only managers can view these tasks"
        )

    tasks = db.query(Task).filter(
        Task.created_by == current_user.id
    ).all()

    return tasks


# 3. Employee views their assigned tasks
@router.get("/employee", response_model=list[TaskResponse])
def get_employee_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can view their tasks"
        )

    tasks = db.query(Task).filter(
        Task.assigned_to == current_user.id
    ).all()

    return tasks


# 4. Employee updates task status
@router.put("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    data: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can update task status"
        )

    if data.status not in ["pending", "in_progress", "completed"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid task status"
        )

    task = db.query(Task).filter(
        Task.id == task_id,
        Task.assigned_to == current_user.id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found or not assigned to you"
        )

    task.status = data.status

    db.commit()
    db.refresh(task)

    # Update task information in ChromaDB
    index_task(task)

    return task

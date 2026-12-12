
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from uuid import uuid4

from .rag import generate_answer
from .database import Base, engine, get_db
from . import models, auth


# ==========================================
# 1. DATABASE CONFIGURATION
# ==========================================

Base.metadata.create_all(bind=engine)


# ==========================================
# 2. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="RAG Server IT Helpdesk",
    description="AI-powered IT Helpdesk Application",
    version="1.0.0"
)


# ==========================================
# 3. CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 4. REQUEST SCHEMAS
# ==========================================

class TicketCreate(BaseModel):
    requester: str = Field(min_length=2)
    category: str
    description: str = Field(min_length=5)
    location: str | None = None


class ChatRequest(BaseModel):
    question: str = Field(min_length=3)


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# ==========================================
# 5. ROOT & HEALTH CHECK
# ==========================================

@app.get("/")
def root():
    return {
        "message": "RAG Server IT Helpdesk is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# ==========================================
# 6. AUTHENTICATION - REGISTER
# ==========================================

@app.post("/auth/register", status_code=201)
def register(
    request: RegisterRequest,
    db: Session = Depends(get_db)
):

    existing_user = db.query(models.User).filter(
        (models.User.username == request.username) |
        (models.User.email == request.email)
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username atau email sudah digunakan."
        )

    new_user = models.User(
        id=str(uuid4()),
        username=request.username,
        email=request.email,
        hashed_password=auth.hash_password(request.password),
        role="user",
        is_active=True,
        created_at=datetime.now(timezone.utc)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Registrasi berhasil.",
        "user": {
            "id": new_user.id,
            "username": new_user.username,
            "email": new_user.email,
            "role": new_user.role
        }
    }


# ==========================================
# 7. AUTHENTICATION - LOGIN
# ==========================================

@app.post("/auth/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    user = db.query(models.User).filter(
        models.User.username == form_data.username
    ).first()

    if (
        user is None
        or not auth.verify_password(
            form_data.password,
            user.hashed_password
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun tidak aktif."
        )

    access_token = auth.create_access_token(user)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }


# ==========================================
# 8. AUTHENTICATION - CURRENT USER
# ==========================================

@app.get("/auth/me")
def get_my_profile(
    current_user: models.User = Depends(auth.get_current_user)
):

    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "role": current_user.role,
        "is_active": current_user.is_active
    }


# ==========================================
# 9. CREATE TICKET
# ==========================================

@app.post("/tickets")
def create_ticket(
    ticket: TicketCreate,
    db: Session = Depends(get_db)
):

    new_ticket = models.Ticket(
        id=str(uuid4()),
        requester=ticket.requester,
        category=ticket.category,
        description=ticket.description,
        location=ticket.location,
        status="open",
        created_at=datetime.now(timezone.utc)
    )

    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)

    return {
        "message": "Ticket successfully created",
        "data": {
            "id": new_ticket.id,
            "requester": new_ticket.requester,
            "category": new_ticket.category,
            "description": new_ticket.description,
            "location": new_ticket.location,
            "status": new_ticket.status,
            "created_at": new_ticket.created_at
        }
    }


# ==========================================
# 10. GET ALL TICKETS
# ==========================================

@app.get("/tickets")
def get_tickets(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(auth.get_current_admin)
):

    all_tickets = db.query(models.Ticket).all()

    return {
        "total": len(all_tickets),
        "data": [
            {
                "id": ticket.id,
                "requester": ticket.requester,
                "category": ticket.category,
                "description": ticket.description,
                "location": ticket.location,
                "status": ticket.status,
                "created_at": ticket.created_at
            }
            for ticket in all_tickets
        ]
    }


# ==========================================
# 11. UPDATE TICKET STATUS
# ==========================================

@app.patch("/tickets/{ticket_id}/status")
def update_ticket_status(
    ticket_id: str,
    status: str,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(auth.get_current_admin)
):

    ticket = db.query(models.Ticket).filter(
        models.Ticket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    allowed_statuses = [
        "open",
        "in_progress",
        "resolved"
    ]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid status"
        )

    ticket.status = status

    db.commit()
    db.refresh(ticket)

    return {
        "message": "Ticket status successfully updated",
        "data": {
            "id": ticket.id,
            "requester": ticket.requester,
            "category": ticket.category,
            "status": ticket.status
        }
    }


# ==========================================
# 12. GET TICKET DETAIL
# ==========================================

@app.get("/tickets/{ticket_id}")
def get_ticket_detail(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(auth.get_current_admin)
):

    ticket = db.query(models.Ticket).filter(
        models.Ticket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    return {
        "data": {
            "id": ticket.id,
            "requester": ticket.requester,
            "category": ticket.category,
            "description": ticket.description,
            "location": ticket.location,
            "status": ticket.status,
            "created_at": ticket.created_at
        }
    }


# ==========================================
# 13. DELETE TICKET
# ==========================================

@app.delete("/tickets/{ticket_id}")
def delete_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(auth.get_current_admin)
):

    ticket = db.query(models.Ticket).filter(
        models.Ticket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    db.delete(ticket)
    db.commit()

    return {
        "message": "Ticket successfully deleted",
        "ticket_id": ticket_id
    }


# ==========================================
# 14. AI HELPDESK CHAT
# ==========================================

@app.post("/chat")
def chat_with_ai(request: ChatRequest):

    answer = generate_answer(request.question)

    return {
        "question": request.question,
        "answer": answer
    }

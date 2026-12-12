
from sqlalchemy import (
    Column,
    String,
    DateTime,
    Boolean
)
from datetime import datetime, timezone
from .database import Base


# ==========================================
# 1. TICKET MODEL
# ==========================================

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(
        String,
        primary_key=True,
        index=True
    )

    requester = Column(
        String,
        nullable=False
    )

    category = Column(
        String,
        nullable=False
    )

    description = Column(
        String,
        nullable=False
    )

    location = Column(
        String,
        nullable=True
    )

    status = Column(
        String,
        default="open"
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# ==========================================
# 2. USER MODEL
# ==========================================

class User(Base):
    __tablename__ = "users"

    id = Column(
        String,
        primary_key=True,
        index=True
    )

    username = Column(
        String,
        unique=True,
        index=True,
        nullable=False
    )

    email = Column(
        String,
        unique=True,
        index=True,
        nullable=False
    )

    hashed_password = Column(
        String,
        nullable=False
    )

    role = Column(
        String,
        default="user",
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

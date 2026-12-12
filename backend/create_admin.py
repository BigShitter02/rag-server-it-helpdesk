
from getpass import getpass
from uuid import uuid4
from datetime import datetime, timezone

from .database import SessionLocal
from . import models
from .auth import hash_password


def create_admin():
    db = SessionLocal()

    try:
        print("\n=== CREATE ADMIN ACCOUNT ===")

        username = input("Admin username: ").strip()
        email = input("Admin email: ").strip()
        password = getpass("Admin password: ")
        confirm_password = getpass("Confirm password: ")

        if len(username) < 3:
            print("Username minimal 3 karakter.")
            return

        if len(password) < 8:
            print("Password minimal 8 karakter.")
            return

        if password != confirm_password:
            print("Password tidak cocok.")
            return

        existing_user = db.query(models.User).filter(
            (models.User.username == username) |
            (models.User.email == email)
        ).first()

        if existing_user:
            print("Username atau email sudah digunakan.")
            return

        admin = models.User(
            id=str(uuid4()),
            username=username,
            email=email,
            hashed_password=hash_password(password),
            role="admin",
            is_active=True,
            created_at=datetime.now(timezone.utc)
        )

        db.add(admin)
        db.commit()

        print("\nAdmin berhasil dibuat!")
        print(f"Username : {username}")
        print(f"Email    : {email}")
        print("Role     : admin")

    except Exception as error:
        db.rollback()
        print(f"Terjadi kesalahan: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()

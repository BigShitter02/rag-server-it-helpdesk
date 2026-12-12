
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Lokasi database SQLite
DATABASE_URL = "sqlite:///./helpdesk.db"

# Membuat koneksi database
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

# Membuat session database
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base untuk model database
Base = declarative_base()


# Dependency untuk koneksi database
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

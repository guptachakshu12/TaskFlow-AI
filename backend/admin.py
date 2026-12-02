
from database import SessionLocal
from models import User
from auth import hash_password


def create_admin():
    db = SessionLocal()

    try:
        existing_admin = db.query(User).filter(
            User.role == "admin"
        ).first()

        if existing_admin:
            print("Admin account already exists!")
            return

        admin = User(
            name="Admin",
            email="admin@gmail.com",
            password_hash=hash_password("Admin@123"),
            role="admin"
        )

        db.add(admin)
        db.commit()

        print("Admin created successfully!")

    except Exception as e:
        db.rollback()
        print("Error:", e)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()

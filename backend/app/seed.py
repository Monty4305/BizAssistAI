from app.database import Base, SessionLocal, engine
from app.services.seed_service import ensure_seed_data


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        summary = ensure_seed_data(db)
        print("Seed complete:", summary)
    finally:
        db.close()


if __name__ == "__main__":
    main()

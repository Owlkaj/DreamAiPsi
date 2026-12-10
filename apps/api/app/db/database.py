from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def _build_engine(db_url: str):
    is_sqlite = db_url.startswith("sqlite")
    connect_args = {"check_same_thread": False} if is_sqlite else {}
    eng = create_engine(
        db_url,
        connect_args=connect_args,
        future=True,
        pool_pre_ping=True,
    )
    if is_sqlite:
        @event.listens_for(eng, "connect")
        def _set_sqlite_pragma(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()
    return eng


engine = _build_engine(get_settings().effective_database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def reset_db_engine(db_url: str | None = None) -> None:
    global engine
    engine.dispose()
    target_url = db_url or get_settings().effective_database_url
    engine = _build_engine(target_url)
    SessionLocal.configure(bind=engine)


def _ensure_sqlite_migrations() -> None:
    """Adds newly introduced columns to existing local SQLite databases without data loss."""
    if not engine.dialect.name.startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(user_preferences)")).fetchall()
        }
        if cols and "persona_mode" not in cols:
            conn.execute(
                text(
                    "ALTER TABLE user_preferences "
                    "ADD COLUMN persona_mode VARCHAR(32) NOT NULL DEFAULT 'friend'"
                )
            )


def init_db() -> None:
    import app.db.models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_migrations()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

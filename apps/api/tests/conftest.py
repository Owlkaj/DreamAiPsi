from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.db.database import reset_db_engine
from crypto.cipher import reset_cipher_cache


@pytest.fixture()
def test_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    data_dir = tmp_path / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    db_path = data_dir / "dreampsi_test.db"

    monkeypatch.setenv("DREAMPSI_DATA_DIR", str(data_dir))
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_path.as_posix()}")
    monkeypatch.setenv("DREAMPSI_MASTER_KEY", "")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("LLM_MODE", "antigravity")
    monkeypatch.setenv("LLM_BASE_URL", "")
    monkeypatch.setenv("LLM_API_KEY", "")
    monkeypatch.setenv("DREAMPSI_ENABLE_SCHEDULER", "false")

    get_settings.cache_clear()
    reset_cipher_cache()
    reset_db_engine(f"sqlite:///{db_path.as_posix()}")
    return data_dir


@pytest.fixture()
def client(test_env: Path) -> Generator[TestClient, None, None]:
    from app.main import create_app

    app = create_app()
    with TestClient(app) as tc:
        yield tc

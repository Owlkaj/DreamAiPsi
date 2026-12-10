from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = API_DIR.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(API_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    dreampsi_env: str = Field(
        default="development",
        validation_alias=AliasChoices("DREAMPSI_ENV", "NANIA_ENV"),
    )
    dreampsi_host: str = Field(
        default="127.0.0.1",
        validation_alias=AliasChoices("DREAMPSI_HOST", "NANIA_HOST"),
    )
    dreampsi_port: int = Field(
        default=8000,
        validation_alias=AliasChoices("DREAMPSI_PORT", "NANIA_PORT"),
    )

    dreampsi_data_dir: Path = Field(
        default=PROJECT_ROOT / "data",
        validation_alias=AliasChoices("DREAMPSI_DATA_DIR", "NANIA_DATA_DIR"),
    )
    dreampsi_master_key: str = Field(
        default="",
        validation_alias=AliasChoices("DREAMPSI_MASTER_KEY", "NANIA_MASTER_KEY"),
    )
    database_url: str = ""

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    llm_mode: Literal["antigravity", "openai_compatible"] = "antigravity"
    gemini_api_key: str = ""
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = "gemini-4-hydrogen"

    vapid_public_key: str = ""
    vapid_private_key: str = ""
    vapid_claims_sub: str = "mailto:privacy@dreampsi.local"

    dreampsi_enable_scheduler: bool = Field(
        default=True,
        validation_alias=AliasChoices("DREAMPSI_ENABLE_SCHEDULER", "NANIA_ENABLE_SCHEDULER"),
    )
    dreampsi_timezone: str = Field(
        default="Asia/Jakarta",
        validation_alias=AliasChoices("DREAMPSI_TIMEZONE", "NANIA_TIMEZONE"),
    )

    @property
    def data_dir(self) -> Path:
        self.dreampsi_data_dir.mkdir(parents=True, exist_ok=True)
        return self.dreampsi_data_dir

    @property
    def effective_database_url(self) -> str:
        if self.database_url.strip():
            return self.database_url.strip()
        dreampsi_db = self.data_dir / "dreampsi.db"
        legacy_db = self.data_dir / "nania.db"
        # Preserve existing local nania.db when dreampsi.db does not exist yet.
        db_file = legacy_db if (legacy_db.exists() and not dreampsi_db.exists()) else dreampsi_db
        return f"sqlite:///{db_file.as_posix()}"

    @property
    def master_key_path(self) -> Path:
        return self.data_dir / ".master.key"

    @property
    def vapid_keys_path(self) -> Path:
        return self.data_dir / ".vapid_keys.json"

    @property
    def golden_kb_path(self) -> Path:
        return PROJECT_ROOT / "packages" / "clinical-kb" / "verified_references.json"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()

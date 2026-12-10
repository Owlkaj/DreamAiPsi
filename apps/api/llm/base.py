from __future__ import annotations

from dataclasses import dataclass


@dataclass
class LLMRuntimeConfig:
    mode: str = "antigravity"
    model: str = ""
    base_url: str = ""
    api_key: str = ""


@dataclass
class LLMHealthStatus:
    mode: str
    ready: bool
    detail: str


@dataclass
class LLMResult:
    text: str
    provider: str
    used_fallback: bool = False
    fallback_reason: str | None = None

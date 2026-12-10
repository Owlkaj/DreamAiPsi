from __future__ import annotations

import httpx

from llm.base import LLMHealthStatus, LLMResult, LLMRuntimeConfig


def check_openai_compatible_health(config: LLMRuntimeConfig) -> LLMHealthStatus:
    base_url = config.base_url.strip()
    model = config.model.strip()
    if not base_url:
        return LLMHealthStatus(
            mode="openai_compatible",
            ready=False,
            detail="LLM_BASE_URL belum diisi untuk mode openai_compatible; fallback terstruktur aktif.",
        )
    if not model:
        return LLMHealthStatus(
            mode="openai_compatible",
            ready=False,
            detail="LLM_MODEL belum diisi untuk mode openai_compatible; fallback terstruktur aktif.",
        )
    return LLMHealthStatus(
        mode="openai_compatible",
        ready=True,
        detail=f"openai_compatible endpoint configured ({model})",
    )


def _completions_url(base_url: str) -> str:
    trimmed = base_url.strip().rstrip("/")
    if trimmed.endswith("/chat/completions"):
        return trimmed
    return f"{trimmed}/chat/completions"


async def generate_with_openai_compatible(
    *,
    system_prompt: str,
    user_prompt: str,
    history: list[dict[str, str]] | None,
    config: LLMRuntimeConfig,
    timeout_seconds: float = 30.0,
) -> LLMResult:
    base_url = config.base_url.strip()
    model = config.model.strip()
    if not base_url or not model:
        raise RuntimeError("LLM_BASE_URL atau LLM_MODEL belum dikonfigurasi")

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for msg in history or []:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": user_prompt})

    headers = {"Content-Type": "application/json"}
    if config.api_key.strip():
        headers["Authorization"] = f"Bearer {config.api_key.strip()}"

    async with httpx.AsyncClient(timeout=timeout_seconds) as client:
        resp = await client.post(
            _completions_url(base_url),
            headers=headers,
            json={
                "model": model,
                "messages": messages,
                "temperature": 0.6,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    choices = data.get("choices") or []
    if not choices:
        raise RuntimeError("Endpoint OpenAI-compatible tidak mengembalikan choices")
    content = (choices[0].get("message", {}).get("content") or "").strip()
    if not content:
        raise RuntimeError("Endpoint OpenAI-compatible mengembalikan konten kosong")
    return LLMResult(text=content, provider="openai_compatible", used_fallback=False)

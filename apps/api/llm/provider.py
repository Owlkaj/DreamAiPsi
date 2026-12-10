from __future__ import annotations

from functools import lru_cache

from agents.personas import get_persona_profile
from app.config import get_settings
from llm.antigravity_adapter import check_antigravity_health, generate_with_antigravity
from llm.base import LLMHealthStatus, LLMResult, LLMRuntimeConfig
from llm.fallback import fallback_companion_reply
from llm.openai_adapter import check_openai_compatible_health, generate_with_openai_compatible


class LLMRouter:
    """Modular LLM Provider Adapter supporting google-antigravity and OpenAI-compatible endpoints."""

    def resolve_config(
        self,
        *,
        pref_mode: str | None = None,
        pref_base_url: str | None = None,
        pref_model: str | None = None,
        pref_api_key: str | None = None,
    ) -> LLMRuntimeConfig:
        settings = get_settings()
        mode = (pref_mode or settings.llm_mode or "antigravity").strip()
        if mode not in ("antigravity", "openai_compatible"):
            mode = "antigravity"

        if mode == "antigravity":
            model = (pref_model or settings.llm_model or "").strip()
            api_key = (pref_api_key or settings.gemini_api_key or "").strip()
            base_url = (pref_base_url or "").strip()
        else:
            model = (pref_model or settings.llm_model or "").strip()
            base_url = (pref_base_url or settings.llm_base_url or "").strip()
            api_key = (pref_api_key or settings.llm_api_key or "").strip()

        return LLMRuntimeConfig(
            mode=mode,
            model=model,
            base_url=base_url,
            api_key=api_key,
        )

    def check_health(self, config: LLMRuntimeConfig) -> LLMHealthStatus:
        if config.mode == "openai_compatible":
            return check_openai_compatible_health(config)
        return check_antigravity_health(config)

    async def generate_companion_reply(
        self,
        *,
        config: LLMRuntimeConfig,
        system_prompt: str,
        user_prompt: str,
        history: list[dict[str, str]] | None,
        persona_mode: str = "friend",
        user_message: str,
        modality_tag: str,
        tone_preset: str,
        risk_level: int,
        sleep_guard_triggered: bool,
        over_reliance_triggered: bool,
        last_assistant_question: str | None = None,
        display_name: str | None = None,
    ) -> LLMResult:
        _ = display_name
        persona = get_persona_profile(persona_mode)
        try:
            if config.mode == "openai_compatible":
                return await generate_with_openai_compatible(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    history=history,
                    config=config,
                )
            # For Antigravity SDK, include recent conversation turns cleanly inside user_prompt
            # so a single safe stateless call keeps session continuity without tool usage.
            full_prompt = user_prompt
            if history:
                lines = []
                for msg in history[-6:]:
                    label = "Pengguna" if msg.get("role") == "user" else persona.agent_name
                    lines.append(f"{label}: {msg.get('content', '')}")
                full_prompt = (
                    "Konteks percakapan sebelumnya:\n"
                    + "\n".join(lines)
                    + f"\n\nPesan terbaru pengguna:\n{user_prompt}"
                )
            return await generate_with_antigravity(
                system_prompt=system_prompt,
                user_prompt=full_prompt,
                config=config,
            )
        except Exception as exc:
            return fallback_companion_reply(
                persona_mode=persona.mode,
                user_message=user_message,
                modality_tag=modality_tag,
                tone_preset=tone_preset,
                risk_level=risk_level,
                sleep_guard_triggered=sleep_guard_triggered,
                over_reliance_triggered=over_reliance_triggered,
                last_assistant_question=last_assistant_question,
                fallback_reason=f"{config.mode}_unavailable:{type(exc).__name__}",
            )

    async def generate_text_or_none(
        self,
        *,
        config: LLMRuntimeConfig,
        system_prompt: str,
        user_prompt: str,
    ) -> str | None:
        """Attempts LLM text generation for summarization/review; returns None on unavailability."""
        try:
            if config.mode == "openai_compatible":
                res = await generate_with_openai_compatible(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    history=None,
                    config=config,
                )
            else:
                res = await generate_with_antigravity(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    config=config,
                )
            return res.text
        except Exception:
            return None


@lru_cache(maxsize=1)
def get_llm_router() -> LLMRouter:
    return LLMRouter()

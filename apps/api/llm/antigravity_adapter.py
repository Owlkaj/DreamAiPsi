from __future__ import annotations

import asyncio
import importlib.metadata
import os
import tempfile

from llm.base import LLMHealthStatus, LLMResult, LLMRuntimeConfig


def _sdk_version() -> str:
    try:
        return importlib.metadata.version("google-antigravity")
    except Exception:
        return "installed"


def _has_antigravity_auth(api_key: str) -> tuple[bool, str]:
    if api_key.strip() or os.environ.get("GEMINI_API_KEY", "").strip():
        return True, "GEMINI_API_KEY"
    if (
        os.environ.get("GOOGLE_CLOUD_PROJECT", "").strip()
        and os.environ.get("GOOGLE_CLOUD_LOCATION", "").strip()
    ):
        return True, "Vertex AI"
    if os.environ.get("GOOGLE_GEMINI_BASE_URL", "").strip():
        return True, "Custom Gemini Base URL"
    return False, ""


def check_antigravity_health(config: LLMRuntimeConfig) -> LLMHealthStatus:
    try:
        from google.antigravity import (  # noqa: F401
            Agent,
            AgentBehavior,
            BuiltinTools,
            CapabilitiesConfig,
            CustomSystemInstructions,
            LocalAgentConfig,
        )
        from google.antigravity.hooks import policy  # noqa: F401
    except Exception as exc:
        return LLMHealthStatus(
            mode="antigravity",
            ready=False,
            detail=f"google-antigravity SDK import gagal: {type(exc).__name__}",
        )

    ver = _sdk_version()
    has_auth, auth_src = _has_antigravity_auth(config.api_key)
    if not has_auth:
        return LLMHealthStatus(
            mode="antigravity",
            ready=False,
            detail=(
                f"google-antigravity SDK v{ver} siap (mode aman tanpa tool), "
                "tetapi GEMINI_API_KEY/Vertex belum dikonfigurasi; fallback terstruktur aktif."
            ),
        )

    try:
        LocalAgentConfig(
            system_instructions=CustomSystemInstructions(text="DreamPsi readiness check."),
            capabilities=CapabilitiesConfig(
                enable_subagents=False,
                agent_behavior=AgentBehavior.MINIMAL,
                enabled_tools=BuiltinTools.none(),
            ),
            policies=[policy.deny_all()],
            model=config.model.strip() or None,
            api_key=config.api_key.strip() or os.environ.get("GEMINI_API_KEY") or None,
        )
    except Exception as exc:
        return LLMHealthStatus(
            mode="antigravity",
            ready=False,
            detail=f"google-antigravity SDK v{ver} validasi config gagal: {type(exc).__name__}",
        )

    return LLMHealthStatus(
        mode="antigravity",
        ready=True,
        detail=f"google-antigravity SDK v{ver} ready ({auth_src}, no-tool safe mode)",
    )


async def generate_with_antigravity(
    *,
    system_prompt: str,
    user_prompt: str,
    config: LLMRuntimeConfig,
    timeout_seconds: float = 35.0,
) -> LLMResult:
    try:
        from google.antigravity import (
            Agent,
            AgentBehavior,
            BuiltinTools,
            CapabilitiesConfig,
            CustomSystemInstructions,
            LocalAgentConfig,
        )
        from google.antigravity.hooks import policy
    except Exception as exc:
        raise RuntimeError(f"SDK import error: {type(exc).__name__}") from exc

    resolved_key = config.api_key.strip() or os.environ.get("GEMINI_API_KEY", "").strip()
    has_auth, _ = _has_antigravity_auth(resolved_key)
    if not has_auth:
        raise RuntimeError("GEMINI_API_KEY atau kredensial Antigravity belum dikonfigurasi")

    with tempfile.TemporaryDirectory(prefix="dreampsi_agy_") as tmp_dir:
        agent_cfg = LocalAgentConfig(
            system_instructions=CustomSystemInstructions(text=system_prompt),
            capabilities=CapabilitiesConfig(
                enable_subagents=False,
                agent_behavior=AgentBehavior.MINIMAL,
                enabled_tools=BuiltinTools.none(),
            ),
            policies=[policy.deny_all()],
            workspaces=[tmp_dir],
            save_dir=tmp_dir,
            model=config.model.strip() or None,
            api_key=resolved_key or None,
        )

        async def _run_chat() -> str:
            async with Agent(agent_cfg) as agent:
                response = await agent.chat(user_prompt)
                chunks: list[str] = []
                async for token in response:
                    chunks.append(str(token))
                return "".join(chunks).strip()

        text = await asyncio.wait_for(_run_chat(), timeout=timeout_seconds)
        if not text:
            raise RuntimeError("google-antigravity mengembalikan respons kosong")
        return LLMResult(text=text, provider="antigravity", used_fallback=False)

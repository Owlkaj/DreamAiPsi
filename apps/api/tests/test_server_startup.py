from __future__ import annotations

import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def test_uvicorn_startup_health_and_cors_then_clean_shutdown(tmp_path: Path) -> None:
    port = _free_port()
    api_dir = Path(__file__).resolve().parent.parent
    data_dir = tmp_path / "srv_data"
    data_dir.mkdir(parents=True, exist_ok=True)
    db_path = data_dir / "dreampsi_srv.db"

    import os

    env = os.environ.copy()
    env["DREAMPSI_DATA_DIR"] = str(data_dir)
    env["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
    env["DREAMPSI_ENABLE_SCHEDULER"] = "true"

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        cwd=str(api_dir),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    try:
        health_data = None
        cors_header = None
        deadline = time.time() + 20.0
        while time.time() < deadline:
            try:
                resp = httpx.get(
                    f"http://127.0.0.1:{port}/api/health",
                    headers={"Origin": "http://localhost:3000"},
                    timeout=2.0,
                )
                if resp.status_code == 200:
                    health_data = resp.json()
                    cors_header = resp.headers.get("access-control-allow-origin")
                    break
            except Exception:
                time.sleep(0.3)

        assert health_data is not None, "uvicorn server failed to respond on /api/health"
        assert health_data["status"] == "ok"
        assert health_data["app"] == "DreamPsi"
        assert health_data["database"] == "sqlite_encrypted"
        assert health_data["golden_kb_count"] == 38
        assert health_data["scheduler_running"] is True
        assert cors_header == "http://localhost:3000"
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)

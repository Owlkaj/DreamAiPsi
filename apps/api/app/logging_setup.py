from __future__ import annotations

import logging
import re

_SECRET_PATTERN = re.compile(
    r"(Bearer\s+[A-Za-z0-9\-._~+/]+=*|AIza[0-9A-Za-z\-_]{20,}|sk-[A-Za-z0-9\-_]{16,})",
    re.IGNORECASE,
)


class PrivacyRedactingFilter(logging.Filter):
    """Prevents accidental secret or sensitive token leakage in server logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _SECRET_PATTERN.sub("[REDACTED]", record.msg)
        if record.args:
            safe_args = []
            for arg in record.args if isinstance(record.args, tuple) else (record.args,):
                if isinstance(arg, str):
                    safe_args.append(_SECRET_PATTERN.sub("[REDACTED]", arg))
                else:
                    safe_args.append(arg)
            record.args = tuple(safe_args)
        return True


def configure_logging() -> None:
    root = logging.getLogger()
    if not root.handlers:
        logging.basicConfig(
            level=logging.INFO,
            format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
        )
    redactor = PrivacyRedactingFilter()
    for handler in root.handlers:
        handler.addFilter(redactor)
    # Keep httpx/httpcore quiet so URLs or headers are never dumped into logs.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)

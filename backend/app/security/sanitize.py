import html
import re


CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def sanitize_plain_text(value: str, max_length: int | None = None) -> str:
    """Strip unsafe control characters and normalize whitespace without corrupting user meaning."""
    cleaned = CONTROL_CHARS_RE.sub("", value or "")
    cleaned = cleaned.strip()
    if max_length is not None and len(cleaned) > max_length:
        cleaned = cleaned[:max_length].strip()
    return cleaned


def sanitize_html_escape(value: str) -> str:
    return html.escape(sanitize_plain_text(value), quote=True)

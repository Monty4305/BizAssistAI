import re
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.business_settings import BusinessSettings
from app.models.knowledge import KnowledgeBaseEntry


STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
    "for", "from", "how", "i", "in", "is", "it", "me", "my", "of", "on",
    "or", "please", "tell", "that", "the", "this", "to", "what", "when",
    "where", "which", "who", "will", "with", "you", "your", "kya", "hai",
    "hain", "mein", "aur", "ka", "ki", "ke", "ko", "se", "batao", "chahiye",
}


def _tokenize(text: str) -> set[str]:
    tokens = set(re.findall(r"[a-zA-Z0-9]+", (text or "").lower()))
    return {t for t in tokens if len(t) > 1 and t not in STOP_WORDS}


def retrieve_relevant_knowledge(
    db: Session,
    query: str,
    limit: int = 8,
) -> List[KnowledgeBaseEntry]:
    """Retrieve active knowledge base entries ranked by keyword/tag/category relevance."""
    active_entries = (
        db.query(KnowledgeBaseEntry)
        .filter(KnowledgeBaseEntry.is_active.is_(True))
        .order_by(KnowledgeBaseEntry.display_order.asc(), KnowledgeBaseEntry.id.asc())
        .all()
    )
    if not active_entries:
        return []

    query_tokens = _tokenize(query)
    if not query_tokens:
        return active_entries[:limit]

    scored: list[tuple[int, int, KnowledgeBaseEntry]] = []
    for entry in active_entries:
        title_tokens = _tokenize(entry.title)
        tag_tokens = _tokenize(entry.tags)
        category_tokens = _tokenize(entry.category.replace("_", " "))
        content_tokens = _tokenize(entry.content)

        score = (
            len(query_tokens & title_tokens) * 4
            + len(query_tokens & tag_tokens) * 3
            + len(query_tokens & category_tokens) * 3
            + len(query_tokens & content_tokens) * 1
        )
        # Always give company_info, business_hours, and contact_info a slight baseline priority
        if entry.category in {"company_info", "contact_info", "business_hours"}:
            score += 1

        scored.append((score, -entry.display_order, entry))

    scored.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [item[2] for item in scored[:limit]]


def get_business_settings(db: Session) -> Optional[BusinessSettings]:
    return db.query(BusinessSettings).first()


def format_knowledge_context(
    settings: Optional[BusinessSettings],
    entries: List[KnowledgeBaseEntry],
) -> str:
    sections: list[str] = []
    if settings:
        sections.append(
            "=== BUSINESS PROFILE ===\n"
            f"Name: {settings.business_name}\n"
            f"Tagline: {settings.tagline}\n"
            f"Description: {settings.business_description}\n"
            f"Email: {settings.business_email}\n"
            f"Phone: {settings.business_phone}\n"
            f"Address: {settings.address}\n"
            f"Operating Hours: {settings.operating_hours}\n"
            f"Notice: {settings.demo_notice}"
        )

    if entries:
        kb_lines = ["=== ACTIVE KNOWLEDGE BASE ENTRIES ==="]
        for idx, entry in enumerate(entries, start=1):
            kb_lines.append(
                f"[{idx}] ({entry.category}) {entry.title}\n"
                f"Content: {entry.content}"
            )
        sections.append("\n\n".join(kb_lines))
    else:
        sections.append("=== ACTIVE KNOWLEDGE BASE ENTRIES ===\nNo active knowledge entries available.")

    return "\n\n".join(sections)

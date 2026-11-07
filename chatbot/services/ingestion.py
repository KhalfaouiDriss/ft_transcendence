from pathlib import Path
from .chunker import chunk_markdown
from .embeddings import embed_texts
from .vector_store import add_chunks, count, reset


DOC_TYPE_BY_FILE = {
    "game_documentation.md": "game",
    "privacy_policy.md": "privacy",
    "terms_and_conditions.md": "terms",
    "troubleshooting.md": "troubleshooting",
    "faq.md": "faq",
    "app_functionality.md": "game",
}

DOCS_DIR = Path("chatbot/data/docs")


def build_index(docs_dir: Path = DOCS_DIR) -> int:
    """Read Markdown files, chunk and embed them, then store the chunks."""
    if not docs_dir.is_dir():
        raise FileNotFoundError(f"Markdown docs folder not found: {docs_dir}")

    files = sorted(docs_dir.glob("*.md"))
    if not files:
        raise ValueError(f"No Markdown files found in {docs_dir}")

    chunks = []
    for file in files:
        text = file.read_text(encoding="utf-8")
        doc_type = DOC_TYPE_BY_FILE.get(file.name, "general")
        chunks.extend(chunk_markdown(text, file.name, doc_type))

    if not chunks:
        raise ValueError(f"Markdown files in {docs_dir} contain no text to index")

    embeddings = embed_texts([chunk.text for chunk in chunks])
    reset()
    add_chunks(chunks, embeddings)
    return len(chunks)


def is_index_ready() -> bool:
    """Return whether the vector store contains any chunks."""
    return count() > 0

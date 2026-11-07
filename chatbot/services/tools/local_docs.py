from config import get_settings
from ..embeddings import embed_query
from ..ingestion import is_index_ready
from ..vector_store import search


def search_local_docs(query: str, doc_type: str | None = None) -> dict:
    """Search the indexed local Markdown documentation."""
    if not query.strip():
        raise ValueError("Local documentation search query cannot be empty")

    if not is_index_ready():
        return {"query": query, "results": []}

    query_embedding = embed_query(query)
    chunks = search(query_embedding, get_settings().top_k, doc_type)

    return {
        "query": query,
        "results": [
            {
                "content": chunk.text,
                "source": chunk.source,
                "section": chunk.section,
                "doc_type": chunk.doc_type,
            }
            for chunk in chunks
        ],
    }

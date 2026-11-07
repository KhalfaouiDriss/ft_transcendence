from fastembed import TextEmbedding


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
_model = None


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Return one embedding vector for each input text."""
    global _model
    if not texts:
        return []
    if _model is None:
        _model = TextEmbedding(model_name=MODEL_NAME)
    return [vector.tolist() for vector in _model.embed(texts)]


def embed_query(text: str) -> list[float]:
    """Return an embedding vector for a search query."""
    return embed_texts([text])[0]

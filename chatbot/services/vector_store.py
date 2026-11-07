import chromadb
from .chunker import Chunk


COLLECTION_NAME = "local_docs"

_client = chromadb.EphemeralClient()
_collection = _client.get_or_create_collection(
    name=COLLECTION_NAME,
    metadata={"hnsw:space": "cosine"},
)


def add_chunks(chunks: list[Chunk], embeddings: list[list[float]]) -> None:
    """Store chunks and their embeddings in ChromaDB."""
    if len(chunks) != len(embeddings):
        raise ValueError("Each chunk must have one embedding")
    if not chunks:
        return

    _collection.add(
        ids=[chunk.id for chunk in chunks],
        documents=[chunk.text for chunk in chunks],
        embeddings=embeddings,
        metadatas=[
            {
                "source": chunk.source,
                "section": chunk.section,
            }
            for chunk in chunks
        ],
    )


def search(query_embedding: list[float], top_k: int) -> list[Chunk]:
    """Return the closest chunks to a query embedding."""
    if top_k < 1:
        return []

    matches = _collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas"],
    )

    ids = matches["ids"][0]
    documents = matches["documents"][0]
    metadatas = matches["metadatas"][0]
    return [
        Chunk(
            id=chunk_id,
            text=text,
            source=metadata["source"],
            section=metadata.get("section", ""),
        )
        for chunk_id, text, metadata in zip(ids, documents, metadatas)
    ]


def reset() -> None:
    """Clear the stored chunks."""
    global _collection
    _client.delete_collection(COLLECTION_NAME)
    _collection = _client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def count() -> int:
    """Return the number of stored chunks."""
    return _collection.count()

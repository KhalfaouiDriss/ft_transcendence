from dataclasses import dataclass
from langchain_text_splitters import MarkdownHeaderTextSplitter


@dataclass
class Chunk:
    id: str
    text: str
    source: str
    doc_type: str
    section: str = ""


def chunk_markdown(text: str, source: str, doc_type: str) -> list[Chunk]:
    """Split Markdown into one chunk per heading section."""
    splitter = MarkdownHeaderTextSplitter(
        headers_to_split_on=[
            ("#", "h1"),
            ("##", "h2"),
            ("###", "h3"),
            ("####", "h4"),
            ("#####", "h5"),
            ("######", "h6"),
        ],
        strip_headers=False,
    )

    sections = splitter.split_text(text)
    return [
        Chunk(
            id=f"{source}#{index}",
            text=section.page_content,
            source=source,
            doc_type=doc_type,
            section=" > ".join(section.metadata.values()),
        )
        for index, section in enumerate(sections)
    ]

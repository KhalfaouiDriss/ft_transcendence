from pydantic import BaseModel, Field
from typing import Literal, Optional


class Source(BaseModel):
    type: Literal["docs", "wikipedia"]
    title: str
    file: Optional[str] = None
    section: Optional[str] = None
    url: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = Field(default_factory=list)
    tools: list[str] = Field(default_factory=list)
